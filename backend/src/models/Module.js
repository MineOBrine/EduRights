const mongoose = require("mongoose");

const CONTENT_BLOCK_TYPES = ["narration", "dialogue", "image", "scenario", "tip"];

const contentBlockSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: CONTENT_BLOCK_TYPES,
    },
    body: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

// A language variant mirrors the translatable fields of the module.
// Keeping it un-required per-field means a partial translation
// (e.g. title translated, content not yet) still saves fine.
const languageVariantSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    description: { type: String, trim: true },
    content: { type: [contentBlockSchema], default: undefined },
  },
  { _id: false }
);

const moduleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, "Title is required"],
    trim: true,
    maxlength: 150,
  },
  topic: {
    type: String,
    required: [true, "Topic is required"],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
  },
  content: {
    type: [contentBlockSchema],
    required: true,
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length > 0,
      message: "Module must have at least one content block",
    },
  },
  order: {
    type: Number,
    required: [true, "Order is required"],
    min: 0,
  },
  // Keyed by language code, e.g. { hi: { title, description, content }, mr: {...} }
  languageVariants: {
    type: Map,
    of: languageVariantSchema,
    default: undefined,
  },
});

moduleSchema.index({ order: 1 });

module.exports = mongoose.model("Module", moduleSchema);
