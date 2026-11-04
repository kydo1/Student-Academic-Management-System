const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendCreated } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const enrollmentsService = require('../services/enrollments.service');
const { requireStudent } = require('./courseSections.controller');

module.exports = {
  list: asyncHandler(async (req, res) => {
    const { items, pagination } = await enrollmentsService.list(req.query);
    sendSuccess(res, serialize(items), 200, pagination);
  }),

  adminRegister: asyncHandler(async (req, res) => {
    const enrollment = await enrollmentsService.register({
      studentId: req.body.studentId,
      courseSectionId: req.body.courseSectionId,
      skipCapacity: true,
    });
    sendCreated(res, serialize(enrollment));
  }),

  register: asyncHandler(async (req, res) => {
    const enrollment = await enrollmentsService.register({
      studentId: requireStudent(req.user),
      courseSectionId: req.body.courseSectionId,
    });
    sendCreated(res, serialize(enrollment));
  }),

  drop: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await enrollmentsService.drop(req.params.id, req.user)));
  }),

  listMine: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await enrollmentsService.listMine(requireStudent(req.user), req.query)));
  }),

  timetable: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await enrollmentsService.timetable(requireStudent(req.user), req.query)));
  }),
};
