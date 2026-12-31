const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");
const Module = require("../models/Module");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { getLang } = require("../utils/lang");
const {
  applyProgress,
  recordActivity,
  POINTS_PER_LEVEL,
} = require("../services/gamificationService");

const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const assertValidModuleId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid moduleId");
};

const findQuiz = async (moduleId, storySlug) => {
  assertValidModuleId(moduleId);
  const quiz = await Quiz.findOne({ moduleId, storySlug: storySlug.toLowerCase() });
  if (!quiz) throw httpError(404, "Quiz not found for this story");
  return quiz;
};

const isValidIndex = (value, length) =>
  Number.isInteger(value) && value >= 0 && value < length;

// The translation of one question for ?lang=, or {} so every field falls back to English.
const translationFor = (quiz, lang, index) => {
  const t = lang && quiz.translations ? quiz.translations.get(lang) : null;
  return (t && t.questions && t.questions[index]) || {};
};
const text = (translated, base) => translated || base;
const list = (translated, base) => (translated && translated.length ? translated : base);

// GET /api/quizzes/:moduleId/:storySlug
// Questions WITHOUT correctIndex or explanation: the answer key never
// leaves the server until the child has answered (see answerQuestion).
const getQuiz = asyncHandler(async (req, res) => {
  const quiz = await findQuiz(req.params.moduleId, req.params.storySlug);
  const lang = getLang(req);

  res.json({
    moduleId: quiz.moduleId,
    storySlug: quiz.storySlug,
    questions: quiz.questions.map((q, i) => {
      const tq = translationFor(quiz, lang, i);
      return {
        scene: text(tq.scene, q.scene),
        questionText: text(tq.questionText, q.questionText),
        options: list(tq.options, q.options),
        points: q.points,
      };
    }),
  });
});

// POST /api/quizzes/:moduleId/:storySlug/answer
// Body: { questionIndex, selectedIndex }
// Feedback for ONE question (right/wrong + explanation). Awards nothing;
// points are only ever awarded by submitQuiz.
const answerQuestion = asyncHandler(async (req, res) => {
  const quiz = await findQuiz(req.params.moduleId, req.params.storySlug);
  const { questionIndex, selectedIndex } = req.body;

  if (!isValidIndex(questionIndex, quiz.questions.length)) {
    throw httpError(400, "Invalid questionIndex");
  }
  const question = quiz.questions[questionIndex];

  if (!isValidIndex(selectedIndex, question.options.length)) {
    throw httpError(400, "Invalid selectedIndex");
  }

  // ?lang= translates the feedback text only; correctness always comes from the English question
  const tq = translationFor(quiz, getLang(req), questionIndex);
  const outcomes = list(tq.outcomes, question.outcomes);

  res.json({
    correct: selectedIndex === question.correctIndex,
    correctIndex: question.correctIndex,
    outcome: outcomes && outcomes.length ? outcomes[selectedIndex] : null,
    explanation: text(tq.explanation, question.explanation),
  });
});

// POST /api/quizzes/:moduleId/:storySlug/submit
// Body: { answers: [selectedIndex, ...] }, one per question, in order.
// The score is computed here from the stored correctIndex; the client
// never sends a score.
const submitQuiz = asyncHandler(async (req, res) => {
  const { moduleId, storySlug: rawSlug } = req.params;
  const storySlug = rawSlug.toLowerCase();
  const { answers } = req.body;

  if (!Array.isArray(answers)) {
    throw httpError(400, "answers must be an array of option indices");
  }

  const quiz = await findQuiz(moduleId, storySlug);

  if (answers.length !== quiz.questions.length) {
    throw httpError(
      400,
      `Expected ${quiz.questions.length} answers, received ${answers.length}`
    );
  }

  const moduleDoc = await Module.findById(moduleId).select("unlockLevel").lean();
  if (!moduleDoc) throw httpError(404, "Module not found");

  // req.userId is set by requireAuth (middleware/auth.js)
  const user = await User.findById(req.userId);
  if (!user) throw httpError(404, "User not found");

  // Server-side lock: a child can't skip ahead by typing the URL.
  if (user.level < moduleDoc.unlockLevel) {
    throw httpError(403, `This topic unlocks at level ${moduleDoc.unlockLevel}`);
  }

  // Score
  let correctCount = 0;
  let scoreEarned = 0;
  const maxScore = quiz.questions.reduce((sum, q) => sum + q.points, 0);

  quiz.questions.forEach((q, i) => {
    if (isValidIndex(answers[i], q.options.length) && answers[i] === q.correctIndex) {
      correctCount += 1;
      scoreEarned += q.points;
    }
  });

  const totalQuestions = quiz.questions.length;

  // One completedModules entry per story. NOTE: needs storySlug,
  // correctCount and totalQuestions on the User schema's completedModules
  // subdocument, otherwise Mongoose silently drops them and every
  // submission would look like a first completion.
  const existing = user.completedModules.find(
    (cm) => cm.moduleId.toString() === moduleId && cm.storySlug === storySlug
  );
  const isFirstCompletion = !existing;

  // Points: the first completion pays the full score. A replay pays only the
  // IMPROVEMENT over the best score so far (so a child who started low can
  // still reach every level, and replaying can never pay more than the
  // story's maximum). The stored best result is updated, so the UI can
  // show "best %".
  let pointsAwarded = 0;
  if (isFirstCompletion) {
    pointsAwarded = scoreEarned;
    user.points += pointsAwarded;
    user.completedModules.push({
      moduleId,
      storySlug,
      score: scoreEarned,
      correctCount,
      totalQuestions,
      completedAt: new Date(),
    });
  } else if (scoreEarned > existing.score) {
    pointsAwarded = scoreEarned - existing.score;
    user.points += pointsAwarded;
    existing.score = scoreEarned;
    existing.correctCount = correctCount;
  }

  // All modules in order. Loaded before applyProgress because the badge
  // rules (Module Champion, Rights Defender) need each module's story list,
  // and reused below to find the next story.
  const allModules = await Module.find()
    .sort({ order: 1 })
    .select("topicKey unlockLevel stories")
    .lean();

  // Streak: any submission (including a replay) counts as a learning day.
  recordActivity(user);

  // Level + badges come from the gamification service; it mutates the user
  // in place and we save once.
  const { level, newBadges } = applyProgress(user, { modules: allModules });

  await user.save();

  // Next story in module order, for the "Next Scenario" button. null when
  // it is the last story or the next topic is still locked.
  const ordered = allModules.flatMap((m) =>
    [...m.stories]
      .sort((a, b) => a.order - b.order)
      .map((s) => ({
        moduleId: m._id.toString(),
        topicKey: m.topicKey,
        unlockLevel: m.unlockLevel,
        slug: s.slug,
        title: s.title,
      }))
  );
  const at = ordered.findIndex((s) => s.moduleId === moduleId && s.slug === storySlug);
  const next = at >= 0 ? ordered[at + 1] : undefined;
  const nextStory =
    next && next.unlockLevel <= user.level
      ? { topicKey: next.topicKey, slug: next.slug, title: next.title }
      : null;

  res.json({
    moduleId,
    storySlug,
    correctCount,
    totalQuestions,
    percent: Math.round((correctCount / totalQuestions) * 100),
    perfectScore: correctCount === totalQuestions,
    scoreEarned,
    maxScore,
    isFirstCompletion,
    pointsAwarded,
    totalPoints: user.points,
    level,
    pointsToNextLevel: POINTS_PER_LEVEL - (user.points % POINTS_PER_LEVEL),
    newBadges,
    badges: user.badges,
    nextStory,
  });
});

module.exports = { getQuiz, answerQuestion, submitQuiz };