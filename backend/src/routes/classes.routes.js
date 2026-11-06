const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const buildCrudController = require('../controllers/crud.controller');
const service = require('../services/classes.service');
const { idParam } = require('../validators/common.schema');
const { classSchema, advisorSchema } = require('../validators/catalog.schema');

const router = express.Router();
const controller = buildCrudController(service);

router.use(auth);

router.get('/', controller.list);
router.get('/:id', validate(idParam, 'params'), controller.get);
router.get(
  '/:id/students',
  authorize('ADMIN', 'TEACHER'),
  validate(idParam, 'params'),
  asyncHandler(async (req, res) => sendSuccess(res, serialize(await service.listStudents(Number(req.params.id))))),
);
router.post('/', authorize('ADMIN'), validate(classSchema), controller.create);
router.patch('/:id', authorize('ADMIN'), validate(idParam, 'params'), validate(classSchema.partial()), controller.update);
router.patch(
  '/:id/advisor',
  authorize('ADMIN'),
  validate(idParam, 'params'),
  validate(advisorSchema),
  asyncHandler(async (req, res) => sendSuccess(res, serialize(await service.setAdvisor(Number(req.params.id), req.body.advisorId)))),
);
router.delete('/:id', authorize('ADMIN'), validate(idParam, 'params'), controller.remove);

module.exports = router;
