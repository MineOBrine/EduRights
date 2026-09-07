const express = require("express");
const requireAuth = require("../middleware/auth");
const { getQuizByModule, submitQuiz } = require("../controllers/quizController");

const router = express.Router();

// GET /api/quizzes/:moduleId — public, same as module browsing
router.get("/:moduleId", getQuizByModule);

// POST /api/quizzes/:moduleId/submit — requires auth, updates the user
router.post("/:moduleId/submit", requireAuth, submitQuiz);

module.exports = router;
