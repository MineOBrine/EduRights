const Article = require('../models/Articles');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

// GET /api/articles?category=FAQ|Case Study|Article  (category is optional)
const getArticles = asyncHandler(async (req, res) => {
  const { category } = req.query;
  const filter = {};

  if (category !== undefined && category !== '') {
    if (typeof category !== 'string') throw httpError('Invalid category', 400);
    filter.category = category;
  }

  const articles = await Article.find(filter).sort({ createdAt: -1 });
  res.status(200).json({ articles });
});

module.exports = { getArticles };