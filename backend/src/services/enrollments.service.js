const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { getPagination, buildPagination } = require('../utils/pagination');
const { sectionInclude, periodsOverlap } = require('./courseSections.service');

const enrollmentInclude = {
  student: {
    select: {
      id: true,
      studentCode: true,
      fullName: true,
      academicClass: { select: { id: true, classCode: true } },
    },
  },
  courseSection: { include: sectionInclude },
  score: { select: { id: true, totalScore: true, letterGrade: true, isLocked: true } },
};

const list = async (query) => {
  const pagination = getPagination(query);
  const where = {};
  if (query.studentId) where.studentId = Number(query.studentId);
  if (query.courseSectionId) where.courseSectionId = Number(query.courseSectionId);
  if (query.status) where.status = query.status;
  if (query.semesterId) where.courseSection = { semesterId: Number(query.semesterId) };
  if (query.search) {
    where.OR = [
      { student: { studentCode: { contains: query.search } } },
      { student: { fullName: { contains: query.search } } },
      { courseSection: { sectionCode: { contains: query.search } } },
    ];
  }
  const [items, totalItems] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      include: enrollmentInclude,
      orderBy: { registeredAt: 'desc' },
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.enrollment.count({ where }),
  ]);
  return { items, pagination: buildPagination(pagination, totalItems) };
};

const getActiveSemesterEnrollments = (tx, studentId, semesterId) =>
  tx.enrollment.findMany({
    where: { studentId, status: 'REGISTERED', courseSection: { semesterId } },
    include: { courseSection: { include: { subject: true } } },
  });

const register = async ({ studentId, courseSectionId, skipCapacity = false }) =>
  prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM course_sections WHERE id = ${courseSectionId} FOR UPDATE`;

    const student = await tx.student.findUnique({ where: { id: studentId } });
    if (!student) throw AppError.notFound('Không tìm thấy sinh viên');
    if (student.status !== 'ACTIVE') throw AppError.badRequest('Sinh viên không ở trạng thái được phép đăng ký');

    const section = await tx.courseSection.findUnique({
      where: { id: courseSectionId },
      include: { subject: true, semester: true },
    });
    if (!section) throw AppError.notFound('Không tìm thấy lớp học phần');
    if (section.semester.status !== 'ACTIVE') throw AppError.badRequest('Hiện tại không phải đợt đăng ký môn học');
    if (section.status !== 'OPEN') throw AppError.badRequest('Lớp học phần đã đóng đăng ký');

    const current = await getActiveSemesterEnrollments(tx, studentId, section.semesterId);

    if (current.some((enrollment) => enrollment.courseSection.subjectId === section.subjectId)) {
      throw AppError.conflict('Bạn đã đăng ký môn học này rồi');
    }

    const passedBefore = await tx.enrollment.findFirst({
      where: {
        studentId,
        courseSection: { subjectId: section.subjectId, semesterId: { not: section.semesterId } },
        score: { isPassed: true },
      },
    });
    if (passedBefore) throw AppError.badRequest('Bạn đã hoàn thành môn học này');

    const currentCredits = current.reduce((sum, enrollment) => sum + enrollment.courseSection.subject.credits, 0);
    if (currentCredits + section.subject.credits > section.semester.maxCredits) {
      throw AppError.badRequest(
        `Vượt quá tổng số tín chỉ tối đa cho phép trong học kỳ (${currentCredits + section.subject.credits}/${section.semester.maxCredits})`,
      );
    }

    const conflict = current.find((enrollment) => periodsOverlap(enrollment.courseSection, section));
    if (conflict) throw AppError.badRequest(`Trùng lịch với lớp ${conflict.courseSection.sectionCode}`);

    if (!skipCapacity) {
      const enrolledCount = await tx.enrollment.count({
        where: { courseSectionId: section.id, status: { in: ['REGISTERED', 'COMPLETED'] } },
      });
      if (enrolledCount >= section.maxStudents) throw AppError.badRequest('Lớp học phần đã đủ sĩ số');
    }

    const existing = await tx.enrollment.findUnique({
      where: { studentId_courseSectionId: { studentId, courseSectionId: section.id } },
    });
    if (existing) {
      return tx.enrollment.update({
        where: { id: existing.id },
        data: { status: 'REGISTERED', registeredAt: new Date(), droppedAt: null },
        include: enrollmentInclude,
      });
    }
    return tx.enrollment.create({ data: { studentId, courseSectionId: section.id }, include: enrollmentInclude });
  }, { isolationLevel: 'ReadCommitted', timeout: 15000 });

const drop = async (enrollmentId, user) => {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: Number(enrollmentId) },
    include: { courseSection: { include: { semester: true } }, score: true },
  });
  if (!enrollment) throw AppError.notFound('Không tìm thấy đăng ký môn học');
  if (user.role === 'STUDENT' && enrollment.studentId !== user.studentId) {
    throw AppError.forbidden('Bạn chỉ được hủy đăng ký của chính mình');
  }
  if (enrollment.status !== 'REGISTERED') throw AppError.badRequest('Đăng ký này không ở trạng thái có thể hủy');
  if (enrollment.courseSection.semester.status !== 'ACTIVE') {
    throw AppError.badRequest('Đã hết thời gian hủy môn học của học kỳ');
  }
  const score = enrollment.score;
  if (score && [score.attendanceScore, score.midtermScore, score.finalScore].some((value) => value !== null)) {
    throw AppError.badRequest('Môn học đã có điểm, không thể hủy đăng ký');
  }
  return prisma.enrollment.update({
    where: { id: enrollment.id },
    data: { status: 'DROPPED', droppedAt: new Date() },
    include: enrollmentInclude,
  });
};

const resolveSemester = async (semesterId) => {
  if (semesterId) return prisma.semester.findUnique({ where: { id: Number(semesterId) } });
  return (
    (await prisma.semester.findFirst({ where: { status: 'ACTIVE' } })) ||
    prisma.semester.findFirst({ orderBy: { startDate: 'desc' } })
  );
};

const listMine = async (studentId, query) => {
  const semester = await resolveSemester(query.semesterId);
  if (!semester) return { semester: null, items: [], totalCredits: 0, maxCredits: 0 };
  const items = await prisma.enrollment.findMany({
    where: { studentId, courseSection: { semesterId: semester.id }, ...(query.includeDropped ? {} : { status: { not: 'DROPPED' } }) },
    include: enrollmentInclude,
    orderBy: [{ courseSection: { dayOfWeek: 'asc' } }, { courseSection: { startPeriod: 'asc' } }],
  });
  const totalCredits = items
    .filter((item) => item.status !== 'DROPPED')
    .reduce((sum, item) => sum + item.courseSection.subject.credits, 0);
  return { semester, items, totalCredits, maxCredits: semester.maxCredits };
};

const timetable = async (studentId, query) => {
  const { semester, items } = await listMine(studentId, query);
  return {
    semester,
    entries: items.map((item) => ({
      enrollmentId: item.id,
      courseSectionId: item.courseSectionId,
      sectionCode: item.courseSection.sectionCode,
      subject: item.courseSection.subject,
      teacher: item.courseSection.teacher,
      dayOfWeek: item.courseSection.dayOfWeek,
      startPeriod: item.courseSection.startPeriod,
      endPeriod: item.courseSection.endPeriod,
      room: item.courseSection.room,
    })),
  };
};

module.exports = { list, register, drop, listMine, timetable };
