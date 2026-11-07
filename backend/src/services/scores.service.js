const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { getPagination, buildPagination } = require('../utils/pagination');
const { getSectionWithAccess } = require('./sectionAccess.service');
const { calculateScore } = require('./grade.calculator');

const scoreFields = (score) => ({
  scoreId: score?.id ?? null,
  attendanceScore: score?.attendanceScore ?? null,
  midtermScore: score?.midtermScore ?? null,
  finalScore: score?.finalScore ?? null,
  totalScore: score?.totalScore ?? null,
  letterGrade: score?.letterGrade ?? null,
  gradePoint: score?.gradePoint ?? null,
  isPassed: score?.isPassed ?? false,
  isLocked: score?.isLocked ?? false,
  updatedAt: score?.updatedAt ?? null,
});

const getSectionScores = async (sectionId, user) => {
  const section = await getSectionWithAccess(sectionId, user);
  const enrollments = await prisma.enrollment.findMany({
    where: { courseSectionId: section.id, status: { in: ['REGISTERED', 'COMPLETED'] } },
    include: {
      score: true,
      student: { select: { id: true, studentCode: true, fullName: true, academicClass: { select: { classCode: true } } } },
    },
    orderBy: { student: { studentCode: 'asc' } },
  });
  const rows = enrollments.map((enrollment) => ({
    enrollmentId: enrollment.id,
    enrollmentStatus: enrollment.status,
    student: enrollment.student,
    ...scoreFields(enrollment.score),
  }));
  const isLocked = section.semester.status === 'CLOSED' || rows.some((row) => row.isLocked);
  return {
    courseSection: section,
    isEditable: user.role === 'TEACHER' && section.semester.status !== 'CLOSED',
    isLocked,
    rows,
    stats: {
      total: rows.length,
      graded: rows.filter((row) => row.totalScore !== null).length,
      passed: rows.filter((row) => row.totalScore !== null && row.isPassed).length,
    },
  };
};

const saveSectionScores = async (sectionId, user, items) => {
  const section = await getSectionWithAccess(sectionId, user, { requireOwner: true });
  if (section.semester.status === 'CLOSED') throw AppError.badRequest('Bảng điểm đã khóa, không thể chỉnh sửa');
  const enrollments = await prisma.enrollment.findMany({
    where: { courseSectionId: section.id, status: { in: ['REGISTERED', 'COMPLETED'] } },
    include: { score: true },
  });
  const enrollmentMap = new Map(enrollments.map((enrollment) => [enrollment.id, enrollment]));

  for (const item of items) {
    const enrollment = enrollmentMap.get(item.enrollmentId);
    if (!enrollment) throw AppError.badRequest(`Đăng ký (ID ${item.enrollmentId}) không thuộc lớp học phần này`);
    if (enrollment.score?.isLocked) throw AppError.badRequest('Bảng điểm đã khóa, không thể chỉnh sửa');
  }

  await prisma.$transaction(
    items.map((item) => {
      const values = {
        attendanceScore: item.attendanceScore ?? null,
        midtermScore: item.midtermScore ?? null,
        finalScore: item.finalScore ?? null,
      };
      const computed = calculateScore(values);
      const data = { ...values, ...computed, updatedById: user.id };
      return prisma.score.upsert({
        where: { enrollmentId: item.enrollmentId },
        create: { enrollmentId: item.enrollmentId, ...data },
        update: data,
      });
    }),
  );
  return getSectionScores(section.id, user);
};

const list = async (query) => {
  const pagination = getPagination(query);
  const where = { status: { in: ['REGISTERED', 'COMPLETED'] } };
  const sectionWhere = {};
  if (query.semesterId) sectionWhere.semesterId = Number(query.semesterId);
  if (query.courseSectionId) where.courseSectionId = Number(query.courseSectionId);
  if (Object.keys(sectionWhere).length) where.courseSection = sectionWhere;
  if (query.studentId) where.studentId = Number(query.studentId);
  if (query.search) {
    where.OR = [
      { student: { studentCode: { contains: query.search } } },
      { student: { fullName: { contains: query.search } } },
    ];
  }
  if (query.result === 'PASSED') where.score = { isPassed: true, totalScore: { not: null } };
  if (query.result === 'FAILED') where.score = { isPassed: false, totalScore: { not: null } };
  if (query.result === 'PENDING') where.AND = [{ OR: [{ score: null }, { score: { totalScore: null } }] }];

  const [enrollments, totalItems] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      include: {
        score: true,
        student: { select: { id: true, studentCode: true, fullName: true } },
        courseSection: {
          select: {
            id: true,
            sectionCode: true,
            subject: { select: { subjectCode: true, name: true, credits: true } },
            semester: { select: { id: true, name: true, academicYear: true, status: true } },
            teacher: { select: { fullName: true } },
          },
        },
      },
      orderBy: [{ courseSection: { sectionCode: 'asc' } }, { student: { studentCode: 'asc' } }],
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.enrollment.count({ where }),
  ]);
  const items = enrollments.map((enrollment) => ({
    enrollmentId: enrollment.id,
    enrollmentStatus: enrollment.status,
    student: enrollment.student,
    courseSection: enrollment.courseSection,
    ...scoreFields(enrollment.score),
  }));
  return { items, pagination: buildPagination(pagination, totalItems) };
};

const setLock = async (scoreId, isLocked) => {
  const score = await prisma.score.findUnique({ where: { id: Number(scoreId) } });
  if (!score) throw AppError.notFound('Không tìm thấy bản ghi điểm');
  return prisma.score.update({ where: { id: score.id }, data: { isLocked } });
};

const setSectionLock = async (sectionId, isLocked) => {
  const section = await prisma.courseSection.findUnique({ where: { id: Number(sectionId) } });
  if (!section) throw AppError.notFound('Không tìm thấy lớp học phần');
  const result = await prisma.score.updateMany({ where: { enrollment: { courseSectionId: section.id } }, data: { isLocked } });
  return { updated: result.count, isLocked };
};

module.exports = { getSectionScores, saveSectionScores, list, setLock, setSectionLock };
