const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const buildCrudController = require('../controllers/crud.controller');
const service = require('../services/faculties.service');
const { idParam } = require('../validators/common.schema');
const { facultySchema } = require('../validators/catalog.schema');

const router = express.Router();
const controller = buildCrudController(service);

router.use(auth);

router.get('/', controller.list);
router.get('/:id', validate(idParam, 'params'), controller.get);
router.post('/', authorize('ADMIN'), validate(facultySchema), controller.create);
router.patch('/:id', authorize('ADMIN'), validate(idParam, 'params'), validate(facultySchema.partial()), controller.update);
router.delete('/:id', authorize('ADMIN'), validate(idParam, 'params'), controller.remove);

module.exports = router;
