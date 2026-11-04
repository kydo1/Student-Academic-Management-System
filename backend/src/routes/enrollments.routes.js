const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.schema');
const { registerSchema, adminEnrollSchema } = require('../validators/academic.schema');
const controller = require('../controllers/enrollments.controller');

const router = express.Router();

router.use(auth);

router.get('/', authorize('ADMIN'), controller.list);
router.post('/', authorize('ADMIN'), validate(adminEnrollSchema), controller.adminRegister);
router.get('/me', authorize('STUDENT'), controller.listMine);
router.get('/me/timetable', authorize('STUDENT'), controller.timetable);
router.post('/register', authorize('STUDENT'), validate(registerSchema), controller.register);
router.post('/:id/drop', authorize('ADMIN', 'STUDENT'), validate(idParam, 'params'), controller.drop);

module.exports = router;
