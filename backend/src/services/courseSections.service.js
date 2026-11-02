const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { getPagination, buildPagination } = require('../utils/pagination');
const { getSectionWithAccess } = require('./sectionAccess.service');

const ACTIVE_ENROLLMENT_STATUSES = ['REGISTERED', 'COMPLETED'];

const sectionInclude = {
  subject: { select: { id: true, subjectCode: true, name: true, credits: true } },
  semester: { select: { id: true, name: true, academicYear: true, status: true, maxCredits: true } },
  teacher: { select: { id: true, teacherCode: true, fullName: true } },
};

const periodsOverlap = (a, b) => a.dayOfWeek === b.dayOfWeek && a.startPeriod <= b.endPeriod && b.startPeriod <= a.endPeriod;

const countEnrolled = async (sectionIds, client = prisma) => {
  if (sectionIds.length === 0) return new Map();
  const groups = await client.enrollment.groupBy({
    by: ['courseSectionId'],
    where: { courseSectionId: { in: sectionIds }, status: { in: ACTIVE_ENROLLMENT_STATUSES } },
    _count: { _all: true },
  });
  return new Map(groups.map((group) => [group.courseSectionId, group._count._all]));
};

const withEnrolledCount = async (sections) => {
  const counts = await countEnrolled(sections.map((section) => section.id));
  return sections.map((section) => ({ ...section, enrolledCount: counts.get(section.id) || 0 }));
};

const buildWhere = (query) => {
  const where = {};
  if (query.semesterId) where.semesterId = Number(query.semesterId);
  if (query.subjectId) where.subjectId = Number(query.subjectId);
  if (query.teacherId) where.teacherId = Number(query.teacherId);
  if (query.status) where.status = query.status;
  if (query.search) {
    where.OR = [
      { sectionCode: { contains: query.search } },
      { subject: { name: { contains: query.search } } },
      { subject: { subjectCode: { contains: query.search } } },
    ];
  }
  return where;
};

const list = async (query) => {
  const pagination = getPagination(query);
  const where = buildWhere(query);
  const [items, totalItems] = await Promise.all([
    prisma.courseSection.findMany({
      where,
      include: sectionInclude,
      orderBy: [{ semester: { startDate: 'desc' } }, { sectionCode: 'asc' }],
      skip: pagination.skip,
      take: pagination.take,
    }),
    prisma.courseSection.count({ where }),
  ]);
  return { items: await withEnrolledCount(items), pagination: buildPagination(pagination, totalItems) };
};

const listForTeacher = async (teacherId, query) => {
  const where = { teacherId };
  if (query.semesterId) where.semesterId = Number(query.semesterId);
  const items = await prisma.courseSection.findMany({
    where,
    include: sectionInclude,
    orderBy: [{ semester: { startDate: 'desc' } }, { dayOfWeek: 'asc' }, { startPeriod: 'asc' }],
  });
  return withEnrolledCount(items);
};

const listOpenForStudent = async (studentId, query = {}) => {
  const semester = await prisma.semester.findFirst({ where: { status: 'ACTIVE' } });
  if (!semester) return { semester: null, items: [], registeredCredits: 0 };

  const where = { semesterId: semester.id, status: 'OPEN' };
  if (query.search) {
    where.OR = [
      { sectionCode: { contains: query.search } },
      { subject: { name: { contains: query.search } } },
      { subject: { subjectCode: { contains: query.search } } },
    ];
  }

  const [sections, myEnrollments, passedEnrollments] = await Promise.all([
    prisma.courseSection.findMany({ where, include: sectionInclude, orderBy: [{ subject: { subjectCode: 'asc' } }, { sectionCode: 'asc' }] }),
    prisma.enrollment.findMany({
      where: { studentId, status: 'REGISTERED', courseSection: { semesterId: semester.id } },
      include: { courseSection: { include: { subject: true } } },
    }),
    prisma.enrollment.findMany({
      where: { studentId, score: { isPassed: true } },
      select: { courseSection: { select: { subjectId: true } } },
    }),
  ]);
  const enrolledBySection = new Map(myEnrollments.map((enrollment) => [enrollment.courseSectionId, enrollment]));
  const registeredSubjectIds = new Set(myEnrollments.map((enrollment) => enrollment.courseSection.subjectId));
  const passedSubjectIds = new Set(passedEnrollments.map((enrollment) => enrollment.courseSection.subjectId));
  const items = (await withEnrolledCount(sections)).map((section) => {
    const mine = enrolledBySection.get(section.id);
    return {
      ...section,
      isRegistered: Boolean(mine),
      myEnrollmentId: mine?.id ?? null,
      isSubjectRegistered: registeredSubjectIds.has(section.subjectId),
      isSubjectPassed: passedSubjectIds.has(section.subjectId),
      hasConflict:
        !mine && myEnrollments.some((enrollment) => periodsOverlap(enrollment.courseSection, section)),
    };
  });
  const registeredCredits = myEnrollments.reduce((sum, enrollment) => sum + enrollment.courseSection.subject.credits, 0);
  return { semester, items, registeredCredits };
};

const getById = async (id, user) => {
  if (user.role === 'STUDENT') {
    const section = await prisma.courseSection.findUnique({ where: { id: Number(id) }, include: sectionInclude });
    if (!section) throw AppError.notFound('Không tìm thấy lớp học phần');
    const [withCount] = await withEnrolledCount([section]);
    return withCount;
  }
  const section = await getSectionWithAccess(id, user);
  const [withCount] = await withEnrolledCount([section]);
  return withCount;
};

const listStudents = async (id, user) => {
  const section = await getSectionWithAccess(id, user);
  const enrollments = await prisma.enrollment.findMany({
    where: { courseSectionId: section.id, status: { in: ACTIVE_ENROLLMENT_STATUSES } },
    include: {
      student: {
        select: {
          id: true,
          studentCode: true,
          fullName: true,
          gender: true,
          dob: true,
          status: true,
          user: { select: { email: true } },
          academicClass: { select: { id: true, classCode: true, name: true } },
        },
      },
    },
    orderBy: { student: { studentCode: 'asc' } },
  });
  return {
    courseSection: { ...section, enrolledCount: enrollments.length },
    students: enrollments.map((enrollment) => ({
      enrollmentId: enrollment.id,
      enrollmentStatus: enrollment.status,
      registeredAt: enrollment.registeredAt,
      ...enrollment.student,
      email: enrollment.student.user?.email,
      user: undefined,
    })),
  };
};

const assertTeacherFree = async (client, data, excludeId) => {
  const others = await client.courseSection.findMany({
    where: {
      teacherId: data.teacherId,
      semesterId: data.semesterId,
      dayOfWeek: data.dayOfWeek,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
  const conflict = others.find((other) => periodsOverlap(other, data));
  if (conflict) {
    throw AppError.badRequest(`Giảng viên đã có lịch dạy lớp ${conflict.sectionCode} trùng thời gian này`);
  }
};

const assertReferences = async (data) => {
  const [subject, semester, teacher] = await Promise.all([
    prisma.subject.findUnique({ where: { id: data.subjectId } }),
    prisma.semester.findUnique({ where: { id: data.semesterId } }),
    prisma.teacher.findUnique({ where: { id: data.teacherId }, include: { user: true } }),
  ]);
  if (!subject) throw AppError.notFound('Không tìm thấy môn học');
  if (!semester) throw AppError.notFound('Không tìm thấy học kỳ');
  if (!teacher) throw AppError.notFound('Không tìm thấy giảng viên');
  if (semester.status === 'CLOSED') throw AppError.badRequest('Không thể mở lớp học phần trong học kỳ đã kết thúc');
  if (!teacher.user.isActive) throw AppError.badRequest('Tài khoản giảng viên đang bị khóa');
  return { subject, semester, teacher };
};

const create = async (data) => {
  await assertReferences(data);
  await assertTeacherFree(prisma, data);
  const section = await prisma.courseSection.create({ data, include: sectionInclude });
  return { ...section, enrolledCount: 0 };
};

const update = async (id, data) => {
  const current = await prisma.courseSection.findUnique({ where: { id: Number(id) }, include: { semester: true } });
  if (!current) throw AppError.notFound('Không tìm thấy lớp học phần');
  if (current.semester.status === 'CLOSED') throw AppError.badRequest('Học kỳ đã kết thúc, không thể sửa lớp học phần');

  const merged = { ...current, ...data };
  if (merged.startPeriod > merged.endPeriod) throw AppError.badRequest('Tiết bắt đầu phải nhỏ hơn hoặc bằng tiết kết thúc');

  const enrolledCount = (await countEnrolled([current.id])).get(current.id) || 0;
  if (data.semesterId && data.semesterId !== current.semesterId && enrolledCount > 0) {
    throw AppError.badRequest('Lớp học phần đã có sinh viên đăng ký, không thể đổi học kỳ');
  }
  if (data.subjectId && data.subjectId !== current.subjectId && enrolledCount > 0) {
    throw AppError.badRequest('Lớp học phần đã có sinh viên đăng ký, không thể đổi môn học');
  }
  if (data.maxStudents !== undefined && data.maxStudents < enrolledCount) {
    throw AppError.badRequest(`Sĩ số tối đa không được nhỏ hơn số sinh viên đã đăng ký (${enrolledCount})`);
  }

  await assertReferences({ subjectId: merged.subjectId, semesterId: merged.semesterId, teacherId: merged.teacherId });
  await assertTeacherFree(prisma, merged, current.id);

  const section = await prisma.courseSection.update({ where: { id: current.id }, data, include: sectionInclude });
  return { ...section, enrolledCount };
};

const remove = async (id) => {
  const section = await prisma.courseSection.findUnique({
    where: { id: Number(id) },
    include: { _count: { select: { enrollments: true, attendanceSessions: true } } },
  });
  if (!section) throw AppError.notFound('Không tìm thấy lớp học phần');
  if (section._count.enrollments > 0 || section._count.attendanceSessions > 0) {
    throw AppError.conflict('Không thể xóa lớp học phần đã có sinh viên đăng ký hoặc dữ liệu điểm danh');
  }
  await prisma.courseSection.delete({ where: { id: section.id } });
};

module.exports = {
  sectionInclude,
  periodsOverlap,
  countEnrolled,
  list,
  listForTeacher,
  listOpenForStudent,
  getById,
  listStudents,
  create,
  update,
  remove,
};
