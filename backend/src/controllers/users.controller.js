const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendCreated } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const service = require('../services/users.service');

const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.list(req.query);
  sendSuccess(res, serialize(items), 200, pagination);
});

const create = asyncHandler(async (req, res) => {
  sendCreated(res, serialize(await service.createAdmin(req.body)));
});

const setStatus = asyncHandler(async (req, res) => {
  sendSuccess(res, serialize(await service.setStatus(req.user.id, Number(req.params.id), req.body.isActive)));
});

const resetPassword = asyncHandler(async (req, res) => {
  sendSuccess(res, await service.resetPassword(Number(req.params.id)));
});

module.exports = { list, create, setStatus, resetPassword };
