const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const controller = require('../controllers/courseSections.controller');

const router = express.Router();

router.get('/course-sections', auth, authorize('TEACHER'), controller.listMine);

module.exports = router;
