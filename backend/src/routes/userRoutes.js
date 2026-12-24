const express = require("express");
const requireAuth = require("../middleware/auth");
const {
  getMe,
  updateMe,
  resetProgress,
  getCompleted,
} = require("../controllers/userController");

const router = express.Router();

// GET /api/users/me: current user's profile
router.get("/me", requireAuth, getMe);

// PATCH /api/users/me: name and avatar only
router.patch("/me", requireAuth, updateMe);

// DELETE /api/users/me/progress: body { "confirm": true }
router.delete("/me/progress", requireAuth, resetProgress);

// GET /api/users/completed: feeds Scenarios / Profile / My Progress
router.get("/completed", requireAuth, getCompleted);

module.exports = router;