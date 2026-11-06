const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const buildCrudController = require('../controllers/crud.controller');
const service = require('../services/semesters.service');
const { idParam } = require('../validators/common.schema');
const { semesterSchema, semesterUpdateSchema, semesterStatusSchema } = require('../validators/catalog.schema');

const router = express.Router();
const controller = buildCrudController(service);

router.use(auth);

router.get('/', controller.list);
router.get(
  '/current',
  asyncHandler(async (req, res) => sendSuccess(res, serialize(await service.getCurrent()))),
);
router.get('/:id', validate(idParam, 'params'), controller.get);
router.post('/', authorize('ADMIN'), validate(semesterSchema), controller.create);
router.patch('/:id', authorize('ADMIN'), validate(idParam, 'params'), validate(semesterUpdateSchema), controller.update);
router.patch(
  '/:id/status',
  authorize('ADMIN'),
  validate(idParam, 'params'),
  validate(semesterStatusSchema),
  asyncHandler(async (req, res) => sendSuccess(res, serialize(await service.changeStatus(Number(req.params.id), req.body.status)))),
);
router.delete('/:id', authorize('ADMIN'), validate(idParam, 'params'), controller.remove);

module.exports = router;
