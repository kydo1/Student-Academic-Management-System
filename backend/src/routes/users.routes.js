const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const controller = require('../controllers/users.controller');
const { idParam } = require('../validators/common.schema');
const { createAdminSchema, statusSchema } = require('../validators/users.schema');

const router = express.Router();

router.use(auth, authorize('ADMIN'));

router.get('/', controller.list);
router.post('/', validate(createAdminSchema), controller.create);
router.patch('/:id/status', validate(idParam, 'params'), validate(statusSchema), controller.setStatus);
router.post('/:id/reset-password', validate(idParam, 'params'), controller.resetPassword);

module.exports = router;
