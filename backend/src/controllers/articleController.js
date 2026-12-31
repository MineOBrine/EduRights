const Article = require('../models/Article');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { getLang } = require('../utils/lang');

// GET /api/articles?category=FAQ|Case Study|Article&lang=hi  (both optional)
// With lang, title and body come from the translation when one exists
// (falling back to English field by field). The category value stays English.
const getArticles = asyncHandler(async (req, res) => {
  const { category } = req.query;
  const filter = {};

  if (category !== undefined && category !== '') {
    if (typeof category !== 'string') throw httpError('Invalid category', 400);
    filter.category = category;
  }

  const lang = getLang(req);
  const found = await Article.find(filter).sort({ createdAt: -1 }).lean();

  const articles = found.map(({ translations, ...article }) => {
    const t = lang && translations ? translations[lang] : null;
    return t
      ? { ...article, title: t.title || article.title, body: t.body || article.body }
      : article;
  });

  res.status(200).json({ articles });
});

module.exports = { getArticles };