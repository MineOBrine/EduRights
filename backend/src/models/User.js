const mongoose = require("mongoose");

// One entry per COMPLETED STORY (the array keeps its name for compatibility).
// Used for first-completion checks, stats and badges.
const completedModuleSchema = new mongoose.Schema(
  {
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
      required: true,
    },
    storySlug: { type: String, required: true, trim: true, lowercase: true },
    score: { type: Number, required: true, min: 0 },
    correctCount: { type: Number, required: true, min: 0 },
    totalQuestions: { type: Number, required: true, min: 1 },
    completedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    age: { type: Number }, // optional
    language: { type: String, default: "en" },
    avatar: { type: String, default: "owl" },
    points: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1 },
    badges: [String],
    completedModules: [completedModuleSchema],

    // Streak tracking (field names match Part A)
    currentStreak: { type: Number, default: 0, min: 0 },
    bestStreak: { type: Number, default: 0, min: 0 },
    learningDays: [Date],

    // Roles for the admin pages. Everyone registers as a player; admin is only
    // ever granted on the server (seeded admin, or an admin approving a request).
    role: { type: String, enum: ["player", "admin"], default: "player" },
    // Someone who chose "Admin" at signup stays a player with this set to
    // "pending" until an existing admin approves ("none" or "rejected" otherwise).
    adminRequest: { type: String, enum: ["none", "pending", "rejected"], default: "none" },
  },
  { timestamps: true }
);

// Never send the password hash out in API responses
userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);