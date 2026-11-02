const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendCreated, sendNoContent } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const AppError = require('../utils/AppError');
const courseSectionsService = require('../services/courseSections.service');
const scoresService = require('../services/scores.service');
const attendanceService = require('../services/attendance.service');

const requireStudent = (user) => {
  if (!user.studentId) throw AppError.forbidden('Tài khoản chưa có hồ sơ sinh viên');
  return user.studentId;
};

const requireTeacher = (user) => {
  if (!user.teacherId) throw AppError.forbidden('Tài khoản chưa có hồ sơ giảng viên');
  return user.teacherId;
};

module.exports = {
  requireStudent,
  requireTeacher,

  list: asyncHandler(async (req, res) => {
    const { items, pagination } = await courseSectionsService.list(req.query);
    sendSuccess(res, serialize(items), 200, pagination);
  }),

  listOpen: asyncHandler(async (req, res) => {
    const result = await courseSectionsService.listOpenForStudent(requireStudent(req.user), req.query);
    sendSuccess(res, serialize(result));
  }),

  listMine: asyncHandler(async (req, res) => {
    const items = await courseSectionsService.listForTeacher(requireTeacher(req.user), req.query);
    sendSuccess(res, serialize(items));
  }),

  getById: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await courseSectionsService.getById(req.params.id, req.user)));
  }),

  listStudents: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await courseSectionsService.listStudents(req.params.id, req.user)));
  }),

  create: asyncHandler(async (req, res) => {
    sendCreated(res, serialize(await courseSectionsService.create(req.body)));
  }),

  update: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await courseSectionsService.update(req.params.id, req.body)));
  }),

  remove: asyncHandler(async (req, res) => {
    await courseSectionsService.remove(req.params.id);
    sendNoContent(res);
  }),

  getScores: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await scoresService.getSectionScores(req.params.id, req.user)));
  }),

  saveScores: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await scoresService.saveSectionScores(req.params.id, req.user, req.body.items)));
  }),

  lockScores: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await scoresService.setSectionLock(req.params.id, req.body.isLocked)));
  }),

  listSessions: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await attendanceService.listSessions(req.params.id, req.user)));
  }),

  createSession: asyncHandler(async (req, res) => {
    sendCreated(res, serialize(await attendanceService.createSession(req.params.id, req.user, req.body)));
  }),

  attendanceSummary: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await attendanceService.getSectionSummary(req.params.id, req.user)));
  }),
};
