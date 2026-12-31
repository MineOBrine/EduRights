const mongoose = require('mongoose');

const translationSchema = new mongoose.Schema(
  { title: { type: String, trim: true }, body: { type: String, trim: true } },
  { _id: false }
);

const articleSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, enum: ['FAQ', 'Case Study', 'Article'], required: true },
  body: { type: String, required: true },
  tags: [String],
  // Keyed by language code, e.g. { hi: { title, body } }. Category stays English.
  translations: { type: Map, of: translationSchema, default: undefined }
}, { timestamps: true });

module.exports = mongoose.model('Article', articleSchema);