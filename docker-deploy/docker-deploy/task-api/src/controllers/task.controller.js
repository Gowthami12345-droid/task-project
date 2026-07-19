const mongoose = require('mongoose');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

/**
 * Small helper to validate a Mongo ObjectId and throw a consistent 400 error.
 */
function assertValidObjectId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid task id: ${id}`);
  }
}

/**
 * GET /api/tasks
 * Supports optional query params: status, priority, completed, page, limit, sort
 * Scoped to the authenticated user -- each user only sees their own tasks.
 */
async function listTasks(req, res, next) {
  try {
    const { status, priority, completed, page = 1, limit = 20, sort = '-createdAt' } = req.query;

    const filter = { owner: req.user._id };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (completed !== undefined) filter.completed = completed === 'true';

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100); // cap at 100

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .sort(sort)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Task.countDocuments(filter)
    ]);

    logger.info(`Listed ${tasks.length} tasks for user ${req.user._id} (page ${pageNum})`);

    res.status(200).json({
      success: true,
      data: tasks,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/tasks/:id
 */
async function getTask(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id);

    const task = await Task.findOne({ _id: id, owner: req.user._id });
    if (!task) {
      throw new ApiError(404, `Task not found with id: ${id}`);
    }

    res.status(200).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/tasks
 */
async function createTask(req, res, next) {
  try {
    const task = await Task.create({ ...req.body, owner: req.user._id });
    logger.info(`Task created: ${task._id} (owner ${req.user._id})`);
    res.status(201).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/tasks/:id
 * Full replacement update - runs validators, requires all required fields to remain valid.
 */
async function updateTaskFull(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id);

    // Never allow the client to reassign ownership via the request body.
    const body = { ...req.body };
    delete body.owner;

    const task = await Task.findOneAndUpdate({ _id: id, owner: req.user._id }, body, {
      new: true,
      runValidators: true,
      overwrite: false // keep timestamps/internal fields intact; body should contain full resource fields
    });

    if (!task) {
      throw new ApiError(404, `Task not found with id: ${id}`);
    }

    logger.info(`Task updated (PUT): ${id}`);
    res.status(200).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/tasks/:id
 * Partial update - only fields provided in body are updated.
 */
async function updateTaskPartial(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id);

    if (!req.body || Object.keys(req.body).length === 0) {
      throw new ApiError(400, 'Request body must contain at least one field to update');
    }

    const body = { ...req.body };
    delete body.owner;

    const task = await Task.findOneAndUpdate(
      { _id: id, owner: req.user._id },
      { $set: body },
      { new: true, runValidators: true, context: 'query' }
    );

    if (!task) {
      throw new ApiError(404, `Task not found with id: ${id}`);
    }

    logger.info(`Task updated (PATCH): ${id}`);
    res.status(200).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/tasks/:id
 */
async function deleteTask(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id);

    const task = await Task.findOneAndDelete({ _id: id, owner: req.user._id });
    if (!task) {
      throw new ApiError(404, `Task not found with id: ${id}`);
    }

    logger.info(`Task deleted: ${id}`);
    res.status(200).json({ success: true, data: task, message: 'Task deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listTasks,
  getTask,
  createTask,
  updateTaskFull,
  updateTaskPartial,
  deleteTask
};
