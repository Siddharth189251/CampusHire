import mongoose from 'mongoose';
import InterviewSession from '../models/InterviewSession.js';
import JobRole from '../models/JobRole.js';
import ResumeScan from '../models/ResumeScan.js';
import User from '../models/User.js';

export async function getBatchAnalytics(req, res, next) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected on the server.',
      });
    }

    const [
      totalStudents,
      totalScans,
      mockInterviewsCompleted,
      activeJobRoles,
      totalJobRoles,
      scoreAgg,
      missingSkillsAgg,
      bandAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      ResumeScan.countDocuments(),
      InterviewSession.countDocuments({ status: 'completed' }),
      JobRole.countDocuments({ isActive: true }),
      JobRole.countDocuments(),
      ResumeScan.aggregate([
        {
          $group: {
            _id: null,
            avgScore: { $avg: '$heuristicScore' },
          },
        },
      ]),
      ResumeScan.aggregate([
        { $unwind: '$missingSkills' },
        {
          $group: {
            _id: '$missingSkills',
            missingCount: { $sum: 1 },
          },
        },
        { $sort: { missingCount: -1 } },
        { $limit: 5 },
      ]),
      ResumeScan.aggregate([
        {
          $group: {
            _id: {
              $switch: {
                branches: [
                  { case: { $gte: ['$heuristicScore', 80] }, then: 'ready' },
                  { case: { $gte: ['$heuristicScore', 60] }, then: 'developing' },
                ],
                default: 'upskilling',
              },
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const averageHeuristicScore =
      scoreAgg.length > 0 && typeof scoreAgg[0].avgScore === 'number'
        ? Math.round(scoreAgg[0].avgScore)
        : 0;

    const topMissingSkills = missingSkillsAgg.map((entry) => ({
      skill: entry._id,
      missingCount: entry.missingCount,
      percentage:
        totalScans > 0
          ? Math.round((entry.missingCount / totalScans) * 100)
          : 0,
    }));

    const bandCounts = { ready: 0, developing: 0, upskilling: 0 };
    for (const row of bandAgg) {
      if (row._id in bandCounts) {
        bandCounts[row._id] = row.count;
      }
    }

    const readinessBands = [
      {
        label: 'Placement Ready (80-100%)',
        count: bandCounts.ready,
        color: 'bg-emerald-400',
      },
      {
        label: 'Developing (60-79%)',
        count: bandCounts.developing,
        color: 'bg-sky-400',
      },
      {
        label: 'Needs Upskilling (<60%)',
        count: bandCounts.upskilling,
        color: 'bg-amber-400',
      },
    ];

    return res.status(200).json({
      success: true,
      analytics: {
        totalStudents,
        totalScans,
        averageHeuristicScore,
        mockInterviewsCompleted,
        activeJobRoles,
        totalJobRoles,
        topMissingSkills,
        readinessBands,
      },
    });
  } catch (error) {
    return next(error);
  }
}
