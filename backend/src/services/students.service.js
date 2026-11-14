const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { getPagination, buildPagination } = require('../utils/pagination');
const { toDateOnly } = require('../utils/date');
const { hashPassword } = require('./account.service');
const optionalRequire = require('../utils/optionalRequire');

const include = {
  faculty: { select: { id: true, facultyCode: true, name: true } },
  academicClass: { select: { id: true, classCode: true, name: true, academicYear: true } },
  user: { select: { id: true, email: true, isActive: true, lastLoginAt: true } },
};

const buildWhere = (query) => {
  const where = {};
  if (query.classId) where.classId = Number(query.classId);
  if (query.facultyId) where.facultyId = Number(query.facultyId);
  if (query.status) where.status = query.status;
  if (query.search) {
    const search = query.search.trim();
    where.OR = [
      { studentCode: { contains: search } },
      { fullName: { contains: search } },
      { user: { email: { contains: search } } },
    ];
  }
  return where;
};

const list = async (query) => {
  const paging = getPagination(query);
  const where = buildWhere(query);
  const [items, total] = await prisma.$transaction([
    prisma.student.findMany({ where, include, orderBy: { studentCode: 'asc' }, skip: paging.skip, take: paging.take }),
    prisma.student.count({ where }),
  ]);
  return { items, pagination: buildPagination(paging, total) };
};

const get = async (id) => {
  const student = await prisma.student.findUnique({ where: { id }, include });
  if (!student) throw AppError.notFound('Không tìm thấy sinh viên');
  return student;
};

const validateClassFaculty = async (facultyId, classId) => {
  const academicClass = await prisma.academicClass.findUnique({ where: { id: classId } });
  if (!academicClass) throw AppError.badRequest('Lớp không tồn tại');
  if (academicClass.facultyId !== facultyId) throw AppError.badRequest('Lớp được chọn không thuộc khoa của sinh viên');
};

const ensureUnique = async ({ studentCode, email }, excludeStudent) => {
  if (studentCode) {
    const existing = await prisma.student.findUnique({ where: { studentCode } });
    if (existing && existing.id !== excludeStudent?.id) throw AppError.conflict('Mã sinh viên đã tồn tại');
  }
  if (email) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.id !== excludeStudent?.userId) throw AppError.conflict('Email đã được sử dụng');
  }
};

const toProfileData = (data) => {
  const payload = {};
  for (const key of ['studentCode', 'fullName', 'phone', 'gender', 'address', 'facultyId', 'classId', 'status']) {
    if (data[key] !== undefined) payload[key] = data[key];
  }
  if (data.dob !== undefined) payload.dob = data.dob ? toDateOnly(data.dob) : null;
  return payload;
};

const create = async (data) => {
  await ensureUnique(data);
  await validateClassFaculty(data.facultyId, data.classId);
  const passwordHash = await hashPassword(data.studentCode);
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email: data.email, passwordHash, role: 'STUDENT', mustChangePassword: true },
    });
    return tx.student.create({ data: { ...toProfileData(data), userId: user.id }, include });
  });
};

const update = async (id, data) => {
  const current = await get(id);
  await ensureUnique(data, current);
  const facultyId = data.facultyId ?? current.facultyId;
  const classId = data.classId ?? current.classId;
  if (data.facultyId || data.classId) await validateClassFaculty(facultyId, classId);
  return prisma.$transaction(async (tx) => {
    if (data.email && data.email !== current.user.email) {
      await tx.user.update({ where: { id: current.userId }, data: { email: data.email } });
    }
    return tx.student.update({ where: { id }, data: toProfileData(data), include });
  });
};

const remove = async (id) => {
  const student = await get(id);
  const [enrollments, attendance] = await Promise.all([
    prisma.enrollment.count({ where: { studentId: id } }),
    prisma.attendanceRecord.count({ where: { studentId: id } }),
  ]);
  if (enrollments + attendance > 0) {
    await prisma.user.update({ where: { id: student.userId }, data: { isActive: false } });
    return { deleted: false, locked: true, message: 'Sinh viên đã có dữ liệu học tập nên chỉ khóa tài khoản' };
  }
  await prisma.user.delete({ where: { id: student.userId } });
  return null;
};

const getAcademicProfile = async (id) => {
  const student = await get(id);
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: id },
    include: {
      score: true,
      courseSection: {
        include: {
          subject: { select: { id: true, subjectCode: true, name: true, credits: true } },
          semester: { select: { id: true, name: true, academicYear: true, status: true, startDate: true } },
          teacher: { select: { id: true, teacherCode: true, fullName: true } },
        },
      },
    },
    orderBy: [{ courseSection: { semester: { startDate: 'desc' } } }, { registeredAt: 'asc' }],
  });
  const gradeService = optionalRequire(`${__dirname}/grade.service`);
  const attendanceService = optionalRequire(`${__dirname}/attendance.service`);
  const academic =
    typeof gradeService?.getStudentAcademicSummary === 'function' ? await gradeService.getStudentAcademicSummary(id) : null;
  const attendance =
    typeof attendanceService?.getStudentAttendanceSummary === 'function'
      ? await attendanceService.getStudentAttendanceSummary(id)
      : null;
  return { student, enrollments, academic, attendance };
};

module.exports = { list, get, create, update, remove, getAcademicProfile };
