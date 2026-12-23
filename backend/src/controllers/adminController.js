const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const Feedback = require('../models/Feedback');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { resetUserProgress } = require('../services/progressService');

const SALT_ROUNDS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ['user', 'admin'];
const REQUEST_FILTERS = ['pending', 'rejected'];
const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  name: { name: 1, _id: 1 },
  points: { points: -1, _id: 1 },
  level: { level: -1, _id: 1 },
};

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const daysAgo = (n) => new Date(Date.now() - n * DAY_MS);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findUserOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError('Invalid user id', 400);
  const user = await User.findById(id);
  if (!user) throw httpError('User not found', 404);
  return user;
}

async function saveUser(user) {
  try {
    await user.save();
  } catch (err) {
    if (err && err.code === 11000) throw httpError('Email already registered', 409);
    throw err;
  }
}

async function assertAnotherAdminExists(userId) {
  const others = await User.countDocuments({ role: 'admin', _id: { $ne: userId } });
  if (others === 0) {
    throw httpError('This is the only admin account, so it cannot be demoted or deleted', 400);
  }
}

function summarize(u) {
  const days = u.learningDays || [];
  return {
    id: u._id,
    name: u.name,
    email: u.email,
    avatar: u.avatar,
    role: u.role,
    adminRequest: u.adminRequest,
    points: u.points,
    level: u.level,
    currentStreak: u.currentStreak,
    storiesCompleted: (u.completedModules || []).length,
    lastActiveAt: days.length ? new Date(Math.max(...days.map((d) => d.getTime()))) : null,
    createdAt: u.createdAt,
  };
}

// Validates the editable fields. partial=true validates only what was sent.
// Points, level, badges and progress can never be set here (use the reset endpoint).
function cleanFields(body, { partial }) {
  const out = {};

  if (!partial || body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2) {
      throw httpError('Name must be at least 2 characters', 400);
    }
    out.name = body.name.trim();
  }
  if (!partial || body.email !== undefined) {
    const email = String(body.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw httpError('Enter a valid email address', 400);
    out.email = email;
  }
  if (!partial || body.password !== undefined) {
    if (typeof body.password !== 'string' || body.password.length < 6) {
      throw httpError('Password must be at least 6 characters', 400);
    }
    out.password = body.password;
  }
  if (body.age !== undefined) {
    if (body.age === null || body.age === '') {
      out.age = null; // clears the age
    } else {
      const age = Number(body.age);
      if (!Number.isFinite(age) || age < 1 || age > 120) {
        throw httpError('Age must be a number between 1 and 120', 400);
      }
      out.age = age;
    }
  }
  if (body.language !== undefined) {
    if (typeof body.language !== 'string' || !body.language.trim()) {
      throw httpError('Language must be a non-empty string', 400);
    }
    out.language = body.language.trim();
  }
  if (body.avatar !== undefined) {
    if (typeof body.avatar !== 'string' || !body.avatar.trim() || body.avatar.trim().length > 32) {
      throw httpError('Avatar must be a short non-empty string', 400);
    }
    out.avatar = body.avatar.trim();
  }
  if (body.role !== undefined) {
    if (!ROLES.includes(body.role)) throw httpError('Role must be user or admin', 400);
    out.role = body.role;
  }
  return out;
}

// GET /api/admin/stats  (feeds both the dashboard and the report page)
const getStats = asyncHandler(async (req, res) => {
  const since7 = daysAgo(7);
  const since30 = daysAgo(30);

  const [
    totalUsers,
    admins,
    pendingAdminRequests,
    newLast7Days,
    newLast30Days,
    activeLast7Days,
    progressAgg,
    levelAgg,
    badgeAgg,
    moduleAgg,
    signupAgg,
    ratingAgg,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ adminRequest: 'pending' }),
    User.countDocuments({ createdAt: { $gte: since7 } }),
    User.countDocuments({ createdAt: { $gte: since30 } }),
    User.countDocuments({ learningDays: { $gte: since7 } }),
    User.aggregate([
      {
        $group: {
          _id: null,
          totalPoints: { $sum: '$points' },
          averagePoints: { $avg: '$points' },
          storiesCompleted: { $sum: { $size: { $ifNull: ['$completedModules', []] } } },
        },
      },
    ]),
    User.aggregate([{ $group: { _id: '$level', users: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    User.aggregate([
      { $unwind: '$badges' },
      { $group: { _id: '$badges', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 10 },
    ]),
    User.aggregate([
      { $unwind: '$completedModules' },
      { $group: { _id: '$completedModules.moduleId', completions: { $sum: 1 } } },
      { $sort: { completions: -1 } },
      { $limit: 10 },
    ]),
    User.aggregate([
      { $match: { createdAt: { $gte: since30 } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Feedback.aggregate([{ $group: { _id: '$rating', count: { $sum: 1 } } }]),
  ]);

  // Module titles are attached only if the Module model has been registered
  // (it is, once the quiz/module routes are mounted).
  const ModuleModel = mongoose.models.Module;
  const titles = new Map();
  if (ModuleModel && moduleAgg.length) {
    const mods = await ModuleModel.find({ _id: { $in: moduleAgg.map((m) => m._id) } })
      .select('title topicKey')
      .lean();
    mods.forEach((m) => titles.set(String(m._id), m));
  }

  const progress = progressAgg[0] || { totalPoints: 0, averagePoints: 0, storiesCompleted: 0 };
  const ratingCount = ratingAgg.reduce((sum, r) => sum + r.count, 0);
  const ratingSum = ratingAgg.reduce((sum, r) => sum + r._id * r.count, 0);

  res.json({
    users: {
      total: totalUsers,
      admins,
      players: totalUsers - admins,
      newLast7Days,
      newLast30Days,
      activeLast7Days,
      pendingAdminRequests,
    },
    signupsByDay: signupAgg.map((d) => ({ date: d._id, count: d.count })),
    progress: {
      storiesCompleted: progress.storiesCompleted,
      totalPoints: progress.totalPoints,
      averagePoints: Math.round((progress.averagePoints || 0) * 10) / 10,
    },
    levels: levelAgg.map((l) => ({ level: l._id, users: l.users })),
    topBadges: badgeAgg.map((b) => ({ badge: b._id, count: b.count })),
    topModules: moduleAgg.map((m) => {
      const mod = titles.get(String(m._id));
      return {
        moduleId: m._id,
        title: mod ? mod.title : null,
        topicKey: mod ? mod.topicKey : null,
        completions: m.completions,
      };
    }),
    feedback: {
      count: ratingCount,
      averageRating: ratingCount ? Math.round((ratingSum / ratingCount) * 10) / 10 : null,
      byRating: [1, 2, 3, 4, 5].map((r) => ({
        rating: r,
        count: (ratingAgg.find((x) => x._id === r) || { count: 0 }).count,
      })),
    },
  });
});

// GET /api/admin/users?search=&role=&activity=&sort=&page=&limit=
// activity: active (learned in last 7 days) | inactive (not in last 7 days, includes never) | never
const listUsers = asyncHandler(async (req, res) => {
  const { search, role, activity } = req.query;
  const sort = req.query.sort === undefined ? 'newest' : req.query.sort;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const and = [];

  if (typeof search === 'string' && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    and.push({ $or: [{ name: rx }, { email: rx }] });
  }
  if (role !== undefined && role !== '') {
    if (!ROLES.includes(role)) throw httpError('Role must be user or admin', 400);
    and.push({ role });
  }
  if (activity !== undefined && activity !== '') {
    const since = daysAgo(7);
    if (activity === 'active') {
      and.push({ learningDays: { $gte: since } });
    } else if (activity === 'inactive') {
      and.push({ learningDays: { $not: { $gte: since } } });
    } else if (activity === 'never') {
      and.push({ $or: [{ learningDays: { $exists: false } }, { learningDays: { $size: 0 } }] });
    } else {
      throw httpError('Activity must be active, inactive or never', 400);
    }
  }
  if (typeof sort !== 'string' || !hasOwn(SORTS, sort)) {
    throw httpError('Sort must be newest, oldest, name, points or level', 400);
  }

  const filter = and.length ? { $and: and } : {};

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-passwordHash')
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    users: users.map(summarize),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

// GET /api/admin/users/:id
const getUser = asyncHandler(async (req, res) => {
  const user = await findUserOr404(req.params.id);
  res.json({ user });
});

// POST /api/admin/users
const createUser = asyncHandler(async (req, res) => {
  const { password, age, ...fields } = cleanFields(req.body || {}, { partial: false });

  if (await User.findOne({ email: fields.email })) {
    throw httpError('Email already registered', 409);
  }

  const user = new User({
    ...fields,
    passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
    age: age === null ? undefined : age,
  });
  await saveUser(user);

  res.status(201).json({ user });
});

// PATCH /api/admin/users/:id
const updateUser = asyncHandler(async (req, res) => {
  const user = await findUserOr404(req.params.id);
  const { password, age, ...fields } = cleanFields(req.body || {}, { partial: true });

  if (Object.keys(fields).length === 0 && password === undefined && age === undefined) {
    throw httpError('Nothing to update', 400);
  }

  // Never leave the system without an admin.
  if (fields.role === 'user' && user.role === 'admin') {
    await assertAnotherAdminExists(user._id);
  }

  Object.assign(user, fields);
  if (fields.role === 'admin') user.adminRequest = 'none';
  if (password !== undefined) user.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  if (age !== undefined) user.age = age === null ? undefined : age;

  await saveUser(user);
  res.json({ user });
});

// DELETE /api/admin/users/:id  (also removes that user's feedback)
const deleteUser = asyncHandler(async (req, res) => {
  const user = await findUserOr404(req.params.id);
  if (String(user._id) === String(req.userId)) {
    throw httpError('You cannot delete your own account', 400);
  }
  // Never leave the system without an admin.
  if (user.role === 'admin') await assertAnotherAdminExists(user._id);
  await Feedback.deleteMany({ userId: user._id });
  await user.deleteOne();
  res.json({ message: 'User deleted' });
});

// DELETE /api/admin/users/:id/progress  (body: { "confirm": true })
const resetProgressForUser = asyncHandler(async (req, res) => {
  if (req.body?.confirm !== true) {
    throw httpError('Confirmation required to reset progress', 400);
  }
  const user = await findUserOr404(req.params.id);
  await resetUserProgress(user);
  res.json({ user });
});

// GET /api/admin/requests?status=pending|rejected   (default pending)
const listRequests = asyncHandler(async (req, res) => {
  const status = req.query.status === undefined ? 'pending' : req.query.status;
  if (!REQUEST_FILTERS.includes(status)) {
    throw httpError('Status must be pending or rejected', 400);
  }
  const users = await User.find({ adminRequest: status })
    .select('-passwordHash')
    .sort({ createdAt: 1 })
    .lean();
  res.json({ requests: users.map(summarize), total: users.length });
});

async function findPendingRequest(id) {
  const user = await findUserOr404(id);
  if (user.adminRequest !== 'pending') {
    throw httpError('This user has no pending admin request', 400);
  }
  return user;
}

// POST /api/admin/requests/:id/approve   (:id is the requesting user's id)
const approveRequest = asyncHandler(async (req, res) => {
  const user = await findPendingRequest(req.params.id);
  user.role = 'admin';
  user.adminRequest = 'none';
  await user.save();
  res.json({ user });
});

// POST /api/admin/requests/:id/reject
const rejectRequest = asyncHandler(async (req, res) => {
  const user = await findPendingRequest(req.params.id);
  user.adminRequest = 'rejected';
  await user.save();
  res.json({ user });
});

module.exports = {
  getStats,
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  resetProgressForUser,
  listRequests,
  approveRequest,
  rejectRequest,
};