const storyKey = (moduleId, slug) => `${moduleId}:${slug}`;

const completedKeySet = (user) =>
  new Set((user.completedModules || []).map((cm) => storyKey(cm.moduleId, cm.storySlug)));

const getModuleStats = (user, modules = []) => {
  const done = completedKeySet(user);
  return modules.map((m) => {
    const stories = m.stories || [];
    const storiesCompleted = stories.filter((s) => done.has(storyKey(m._id, s.slug))).length;
    return {
      module: m,
      storyCount: stories.length,
      storiesCompleted,
      completed: stories.length > 0 && storiesCompleted === stories.length,
    };
  });
};

module.exports = { storyKey, completedKeySet, getModuleStats };