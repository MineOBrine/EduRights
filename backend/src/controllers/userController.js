const mongoose = require("mongoose");
const User = require("../models/User");
const Module = require("../models/Module");
const asyncHandler = require("../utils/asyncHandler");

// PATCH /api/users/progress
//
// The SRS describes this as "update a user's progress, including
// points, level and badges" — but points/level/badges/score are all
// derived server-side from quiz submissions (see quizController.js's
// submitQuiz + gamificationService.applyProgress) and must never be
// accepted from the client directly. That leaves nothing legitimate
// for a client-driven "progress patch" to set on those fields.
//
// So this endpoint's actual job is: record which module the user is
// currently viewing/working on (lastVisitedModule), useful for a
// "continue where you left off" dashboard widget. It then returns the
// user's current authoritative progress state (points/level/badges)
// as the response, without ever writing to them from request input.
//
// Body: { moduleId: "<id>" }
const updateProgress = asyncHandler(async (req, res) => {
  const { moduleId } = req.body;

  if (!moduleId || !mongoose.isValidObjectId(moduleId)) {
    const err = new Error("A valid moduleId is required");
    err.status = 400;
    throw err;
  }

  const moduleExists = await Module.exists({ _id: moduleId });
  if (!moduleExists) {
    const err = new Error("Module not found");
    err.status = 404;
    throw err;
  }

  // req.userId is set by requireAuth (see middleware/auth.js)
  const user = await User.findById(req.userId);
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }

  user.lastVisitedModule = {
    moduleId,
    visitedAt: new Date(),
  };

  await user.save();

  res.json({
    lastVisitedModule: user.lastVisitedModule,
    points: user.points,
    level: user.level,
    badges: user.badges,
  });
});

// GET /api/users/completed
//
// Returns the authenticated user's completedModules, populated with
// basic module info so the frontend can render a "completed topics"
// list and let the user reopen any of them (AC-05) without a second
// round trip per module.
const getCompletedModules = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId).populate({
    path: "completedModules.moduleId",
    select: "title topic order",
  });

  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }

  const completed = user.completedModules.map((cm) => ({
    module: cm.moduleId, // populated { _id, title, topic, order }
    score: cm.score,
    completedAt: cm.completedAt,
  }));

  res.json({ completedModules: completed });
});

module.exports = { updateProgress, getCompletedModules };