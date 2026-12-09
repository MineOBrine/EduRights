const express = require("express");
const requireAuth = require("../middleware/auth");
const { getQuiz, answerQuestion, submitQuiz } = require("../controllers/quizController");

const router = express.Router();

// GET  /api/quizzes/:moduleId/:storySlug           questions (no answers)
router.get("/:moduleId/:storySlug", getQuiz);

// POST /api/quizzes/:moduleId/:storySlug/answer    feedback for one question
router.post("/:moduleId/:storySlug/answer", requireAuth, answerQuestion);

// POST /api/quizzes/:moduleId/:storySlug/submit    score + points (first completion only)
router.post("/:moduleId/:storySlug/submit", requireAuth, submitQuiz);

module.exports = router;