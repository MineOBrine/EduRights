const Article = require('../models/Article');

async function getArticles(req, res) {
  try {
    const { category } = req.query; // optional filter: FAQ / Case Study / Article
    const filter = category ? { category } : {};
    const articles = await Article.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ articles });
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch articles', error: err.message });
  }
}

module.exports = { getArticles };