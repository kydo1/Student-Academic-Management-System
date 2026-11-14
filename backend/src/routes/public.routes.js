const express = require('express');
const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const router = express.Router();

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const semester =
      (await prisma.semester.findFirst({ where: { status: 'ACTIVE' } })) ||
      (await prisma.semester.findFirst({ where: { status: 'UPCOMING' }, orderBy: { startDate: 'asc' } }));
    const openSections = semester ? await prisma.courseSection.count({ where: { semesterId: semester.id, status: 'OPEN' } }) : 0;
    sendSuccess(res, {
      semester: semester
        ? {
            name: semester.name,
            academicYear: semester.academicYear,
            startDate: semester.startDate,
            endDate: semester.endDate,
            status: semester.status,
            maxCredits: semester.maxCredits,
          }
        : null,
      openSections,
    });
  }),
);

module.exports = router;
