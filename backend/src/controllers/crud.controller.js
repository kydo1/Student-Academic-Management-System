const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendCreated, sendNoContent } = require('../utils/response');
const { serialize } = require('../utils/serialize');

const buildCrudController = (service) => ({
  list: asyncHandler(async (req, res) => {
    const { items, pagination } = await service.list(req.query, req.user);
    sendSuccess(res, serialize(items), 200, pagination);
  }),
  get: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await service.get(Number(req.params.id), req.user)));
  }),
  create: asyncHandler(async (req, res) => {
    sendCreated(res, serialize(await service.create(req.body, req.user)));
  }),
  update: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await service.update(Number(req.params.id), req.body, req.user)));
  }),
  remove: asyncHandler(async (req, res) => {
    const result = await service.remove(Number(req.params.id), req.user);
    if (result) return sendSuccess(res, serialize(result));
    sendNoContent(res);
  }),
});

module.exports = buildCrudController;
