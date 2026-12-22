const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

// POST /api/feedback
const createFeedback = asyncHandler(async (req, res) => {
  const { moduleId, rating, comment } = req.body || {};

  const ratingValue = Number(rating);
  if (!Number.isInteger(ratingValue) || ratingValue < 1 || ratingValue > 5) {
    throw httpError('Rating must be a whole number from 1 to 5', 400);
  }

  const hasModule = moduleId !== undefined && moduleId !== null && moduleId !== '';
  if (hasModule && !mongoose.isValidObjectId(moduleId)) {
    throw httpError('Invalid moduleId', 400);
  }

  if (comment !== undefined && comment !== null && typeof comment !== 'string') {
    throw httpError('Comment must be text', 400);
  }
  if (typeof comment === 'string' && comment.trim().length > 1000) {
    throw httpError('Comment must be 1000 characters or fewer', 400);
  }

  const feedback = await Feedback.create({
    userId: req.userId,
    moduleId: hasModule ? moduleId : undefined,
    rating: ratingValue,
    comment: typeof comment === 'string' ? comment.trim() : '',
  });

  res.status(201).json({ feedback });
});

module.exports = { createFeedback };