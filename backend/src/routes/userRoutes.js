const express = require("express");
const requireAuth = require("../middleware/auth");
const { getCompleted } = require("../controllers/userController");

const router = express.Router();

// GET /api/users/completed: requires auth, feeds Scenarios / Profile / My Progress
router.get("/completed", requireAuth, getCompleted);

module.exports = router;