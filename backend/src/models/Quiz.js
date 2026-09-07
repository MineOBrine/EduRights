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
          // `this` is the subdocument, so options is available here
          return Number.isInteger(value) && value >= 0 && value < this.options.length;
        },
        message: "correctIndex must point to a valid option",
      },
    },
    points: {
      type: Number,
      default: 10,
      min: 0,
    },
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema({
  moduleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Module",
    required: [true, "moduleId is required"],
    unique: true, // one quiz per module
  },
  questions: {
    type: [questionSchema],
    required: true,
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length > 0,
      message: "Quiz must have at least one question",
    },
  },
});

module.exports = mongoose.model("Quiz", quizSchema);
