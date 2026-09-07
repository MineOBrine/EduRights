const mongoose = require("mongoose");
const Module = require("../models/Module");
const asyncHandler = require("../utils/asyncHandler");

// Applies a language variant on top of the base module fields, if one
// exists for the requested language. Falls back to base fields silently.
const applyLanguage = (moduleDoc, lang) => {
  const obj = moduleDoc.toObject();
  if (!lang || lang === "en") return obj;

  const variant = obj.languageVariants && obj.languageVariants[lang];
  if (!variant) return obj;

  return {
    ...obj,
    title: variant.title || obj.title,
    description: variant.description || obj.description,
    content: variant.content && variant.content.length ? variant.content : obj.content,
  };
};

// GET /api/modules
// Lightweight list for a module menu/index screen — no need to ship
// full story content for every module up front.
const getModules = asyncHandler(async (req, res) => {
  const lang = req.query.lang;

  const modules = await Module.find()
    .select("title topic description order languageVariants")
    .sort({ order: 1 });

  const result = modules.map((m) => {
    const applied = applyLanguage(m, lang);
    delete applied.languageVariants; // internal detail, not needed by list consumers
    return applied;
  });

  res.json(result);
});

// GET /api/modules/:id
const getModuleById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    const err = new Error("Invalid module id");
    err.status = 400;
    throw err;
  }

  const moduleDoc = await Module.findById(req.params.id);

  if (!moduleDoc) {
    const err = new Error("Module not found");
    err.status = 404;
    throw err;
  }

  const lang = req.query.lang;
  const applied = applyLanguage(moduleDoc, lang);
  delete applied.languageVariants;

  res.json(applied);
});

module.exports = { getModules, getModuleById };
