const express = require('express');
const optionalRequire = require('../utils/optionalRequire');

const router = express.Router();

const mountOptional = (mountPath, fileName) => {
  const optionalRouter = optionalRequire(`${__dirname}/${fileName}`);
  if (optionalRouter) router.use(mountPath, optionalRouter);
};

router.get('/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));

router.use('/public', require('./public.routes'));
router.use('/auth', require('./auth.routes'));
router.use('/users', require('./users.routes'));
router.use('/faculties', require('./faculties.routes'));
router.use('/classes', require('./classes.routes'));
router.use('/subjects', require('./subjects.routes'));
router.use('/semesters', require('./semesters.routes'));
router.use('/students', require('./students.routes'));
mountOptional('/teachers/me', 'teacher-self.routes');
router.use('/teachers', require('./teachers.routes'));
router.use('/dashboard', require('./dashboard-admin.routes'));

const ACADEMIC_ROUTES = [
  ['/course-sections', 'course-sections.routes'],
  ['/enrollments', 'enrollments.routes'],
  ['/scores', 'scores.routes'],
  ['/attendance-sessions', 'attendance-sessions.routes'],
  ['/attendance', 'attendance.routes'],
  ['/dashboard', 'dashboard-user.routes'],
];

ACADEMIC_ROUTES.forEach(([mountPath, fileName]) => mountOptional(mountPath, fileName));

module.exports = router;
