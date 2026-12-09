const mongoose = require("mongoose");

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// One story/scenario inside a topic, e.g. "Mia's Lunch Money".
// The quiz for a story lives in the Quiz collection (moduleId + story slug).
const storySchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: [true, "Story slug is required"],
      trim: true,
      lowercase: true,
      match: [SLUG_REGEX, "Slug may only contain lowercase letters, numbers and hyphens"],
    },
    title: {
      type: String,
      required: [true, "Story title is required"], // card title, e.g. "Mia's Lunch Money"
      trim: true,
      maxlength: 100,
    },
    sceneTitle: {
      type: String,
      required: [true, "Scene title is required"], // story page heading
      trim: true,
      maxlength: 150,
    },
    narrative: {
      type: String,
      required: [true, "Narrative is required"],
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    icon: {
      type: String,
      trim: true,
      default: "",
    },
    order: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

// Translatable fields only. Stories are matched to the base stories by slug.
const storyTranslationSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, trim: true, lowercase: true },
    title: { type: String, trim: true },
    sceneTitle: { type: String, trim: true },
    narrative: { type: String, trim: true },
  },
  { _id: false }
);

const languageVariantSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    description: { type: String, trim: true },
    stories: { type: [storyTranslationSchema], default: undefined },
  },
  { _id: false }
);

// A Module is a topic, e.g. "Right to Education".
const moduleSchema = new mongoose.Schema({
  topicKey: {
    type: String,
    required: [true, "topicKey is required"], // used in URLs, e.g. "education"
    unique: true,
    trim: true,
    lowercase: true,
    match: [SLUG_REGEX, "topicKey may only contain lowercase letters, numbers and hyphens"],
  },
  title: {
    type: String,
    required: [true, "Title is required"], // e.g. "Right to Education"
    trim: true,
    maxlength: 150,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
  },
  icon: {
    type: String,
    trim: true,
    default: "",
  },
  order: {
    type: Number,
    required: [true, "Order is required"],
    min: 0,
  },
  // Minimum user level needed to open this topic (e.g. Right to Safety = 3)
  unlockLevel: {
    type: Number,
    default: 1,
    min: 1,
  },
  stories: {
    type: [storySchema],
    validate: [
      {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Module must have at least one story",
      },
      {
        validator: (arr) => new Set(arr.map((s) => s.slug)).size === arr.length,
        message: "Story slugs must be unique within a module",
      },
    ],
  },
  // Keyed by language code, e.g. { hi: { title, description, stories: [...] } }
  languageVariants: {
    type: Map,
    of: languageVariantSchema,
    default: undefined,
  },
});

moduleSchema.index({ order: 1 });

module.exports = mongoose.model("Module", moduleSchema);