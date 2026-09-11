const express = require("express");
const requireAuth = require("../middleware/auth");
const {
  updateProgress,
  getCompletedModules,
} = require("../controllers/userController");

const router = express.Router();

// PATCH /api/users/progress — requires auth, records lastVisitedModule
router.patch("/progress", requireAuth, updateProgress);

// GET /api/users/completed — requires auth, returns completed modules
router.get("/completed", requireAuth, getCompletedModules);

module.exports = router;