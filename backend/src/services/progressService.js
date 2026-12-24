async function resetUserProgress(user) {
  user.points = 0;
  user.level = 1;
  user.badges = [];
  user.completedModules = [];
  user.currentStreak = 0;
  user.bestStreak = 0;
  user.learningDays = [];
  await user.save();
  return user;
}

module.exports = { resetUserProgress };