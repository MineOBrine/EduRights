const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { resetUserProgress } = require('../services/progressService');

async function loadUser(userId) {
  const user = await User.findById(userId);
  if (!user) throw httpError('User not found', 404);
  return user;
}

// GET /api/users/me
const getMe = asyncHandler(async (req, res) => {
  const user = await loadUser(req.userId);
  res.status(200).json({ user });
});

// PATCH /api/users/me  (only name and avatar are accepted)
const updateMe = asyncHandler(async (req, res) => {
  const { name, avatar } = req.body || {};

  if (name === undefined && avatar === undefined) {
    throw httpError('Nothing to update: send name and/or avatar', 400);
  }
  if (name !== undefined && (typeof name !== 'string' || name.trim().length < 2)) {
    throw httpError('Name must be at least 2 characters', 400);
  }
  if (
    avatar !== undefined &&
    (typeof avatar !== 'string' || !avatar.trim() || avatar.trim().length > 32)
  ) {
    throw httpError('Avatar must be a short non-empty string', 400);
  }

  const user = await loadUser(req.userId);
  if (name !== undefined) user.name = name.trim();
  if (avatar !== undefined) user.avatar = avatar.trim();

  await user.save();
  res.status(200).json({ user });
});

// DELETE /api/users/me/progress  (body: { "confirm": true })
const resetProgress = asyncHandler(async (req, res) => {
  if (req.body?.confirm !== true) {
    throw httpError('Confirmation required to reset progress', 400);
  }
  const user = await loadUser(req.userId);
  await resetUserProgress(user);
  res.status(200).json({ user });
});

// Prathamesh: add getCompleted here and to the exports below.
module.exports = { getMe, updateMe, resetProgress /*, getCompleted */ };