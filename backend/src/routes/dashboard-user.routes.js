const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const controller = require('../controllers/userDashboard.controller');

const router = express.Router();

router.get('/teacher', auth, authorize('TEACHER'), controller.teacher);
router.get('/student', auth, authorize('STUDENT'), controller.student);

module.exports = router;
