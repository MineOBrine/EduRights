const express = require('express');
const requireAuth = require('../middleware/auth');
const { getMe, updateMe, resetProgress } = require('../controllers/userController');

const router = express.Router();

router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, updateMe);
router.delete('/me/progress', requireAuth, resetProgress);

// Prathamesh: router.get('/completed', requireAuth, getCompleted);

module.exports = router;