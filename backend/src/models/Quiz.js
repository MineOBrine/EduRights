const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, "Question text is required"],
      trim: true,
    },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 2,
        message: "Each question needs at least 2 options",
      },
    },
    correctIndex: {
      type: Number,
      required: true,
      validate: {
        validator: function (value) {
          // `this` is the question subdocument, so options is available here
          return Number.isInteger(value) && value >= 0 && value < this.options.length;
        },
        message: "correctIndex must point to a valid option",
      },
    },
    // Optional lead-in shown above the question, e.g. "The car stops right next to you."
    scene: {
      type: String,
      trim: true,
      default: "",
    },
    // Optional: one short result line per option (what happens if you pick it)
    outcomes: {
      type: [String],
      default: undefined,
      validate: {
        validator: function (arr) {
          return !arr || arr.length === 0 || arr.length === this.options.length;
        },
        message: "outcomes must have exactly one entry per option",
      },
    },
    // Shown after the child answers, e.g. "Every child has the Right to Free and Compulsory Education..."
    explanation: {
      type: String,
      trim: true,
      default: "",
    },
    // Points per right answer (first completion only, enforced in the controller)
    points: {
      type: Number,
      default: 20,
      min: 0,
    },
  },
  { _id: false }
);

// A translated question. Matches the base question by position (same index),
// so correctIndex and points always come from the English question.
const translatedQuestionSchema = new mongoose.Schema(
  {
    scene: { type: String, trim: true },
    questionText: { type: String, trim: true },
    options: { type: [String], default: undefined },
    outcomes: { type: [String], default: undefined },
    explanation: { type: String, trim: true },
  },
  { _id: false }
);

const quizTranslationSchema = new mongoose.Schema(
  { questions: { type: [translatedQuestionSchema], default: undefined } },
  { _id: false }
);

// One quiz per story: identified by the module (topic) plus the story's slug.
const quizSchema = new mongoose.Schema({
  moduleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Module",
    required: [true, "moduleId is required"],
  },
  storySlug: {
    type: String,
    required: [true, "storySlug is required"],
    trim: true,
    lowercase: true,
  },
  // Keyed by language code, e.g. { hi: { questions: [...] } }
  translations: {
    type: Map,
    of: quizTranslationSchema,
    default: undefined,
  },
  questions: {
    type: [questionSchema],
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length > 0,
      message: "Quiz must have at least one question",
    },
  },
});

quizSchema.index({ moduleId: 1, storySlug: 1 }, { unique: true });

// A translation must line up with the English quiz: same number of questions,
// and the same number of options (and outcomes) in each question.
quizSchema.pre("validate", function () {
  if (!this.translations) return;
  for (const [lang, t] of this.translations) {
    const tq = (t && t.questions) || [];
    if (tq.length !== this.questions.length) {
      throw new Error(`translations.${lang}: expected ${this.questions.length} questions, got ${tq.length}`);
    }
    tq.forEach((q, i) => {
      const base = this.questions[i];
      if (q.options && q.options.length && q.options.length !== base.options.length) {
        throw new Error(`translations.${lang}: question ${i + 1} needs ${base.options.length} options, got ${q.options.length}`);
      }
      if (q.outcomes && q.outcomes.length && q.outcomes.length !== base.options.length) {
        throw new Error(`translations.${lang}: question ${i + 1} needs ${base.options.length} outcomes, got ${q.outcomes.length}`);
      }
    });
  }
});

module.exports = mongoose.model("Quiz", quizSchema);