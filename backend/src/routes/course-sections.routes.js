const express = require('express');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.schema');
const schemas = require('../validators/academic.schema');
const controller = require('../controllers/courseSections.controller');

const router = express.Router();

router.use(auth);

router.get('/', controller.list);
router.get('/open', authorize('STUDENT'), controller.listOpen);
router.post('/', authorize('ADMIN'), validate(schemas.createSectionSchema), controller.create);

router.get('/:id', validate(idParam, 'params'), controller.getById);
router.patch('/:id', authorize('ADMIN'), validate(idParam, 'params'), validate(schemas.updateSectionSchema), controller.update);
router.delete('/:id', authorize('ADMIN'), validate(idParam, 'params'), controller.remove);

router.get('/:id/students', authorize('ADMIN', 'TEACHER'), validate(idParam, 'params'), controller.listStudents);

router.get('/:id/scores', authorize('ADMIN', 'TEACHER'), validate(idParam, 'params'), controller.getScores);
router.put('/:id/scores', authorize('TEACHER'), validate(idParam, 'params'), validate(schemas.saveScoresSchema), controller.saveScores);
router.patch('/:id/scores/lock', authorize('ADMIN'), validate(idParam, 'params'), validate(schemas.lockSchema), controller.lockScores);

router.get('/:id/attendance-sessions', authorize('ADMIN', 'TEACHER'), validate(idParam, 'params'), controller.listSessions);
router.post(
  '/:id/attendance-sessions',
  authorize('TEACHER'),
  validate(idParam, 'params'),
  validate(schemas.createSessionSchema),
  controller.createSession,
);
router.get('/:id/attendance-summary', authorize('ADMIN', 'TEACHER'), validate(idParam, 'params'), controller.attendanceSummary);

module.exports = router;
