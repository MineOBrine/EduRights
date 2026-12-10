const express = require("express");
const requireAuth = require("../middleware/auth");
const { getMe, getCompleted } = require("../controllers/userController");

const router = express.Router();

// GET /api/users/me: current user's profile and dashboard data
router.get("/me", requireAuth, getMe);

// GET /api/users/completed: requires auth, feeds Scenarios / Profile / My Progress
router.get("/completed", requireAuth, getCompleted);

module.exports = router;