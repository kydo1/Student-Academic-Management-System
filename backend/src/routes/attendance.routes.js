const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const controller = require('../controllers/attendance.controller');

const router = express.Router();

router.get('/me', auth, authorize('STUDENT'), controller.mine);

module.exports = router;
