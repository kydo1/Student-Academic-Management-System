const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.schema');
const { lockSchema } = require('../validators/academic.schema');
const controller = require('../controllers/scores.controller');

const router = express.Router();

router.use(auth);

router.get('/', authorize('ADMIN'), controller.list);
router.get('/me', authorize('STUDENT'), controller.mine);
router.patch('/:id/lock', authorize('ADMIN'), validate(idParam, 'params'), validate(lockSchema), controller.lock);

module.exports = router;
