const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { serialize } = require('../utils/serialize');
const scoresService = require('../services/scores.service');
const { getStudentAcademicSummary } = require('../services/grade.service');
const { requireStudent } = require('./courseSections.controller');

module.exports = {
  list: asyncHandler(async (req, res) => {
    const { items, pagination } = await scoresService.list(req.query);
    sendSuccess(res, serialize(items), 200, pagination);
  }),

  mine: asyncHandler(async (req, res) => {
    const summary = await getStudentAcademicSummary(requireStudent(req.user));
    if (req.query.semesterId) {
      summary.semesters = summary.semesters.filter((group) => group.semester.id === Number(req.query.semesterId));
    }
    sendSuccess(res, serialize(summary));
  }),

  lock: asyncHandler(async (req, res) => {
    sendSuccess(res, serialize(await scoresService.setLock(req.params.id, req.body.isLocked)));
  }),
};
