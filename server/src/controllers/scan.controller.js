import mongoose from 'mongoose';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import JobRole from '../models/JobRole.js';
import ResumeScan from '../models/ResumeScan.js';
import { analyzeResumeWithLLM } from '../services/llm.service.js';

export async function createScan(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a PDF resume file (field name: "resume").',
      });
    }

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

    let extracted;
    try {
      extracted = await pdfParse(req.file.buffer);
    } catch {
      return res.status(400).json({
        success: false,
        message:
          'Unable to parse the uploaded PDF file. Please ensure it is a valid, unencrypted PDF.',
      });
    }

    const resumeText = (extracted?.text || '').trim();
    if (resumeText.length < 20) {
      return res.status(400).json({
        success: false,
        message:
          'Could not extract sufficient readable text from this PDF. Please upload a text-based PDF resume.',
      });
    }

    const analysis = await analyzeResumeWithLLM({ resumeText, jobRole });

    const createdScan = await ResumeScan.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      heuristicScore: analysis.heuristicScore,
      matchedSkills: analysis.matchedSkills,
      missingSkills: analysis.missingSkills,
      feedback: analysis.feedback,
    });

    const scan = await ResumeScan.findById(createdScan._id).populate(
      'jobRoleId',
      'title company requiredSkills'
    );

    return res.status(201).json({
      success: true,
      scan,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyScans(req, res, next) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected on the server.',
      });
    }

    const scans = await ResumeScan.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company requiredSkills');

    return res.status(200).json({
      success: true,
      scans,
    });
  } catch (error) {
    return next(error);
  }
}
