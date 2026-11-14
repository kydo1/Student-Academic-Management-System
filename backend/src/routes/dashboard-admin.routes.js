const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const { getAdminDashboard } = require('../services/dashboard-admin.service');

const router = express.Router();

router.get(
  '/admin',
  auth,
  authorize('ADMIN'),
  asyncHandler(async (req, res) => sendSuccess(res, serialize(await getAdminDashboard()))),
);

module.exports = router;
