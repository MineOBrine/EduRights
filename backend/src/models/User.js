const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  age: Number,
  language: { type: String, default: 'en' },
  points: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  badges: [String],
  completedModules: [
    {
      moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module' },
      score: Number,
      completedAt: Date
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);