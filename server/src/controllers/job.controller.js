import mongoose from 'mongoose';
import JobRole from '../models/JobRole.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveSortOption(sortBy) {
  switch (sortBy) {
    case 'oldest':
    case 'createdAt':
      return { createdAt: 1 };
    case 'title_asc':
    case 'title':
      return { title: 1 };
    case 'company_asc':
    case 'company':
      return { company: 1 };
    case 'newest':
    case '-createdAt':
    default:
      return { createdAt: -1 };
  }
}

async function queryPaginatedJobs({ page = 1, limit = 10, search = '', sortBy = 'newest', activeOnly = true }) {
  const filter = activeOnly ? { isActive: true } : {};

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { title: searchRegex },
      { company: searchRegex },
      { requiredSkills: searchRegex },
    ];
  }

  const sortOption = resolveSortOption(sortBy);
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    JobRole.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'name email role'),
    JobRole.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages,
    },
  };
}

export async function getJobs(req, res, next) {
  try {
    const query = req.validatedQuery ?? req.query;
    const result = await queryPaginatedJobs({ ...query, activeOnly: true });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminJobs(req, res, next) {
  try {
    const query = req.validatedQuery ?? req.query;
    const result = await queryPaginatedJobs({ ...query, activeOnly: false });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createJob(req, res, next) {
  try {
    const job = await JobRole.create({
      ...req.body,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      job,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateJob(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job role ID format.',
      });
    }

    const updatedJob = await JobRole.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updatedJob) {
      return res.status(404).json({
        success: false,
        message: 'Job role not found.',
      });
    }

    return res.status(200).json({
      success: true,
      job: updatedJob,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deactivateJob(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job role ID format.',
      });
    }

    const deactivatedJob = await JobRole.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!deactivatedJob) {
      return res.status(404).json({
        success: false,
        message: 'Job role not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Job role deactivated successfully.',
      job: deactivatedJob,
    });
  } catch (error) {
    return next(error);
  }
}
