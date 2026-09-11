const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { applyProgress } = require("../services/gamificationService");

const assertValidId = (id, label) => {
  if (!mongoose.isValidObjectId(id)) {
    const err = new Error(`Invalid ${label}`);
    err.status = 400;
    throw err;
  }
};

// GET /api/quizzes/:moduleId
// Returns questions WITHOUT correctIndex — the client should never
// see the answer key.
const getQuizByModule = asyncHandler(async (req, res) => {
  assertValidId(req.params.moduleId, "moduleId");

  const quiz = await Quiz.findOne({ moduleId: req.params.moduleId });

  if (!quiz) {
    const err = new Error("Quiz not found for this module");
    err.status = 404;
    throw err;
  }

  const sanitized = {
    moduleId: quiz.moduleId,
    questions: quiz.questions.map((q) => ({
      questionText: q.questionText,
      options: q.options,
      points: q.points,
    })),
  };

  res.json(sanitized);
});

// POST /api/quizzes/:moduleId/submit
// Body: { answers: [selectedOptionIndex, ...] } — one entry per question,
// in the same order the questions were returned by GET.
// Score is computed here, server-side, from the stored correctIndex —
// the client never sends a score.
const submitQuiz = asyncHandler(async (req, res) => {
  assertValidId(req.params.moduleId, "moduleId");

  const { answers } = req.body;

  if (!Array.isArray(answers)) {
    const err = new Error("answers must be an array of option indices");
    err.status = 400;
    throw err;
  }

  const quiz = await Quiz.findOne({ moduleId: req.params.moduleId });
  if (!quiz) {
    const err = new Error("Quiz not found for this module");
    err.status = 404;
    throw err;
  }

  if (answers.length !== quiz.questions.length) {
    const err = new Error(
      `Expected ${quiz.questions.length} answers, received ${answers.length}`
    );
    err.status = 400;
    throw err;
  }

  // req.userId is set by requireAuth (see middleware/auth.js)
  const user = await User.findById(req.userId);
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }

  let scoreEarned = 0;
  let correctCount = 0;
  const maxScore = quiz.questions.reduce((sum, q) => sum + q.points, 0);

  quiz.questions.forEach((q, i) => {
    const selected = answers[i];
    const isValidSelection =
      Number.isInteger(selected) && selected >= 0 && selected < q.options.length;

    if (isValidSelection && selected === q.correctIndex) {
      scoreEarned += q.points;
      correctCount += 1;
    }
  });

  // Record/replace this module's completion entry (retakes overwrite,
  // rather than stacking duplicate entries for the same module).
  const existingIndex = user.completedModules.findIndex(
    (cm) => cm.moduleId.toString() === req.params.moduleId
  );

  const isFirstCompletion = existingIndex === -1;
  const previousScore = isFirstCompletion ? 0 : user.completedModules[existingIndex].score;

  const completionEntry = {
    moduleId: req.params.moduleId,
    score: scoreEarned,
    completedAt: new Date(),
  };

  if (isFirstCompletion) {
    user.completedModules.push(completionEntry);
  } else {
    user.completedModules[existingIndex] = completionEntry;
  }

  // Only award the *improvement* in points on a retake, so replaying a
  // quiz can't be used to farm points repeatedly.
  const pointsDelta = isFirstCompletion ? scoreEarned : Math.max(0, scoreEarned - previousScore);
  user.points += pointsDelta;

  // Level + badges are derived from points/completedModules in one
  // shared place (services/gamificationService.js) so this logic isn't
  // duplicated between quiz submission and the progress endpoint.
  const { level, newBadges } = applyProgress(user);

  await user.save();

  res.json({
    moduleId: req.params.moduleId,
    correctCount,
    totalQuestions: quiz.questions.length,
    scoreEarned,
    maxScore,
    pointsAwarded: pointsDelta,
    totalPoints: user.points,
    level,
    newBadges,
    badges: user.badges,
  });
});

module.exports = { getQuizByModule, submitQuiz };