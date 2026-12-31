const mongoose = require("mongoose");
const Module = require("../models/Module");
const asyncHandler = require("../utils/asyncHandler");
const { getLang } = require("../utils/lang");

const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

// Overlays a language variant (if one exists for `lang`) on the base module.
// Works on plain objects (use .lean() on the query) and falls back to the
// base text field by field, so partial translations are fine.
const applyLanguage = (mod, lang) => {
  const variant =
    lang && lang !== "en" && mod.languageVariants ? mod.languageVariants[lang] : null;
  if (!variant) return mod;

  const translations = new Map((variant.stories || []).map((t) => [t.slug, t]));

  return {
    ...mod,
    title: variant.title || mod.title,
    description: variant.description || mod.description,
    stories: mod.stories.map((s) => {
      const t = translations.get(s.slug);
      if (!t) return s;
      return {
        ...s,
        title: t.title || s.title,
        sceneTitle: t.sceneTitle || s.sceneTitle,
        narrative: t.narrative || s.narrative,
      };
    }),
  };
};

// Story card info only (no narrative) for list/topic screens.
const toStorySummary = (s) => ({
  slug: s.slug,
  title: s.title,
  icon: s.icon,
  imageUrl: s.imageUrl,
  order: s.order,
});

const toModuleSummary = (m) => ({
  _id: m._id,
  topicKey: m.topicKey,
  title: m.title,
  description: m.description,
  icon: m.icon,
  order: m.order,
  unlockLevel: m.unlockLevel,
  storyCount: m.stories.length,
  stories: [...m.stories].sort((a, b) => a.order - b.order).map(toStorySummary),
});

// GET /api/modules
// All topics with their story cards. Public: the client compares
// unlockLevel with the user's level to show the lock.
const getModules = asyncHandler(async (req, res) => {
  const modules = await Module.find().sort({ order: 1 }).lean();
  res.json(modules.map((m) => toModuleSummary(applyLanguage(m, getLang(req)))));
});

// GET /api/modules/:idOrKey
// One topic (e.g. /api/modules/education), looked up by topicKey or by _id.
const getModule = asyncHandler(async (req, res) => {
  const { idOrKey } = req.params;

  const mod = mongoose.isValidObjectId(idOrKey)
    ? await Module.findById(idOrKey).lean()
    : await Module.findOne({ topicKey: idOrKey.toLowerCase() }).lean();

  if (!mod) throw httpError(404, "Module not found");

  res.json(toModuleSummary(applyLanguage(mod, getLang(req))));
});

// GET /api/modules/:topicKey/:slug
// Full story for the story intro page (/story/education/mia).
// Includes moduleId because the quiz endpoints are keyed by moduleId + slug.
const getStory = asyncHandler(async (req, res) => {
  const { topicKey, slug } = req.params;

  const found = await Module.findOne({ topicKey: topicKey.toLowerCase() }).lean();
  if (!found) throw httpError(404, "Module not found");

  const mod = applyLanguage(found, getLang(req));
  const story = mod.stories.find((s) => s.slug === slug.toLowerCase());
  if (!story) throw httpError(404, "Story not found");

  res.json({
    module: {
      _id: mod._id,
      topicKey: mod.topicKey,
      title: mod.title,
      unlockLevel: mod.unlockLevel,
    },
    story,
  });
});

module.exports = { getModules, getModule, getStory };