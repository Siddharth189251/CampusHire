import mongoose from 'mongoose';
import InterviewSession from '../models/InterviewSession.js';
import JobRole from '../models/JobRole.js';
import {
  evaluateInterviewAnswer,
  generateInterviewQuestion,
} from '../services/llm.service.js';

const MAX_INTERVIEW_TURNS = 5;

export async function startInterview(req, res, next) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected on the server.',
      });
    }

    const { jobRoleId } = req.body;
    const jobRole = await JobRole.findOne({ _id: jobRoleId, isActive: true });

    if (!jobRole) {
      return res.status(404).json({
        success: false,
        message: 'Active job role not found.',
      });
    }

    const firstQuestion = await generateInterviewQuestion({
      jobRole,
      previousTurns: [],
    });

    const created = await InterviewSession.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      status: 'in_progress',
      turns: [{ question: firstQuestion }],
      overallScore: 0,
    });

    const session = await InterviewSession.findById(created._id).populate(
      'jobRoleId',
      'title company requiredSkills'
    );

    return res.status(201).json({
      success: true,
      session,
    });
  } catch (error) {
    return next(error);
  }
}

export async function submitAnswer(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid interview session ID format.',
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected on the server.',
      });
    }

    const session = await InterviewSession.findById(id).populate(
      'jobRoleId',
      'title company description requiredSkills'
    );

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Interview session not found.',
      });
    }

    if (session.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not own this interview session.',
      });
    }

    if (session.status !== 'in_progress') {
      return res.status(400).json({
        success: false,
        message: 'This interview session is already completed.',
      });
    }

    if (!Array.isArray(session.turns) || session.turns.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Interview session has no active question.',
      });
    }

    const currentTurn = session.turns[session.turns.length - 1];
    const { answer } = req.body;

    const jobRoleContext = session.jobRoleId || {
      title: 'Software Role',
      company: 'Placement Partner',
      description: '',
      requiredSkills: [],
    };

    const evaluation = await evaluateInterviewAnswer({
      jobRole: jobRoleContext,
      question: currentTurn.question,
      answer,
    });

    currentTurn.answer = answer;
    currentTurn.score = evaluation.score;
    currentTurn.feedback = evaluation.feedback;

    if (session.turns.length < MAX_INTERVIEW_TURNS) {
      const nextQuestion = await generateInterviewQuestion({
        jobRole: jobRoleContext,
        previousTurns: session.turns,
      });
      session.turns.push({ question: nextQuestion });
    } else {
      session.status = 'completed';
      const totalScore = session.turns.reduce(
        (sum, turn) => sum + (Number(turn.score) || 0),
        0
      );
      session.overallScore = Math.round(
        (totalScore / (session.turns.length * 10)) * 100
      );
    }

    await session.save();

    return res.status(200).json({
      success: true,
      session,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyInterviews(req, res, next) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected on the server.',
      });
    }

    const sessions = await InterviewSession.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company');

    return res.status(200).json({
      success: true,
      sessions,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getInterviewById(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid interview session ID format.',
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected on the server.',
      });
    }

    const session = await InterviewSession.findById(id).populate(
      'jobRoleId',
      'title company requiredSkills'
    );

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Interview session not found.',
      });
    }

    if (session.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not own this interview session.',
      });
    }

    return res.status(200).json({
      success: true,
      session,
    });
  } catch (error) {
    return next(error);
  }
}
