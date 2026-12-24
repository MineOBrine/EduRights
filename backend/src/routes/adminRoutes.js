const express = require('express');
const requireAuth = require('../middleware/auth');
const requireAdmin = require('../middleware/requireAdmin');
const admin = require('../controllers/adminController');

const router = express.Router();

// Every admin route needs a valid token AND role === 'admin' in the database.
router.use(requireAuth, requireAdmin);

router.get('/stats', admin.getStats);

router.get('/users', admin.listUsers);
router.post('/users', admin.createUser);
router.get('/users/:id', admin.getUser);
router.patch('/users/:id', admin.updateUser);
router.delete('/users/:id', admin.deleteUser);
router.delete('/users/:id/progress', admin.resetProgressForUser);

router.get('/requests', admin.listRequests);
router.post('/requests/:id/approve', admin.approveRequest);
router.post('/requests/:id/reject', admin.rejectRequest);

module.exports = router;