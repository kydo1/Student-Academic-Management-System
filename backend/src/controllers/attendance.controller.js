const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendNoContent } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const attendanceService = require('../services/attendance.service');
const { requireStudent } = require('./courseSections.controller');

module.exports = {
  getSession: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await attendanceService.getSessionDetail(req.params.id, req.user)));
  }),

  saveRecords: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await attendanceService.saveRecords(req.params.id, req.user, req.body.items)));
  }),

  deleteSession: asyncHandler(async (req, res) => {
    await attendanceService.deleteSession(req.params.id, req.user);
    sendNoContent(res);
  }),

  mine: asyncHandler(async (req, res) => {
    const items = await attendanceService.getStudentAttendanceSummary(requireStudent(req.user), req.query.semesterId);
    sendSuccess(res, serialize(items));
  }),
};
