const User = require("../models/User");
const Module = require("../models/Module");
const asyncHandler = require("../utils/asyncHandler");
const BADGE_RULES = require("../config/badgeRules");
const { storyKey } = require("../services/progressStats");
const {
  levelForPoints,
  POINTS_PER_LEVEL,
  dayKey,
  shiftKey,
} = require("../services/gamificationService");

// GET /api/users/me
async function getMe(req, res) {
  try {
    const user = await User.findById(req.userId).select("-passwordHash");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ user });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch user", error: err.message });
  }
}

// GET /api/users/completed
// Feeds the Scenarios, Profile and My Progress pages.
const getCompleted = asyncHandler(async (req, res) => {
  const [user, modules] = await Promise.all([
    User.findById(req.userId),
    Module.find().sort({ order: 1 }).lean(),
  ]);
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }

  const byStory = new Map(
    user.completedModules.map((cm) => [storyKey(cm.moduleId, cm.storySlug), cm])
  );

  let storiesCompleted = 0,
    totalStories = 0,
    answersRight = 0,
    perfectScores = 0,
    percentSum = 0,
    modulesCompleted = 0;

  // Built by walking existing modules and stories, so completions whose story
  // was deleted are ignored everywhere, totals included.
  const modulesOut = modules.map((m) => {
    const stories = [...(m.stories || [])]
      .sort((a, b) => a.order - b.order)
      .map((s) => {
        totalStories++;
        const cm = byStory.get(storyKey(m._id, s.slug));
        if (!cm) {
          return { slug: s.slug, title: s.title, icon: s.icon, status: "not_played", bestPercent: null };
        }
        const pct =
          cm.totalQuestions > 0 ? Math.round((cm.correctCount / cm.totalQuestions) * 100) : 0;
        storiesCompleted++;
        answersRight += cm.correctCount || 0;
        percentSum += pct;
        if (cm.totalQuestions > 0 && cm.correctCount === cm.totalQuestions) perfectScores++;
        return { slug: s.slug, title: s.title, icon: s.icon, status: "completed", bestPercent: pct };
      });

    const done = stories.filter((s) => s.status === "completed").length;
    const completed = stories.length > 0 && done === stories.length;
    if (completed) modulesCompleted++;

    return {
      moduleId: m._id,
      topicKey: m.topicKey,
      title: m.title,
      icon: m.icon,
      unlockLevel: m.unlockLevel,
      locked: user.level < m.unlockLevel, // locked modules are still listed
      storiesCompleted: done,
      storyCount: stories.length,
      completed,
      stories,
    };
  });

  const points = user.points;
  const level = levelForPoints(points);
  const pointsIntoLevel = points - (level - 1) * POINTS_PER_LEVEL;

  const days = new Set((user.learningDays || []).map(dayKey));
  const today = dayKey(new Date());
  const yesterday = shiftKey(today, -1);
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const date = shiftKey(today, -i);
    last7Days.push({ date, learned: days.has(date) });
  }

  const ctx = { modules };
  const badges = BADGE_RULES.map((r) => {
    const earned = user.badges.includes(r.id);
    return {
      id: r.id,
      name: r.name,
      description: r.description,
      target: r.target,
      progress: earned ? r.target : Math.min(r.progress(user, ctx), r.target),
      earned,
    };
  });

  res.json({
    level: { level, points, pointsIntoLevel, pointsToNextLevel: POINTS_PER_LEVEL - pointsIntoLevel },
    totals: {
      storiesCompleted,
      totalStories,
      modulesCompleted,
      totalModules: modules.length,
      averageScorePercent: storiesCompleted ? Math.round(percentSum / storiesCompleted) : null,
      answersRight,
      perfectScores,
    },
    streak: {
      // A streak not continued today or yesterday is broken, so show 0.
      current: days.has(today) || days.has(yesterday) ? user.currentStreak || 0 : 0,
      best: user.bestStreak || 0,
      daysLearned: days.size,
      last7Days,
    },
    badges,
    modules: modulesOut,
  });
});

module.exports = { getMe, getCompleted };