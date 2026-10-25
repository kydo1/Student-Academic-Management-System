const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const authService = require('../services/auth.service');

const login = asyncHandler(async (req, res) => {
  sendSuccess(res, serialize(await authService.login(req.body)));
});

const me = asyncHandler(async (req, res) => {
  sendSuccess(res, serialize(await authService.getMe(req.user.id)));
});

const changePassword = asyncHandler(async (req, res) => {
  sendSuccess(res, serialize(await authService.changePassword(req.user.id, req.body)));
});

const updateProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, serialize(await authService.updateProfile(req.user, req.body)));
});

module.exports = { login, me, changePassword, updateProfile };
