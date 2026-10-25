const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, enum: ['FAQ', 'Case Study', 'Article'], required: true },
  body: { type: String, required: true },
  tags: [String]
}, { timestamps: true });

module.exports = mongoose.model('Article', articleSchema);