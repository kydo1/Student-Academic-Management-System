const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.schema');
const { saveRecordsSchema } = require('../validators/academic.schema');
const controller = require('../controllers/attendance.controller');

const router = express.Router();

router.use(auth);

router.get('/:id', authorize('ADMIN', 'TEACHER'), validate(idParam, 'params'), controller.getSession);
router.put('/:id/records', authorize('TEACHER'), validate(idParam, 'params'), validate(saveRecordsSchema), controller.saveRecords);
router.delete('/:id', authorize('TEACHER'), validate(idParam, 'params'), controller.deleteSession);

module.exports = router;
