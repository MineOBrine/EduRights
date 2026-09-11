// NEW / ASSUMED FILE — not Aditya's actual model.
//
// This is a compatible implementation inferred from the project plan
// plus how quizController.js already reads/writes user.points,
// user.level, and user.completedModules. If Aditya's real User.js
// differs (field names, whether completedModules.moduleId is a ref,
// etc.), reconcile against that before merging — this is a stand-in,
// not a source of truth.
//
// Two additions beyond the plan's sketch, both flagged for your team:
//  - completedModules.moduleId is a ref: "Module", so GET /completed
//    can populate title/topic in one query without a second lookup.
//  - lastVisitedModule, used by PATCH /api/users/progress to record
//    "continue where you left off" state (see userController.js for
//    the reasoning).

const mongoose = require("mongoose");

const completedModuleSchema = new mongoose.Schema(
  {
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Name is required"],
    trim: true,
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    trim: true,
    lowercase: true,
  },
  passwordHash: {
    type: String,
    required: true,
    select: false, // never returned by default queries
  },
  age: {
    type: Number,
  },
  language: {
    type: String,
    default: "en",
  },
  points: {
    type: Number,
    default: 0,
    min: 0,
  },
  level: {
    type: Number,
    default: 1,
    min: 1,
  },
  badges: {
    type: [String],
    default: [],
  },
  completedModules: {
    type: [completedModuleSchema],
    default: [],
  },
  // Which module the user most recently opened/viewed. Not part of
  // the SRS's User sketch — added to give PATCH /api/users/progress
  // something legitimate to update, since points/level/badges/scores
  // are all server-derived and can't be client-supplied. See
  // userController.js.
  lastVisitedModule: {
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
    },
    visitedAt: {
      type: Date,
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("User", userSchema);