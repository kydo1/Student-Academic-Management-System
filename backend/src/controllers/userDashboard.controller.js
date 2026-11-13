const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const userDashboardService = require('../services/userDashboard.service');
const { requireStudent, requireTeacher } = require('./courseSections.controller');

module.exports = {
  teacher: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await userDashboardService.teacherDashboard(requireTeacher(req.user))));
  }),

  student: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await userDashboardService.studentDashboard(requireStudent(req.user))));
  }),
};
