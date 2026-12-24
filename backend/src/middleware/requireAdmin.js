const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

module.exports = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.userId).select('role');
  if (!user) throw httpError('User not found', 401);
  if (user.role !== 'admin') throw httpError('Admin access required', 403);
  next();
});