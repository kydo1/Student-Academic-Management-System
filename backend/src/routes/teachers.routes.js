const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const buildCrudController = require('../controllers/crud.controller');
const service = require('../services/teachers.service');
const { idParam } = require('../validators/common.schema');
const { teacherSchema } = require('../validators/people.schema');

const router = express.Router();
const controller = buildCrudController(service);

router.use(auth);

router.get('/', authorize('ADMIN'), controller.list);
router.post('/', authorize('ADMIN'), validate(teacherSchema), controller.create);
router.get('/:id', authorize('ADMIN', 'TEACHER'), validate(idParam, 'params'), controller.get);
router.patch('/:id', authorize('ADMIN'), validate(idParam, 'params'), validate(teacherSchema.partial()), controller.update);
router.delete('/:id', authorize('ADMIN'), validate(idParam, 'params'), controller.remove);

module.exports = router;
