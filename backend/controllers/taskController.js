const mongoose = require('mongoose');
const Task = require('../models/Task');
const {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} = require('../models/Task');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Escape special regex characters in user search input to prevent ReDoS/syntax errors.
 */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Parse and validate optional due date values.
 * Returns null when empty, or a valid Date instance.
 */
const parseDueDate = (value) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    const error = new Error('Please provide a valid due date.');
    error.statusCode = 400;
    throw error;
  }

  return parsed;
};

/**
 * Return UTC midnight Date for the start of today so YYYY-MM-DD comparisons behave consistently.
 */
const getStartOfTodayUTC = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

/**
 * Verify ID format and ensure the task exists and belongs to the authenticated user.
 */
const findOwnedTaskOrThrow = async (taskId, userId, res) => {
  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    res.status(400);
    throw new Error('Invalid task ID format.');
  }

  const task = await Task.findById(taskId);
  if (!task) {
    res.status(404);
    throw new Error('Task not found.');
  }

  if (task.user.toString() !== userId.toString()) {
    res.status(403);
    throw new Error('Not authorized to access this task.');
  }

  return task;
};

/**
 * @desc    Create a new task for the authenticated user
 * @route   POST /api/tasks
 * @access  Private
 */
const createTask = asyncHandler(async (req, res) => {
  const { title, description, category, priority, status, dueDate } = req.body;

  if (!title || !title.trim()) {
    res.status(400);
    throw new Error('Task title is required.');
  }

  if (category !== undefined && !TASK_CATEGORIES.includes(category)) {
    res.status(400);
    throw new Error(`Invalid category. Allowed values: ${TASK_CATEGORIES.join(', ')}.`);
  }

  if (priority !== undefined && !TASK_PRIORITIES.includes(priority)) {
    res.status(400);
    throw new Error(`Invalid priority. Allowed values: ${TASK_PRIORITIES.join(', ')}.`);
  }

  if (status !== undefined && !TASK_STATUSES.includes(status)) {
    res.status(400);
    throw new Error(`Invalid status. Allowed values: ${TASK_STATUSES.join(', ')}.`);
  }

  let parsedDueDate = null;
  try {
    parsedDueDate = parseDueDate(dueDate);
  } catch (err) {
    res.status(err.statusCode || 400);
    throw err;
  }

  const taskStatus = status || 'Pending';

  const task = await Task.create({
    title: title.trim(),
    description: description ? description.trim() : '',
    category: category || 'Work',
    priority: priority || 'Medium',
    status: taskStatus,
    dueDate: parsedDueDate,
    completedAt: taskStatus === 'Completed' ? new Date() : null,
    user: req.user._id,
  });

  res.status(201).json({
    success: true,
    task,
  });
});

/**
 * @desc    Retrieve tasks for authenticated user with search, filters, and sorting
 * @route   GET /api/tasks
 * @access  Private
 */
const getTasks = asyncHandler(async (req, res) => {
  const { search, status, priority, category, overdue, sort = 'newest' } = req.query;

  const filter = { user: new mongoose.Types.ObjectId(req.user._id) };

  if (status && status !== 'All') {
    if (!TASK_STATUSES.includes(status)) {
      res.status(400);
      throw new Error(`Invalid status filter. Allowed values: ${TASK_STATUSES.join(', ')}.`);
    }
    filter.status = status;
  }

  if (priority && priority !== 'All') {
    if (!TASK_PRIORITIES.includes(priority)) {
      res.status(400);
      throw new Error(`Invalid priority filter. Allowed values: ${TASK_PRIORITIES.join(', ')}.`);
    }
    filter.priority = priority;
  }

  if (category && category !== 'All') {
    if (!TASK_CATEGORIES.includes(category)) {
      res.status(400);
      throw new Error(`Invalid category filter. Allowed values: ${TASK_CATEGORIES.join(', ')}.`);
    }
    filter.category = category;
  }

  if (overdue === 'true') {
    filter.status = { $ne: 'Completed' };
    filter.dueDate = { $ne: null, $lt: getStartOfTodayUTC() };
  }

  if (search && search.trim()) {
    const safePattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: safePattern }, { description: safePattern }];
  }

  let tasks;

  if (sort === 'priority') {
    tasks = await Task.aggregate([
      { $match: filter },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', 'High'] }, then: 3 },
                { case: { $eq: ['$priority', 'Medium'] }, then: 2 },
                { case: { $eq: ['$priority', 'Low'] }, then: 1 },
              ],
              default: 0,
            },
          },
        },
      },
      { $sort: { priorityRank: -1, createdAt: -1 } },
      { $project: { priorityRank: 0 } },
    ]);
  } else if (sort === 'dueDate_asc') {
    tasks = await Task.aggregate([
      { $match: filter },
      {
        $addFields: {
          hasDueDate: {
            $cond: [{ $ifNull: ['$dueDate', false] }, 1, 0],
          },
        },
      },
      { $sort: { hasDueDate: -1, dueDate: 1, createdAt: -1 } },
      { $project: { hasDueDate: 0 } },
    ]);
  } else {
    const sortMap = {
      dueDate_desc: { dueDate: -1, createdAt: -1 },
      oldest: { createdAt: 1 },
      newest: { createdAt: -1 },
    };

    const sortQuery = sortMap[sort] || sortMap.newest;
    tasks = await Task.find(filter).sort(sortQuery);
  }

  res.status(200).json({
    success: true,
    count: tasks.length,
    tasks,
  });
});

/**
 * @desc    Retrieve a single task owned by the authenticated user
 * @route   GET /api/tasks/:id
 * @access  Private
 */
const getTaskById = asyncHandler(async (req, res) => {
  const task = await findOwnedTaskOrThrow(req.params.id, req.user._id, res);

  res.status(200).json({
    success: true,
    task,
  });
});

/**
 * @desc    Update an existing task owned by the authenticated user
 * @route   PUT /api/tasks/:id
 * @access  Private
 */
const updateTask = asyncHandler(async (req, res) => {
  const task = await findOwnedTaskOrThrow(req.params.id, req.user._id, res);
  const { title, description, category, priority, status, dueDate } = req.body;

  if (title !== undefined) {
    if (!title.trim()) {
      res.status(400);
      throw new Error('Task title cannot be empty.');
    }
    task.title = title.trim();
  }

  if (description !== undefined) {
    task.description = description ? description.trim() : '';
  }

  if (category !== undefined) {
    if (!TASK_CATEGORIES.includes(category)) {
      res.status(400);
      throw new Error(`Invalid category. Allowed values: ${TASK_CATEGORIES.join(', ')}.`);
    }
    task.category = category;
  }

  if (priority !== undefined) {
    if (!TASK_PRIORITIES.includes(priority)) {
      res.status(400);
      throw new Error(`Invalid priority. Allowed values: ${TASK_PRIORITIES.join(', ')}.`);
    }
    task.priority = priority;
  }

  if (status !== undefined) {
    if (!TASK_STATUSES.includes(status)) {
      res.status(400);
      throw new Error(`Invalid status. Allowed values: ${TASK_STATUSES.join(', ')}.`);
    }

    if (status === 'Completed' && task.status !== 'Completed') {
      task.completedAt = new Date();
    } else if (status !== 'Completed') {
      task.completedAt = null;
    }
    task.status = status;
  }

  if (dueDate !== undefined) {
    try {
      task.dueDate = parseDueDate(dueDate);
    } catch (err) {
      res.status(err.statusCode || 400);
      throw err;
    }
  }

  const updatedTask = await task.save();

  res.status(200).json({
    success: true,
    task: updatedTask,
  });
});

/**
 * @desc    Update only the status of a task
 * @route   PATCH /api/tasks/:id/status
 * @access  Private
 */
const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!status || !TASK_STATUSES.includes(status)) {
    res.status(400);
    throw new Error(`Invalid status. Allowed values: ${TASK_STATUSES.join(', ')}.`);
  }

  const task = await findOwnedTaskOrThrow(req.params.id, req.user._id, res);

  if (status === 'Completed' && task.status !== 'Completed') {
    task.completedAt = new Date();
  } else if (status !== 'Completed') {
    task.completedAt = null;
  }

  task.status = status;
  const updatedTask = await task.save();

  res.status(200).json({
    success: true,
    task: updatedTask,
  });
});

/**
 * @desc    Delete a task owned by the authenticated user
 * @route   DELETE /api/tasks/:id
 * @access  Private
 */
const deleteTask = asyncHandler(async (req, res) => {
  const task = await findOwnedTaskOrThrow(req.params.id, req.user._id, res);
  await task.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
    id: req.params.id,
  });
});

/**
 * @desc    Get dashboard analytics and productivity metrics from user tasks
 * @route   GET /api/tasks/stats
 * @access  Private
 */
const getTaskStats = asyncHandler(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user._id);
  const startOfToday = getStartOfTodayUTC();

  const tasks = await Task.find({ user: userId }).sort({ createdAt: -1 }).lean();

  const totalTasks = tasks.length;
  const pendingTasks = tasks.filter((t) => t.status === 'Pending').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;

  const overdueList = tasks
    .filter(
      (t) =>
        t.status !== 'Completed' &&
        t.dueDate &&
        new Date(t.dueDate).getTime() < startOfToday.getTime()
    )
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  const overdueTasks = overdueList.length;
  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const statusDistribution = [
    { name: 'Pending', value: pendingTasks },
    { name: 'In Progress', value: inProgressTasks },
    { name: 'Completed', value: completedTasks },
  ];

  const priorityDistribution = [
    { name: 'High', value: tasks.filter((t) => t.priority === 'High').length },
    { name: 'Medium', value: tasks.filter((t) => t.priority === 'Medium').length },
    { name: 'Low', value: tasks.filter((t) => t.priority === 'Low').length },
  ];

  // Build 7-day productivity series ending today (UTC date buckets)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyBuckets = [];
  const bucketLookup = new Map();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(startOfToday);
    d.setUTCDate(startOfToday.getUTCDate() - offset);
    const key = d.toISOString().slice(0, 10);
    const entry = {
      date: key,
      day: dayNames[d.getUTCDay()],
      completed: 0,
      created: 0,
    };
    weeklyBuckets.push(entry);
    bucketLookup.set(key, entry);
  }

  for (const task of tasks) {
    if (task.createdAt) {
      const createdKey = new Date(task.createdAt).toISOString().slice(0, 10);
      if (bucketLookup.has(createdKey)) {
        bucketLookup.get(createdKey).created += 1;
      }
    }

    if (task.status === 'Completed') {
      const completionDate = task.completedAt || task.updatedAt;
      if (completionDate) {
        const completedKey = new Date(completionDate).toISOString().slice(0, 10);
        if (bucketLookup.has(completedKey)) {
          bucketLookup.get(completedKey).completed += 1;
        }
      }
    }
  }

  const recentTasks = tasks.slice(0, 5);

  const upcomingDeadlines = tasks
    .filter(
      (t) =>
        t.status !== 'Completed' &&
        t.dueDate &&
        new Date(t.dueDate).getTime() >= startOfToday.getTime()
    )
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 5);

  res.status(200).json({
    success: true,
    stats: {
      totalTasks,
      pendingTasks,
      inProgressTasks,
      completedTasks,
      overdueTasks,
      completionPercentage,
      statusDistribution,
      priorityDistribution,
      weeklyCompletion: weeklyBuckets,
      recentTasks,
      upcomingDeadlines,
      overdueList: overdueList.slice(0, 5),
    },
  });
});

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
  getTaskStats,
};
