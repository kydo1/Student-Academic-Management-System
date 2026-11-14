const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const buildCrudController = require('../controllers/crud.controller');
const service = require('../services/students.service');
const { idParam } = require('../validators/common.schema');
const { studentSchema } = require('../validators/people.schema');

const router = express.Router();
const controller = buildCrudController(service);

router.use(auth);

router.get('/', authorize('ADMIN'), controller.list);
router.post('/', authorize('ADMIN'), validate(studentSchema), controller.create);
router.get('/:id', authorize('ADMIN', 'TEACHER'), validate(idParam, 'params'), controller.get);
router.get(
  '/:id/academic-profile',
  authorize('ADMIN', 'TEACHER'),
  validate(idParam, 'params'),
  asyncHandler(async (req, res) => sendSuccess(res, serialize(await service.getAcademicProfile(Number(req.params.id))))),
);
router.patch('/:id', authorize('ADMIN'), validate(idParam, 'params'), validate(studentSchema.partial()), controller.update);
router.delete('/:id', authorize('ADMIN'), validate(idParam, 'params'), controller.remove);

module.exports = router;
