const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { getPagination, buildPagination } = require('../utils/pagination');
const { hashPassword } = require('./account.service');

const include = {
  faculty: { select: { id: true, facultyCode: true, name: true } },
  user: { select: { id: true, email: true, isActive: true, lastLoginAt: true } },
  _count: { select: { courseSections: true, advisedClasses: true } },
};

const list = async (query) => {
  const paging = getPagination(query);
  const where = {};
  if (query.facultyId) where.facultyId = Number(query.facultyId);
  if (query.isActive === 'true' || query.isActive === 'false') where.user = { isActive: query.isActive === 'true' };
  if (query.search) {
    const search = query.search.trim();
    where.OR = [
      { teacherCode: { contains: search } },
      { fullName: { contains: search } },
      { specialization: { contains: search } },
      { user: { email: { contains: search } } },
    ];
  }
  const [items, total] = await prisma.$transaction([
    prisma.teacher.findMany({ where, include, orderBy: { teacherCode: 'asc' }, skip: paging.skip, take: paging.take }),
    prisma.teacher.count({ where }),
  ]);
  return { items, pagination: buildPagination(paging, total) };
};

const get = async (id, authUser) => {
  if (authUser?.role === 'TEACHER' && authUser.teacherId !== id) throw AppError.forbidden();
  const teacher = await prisma.teacher.findUnique({
    where: { id },
    include: {
      ...include,
      advisedClasses: { select: { id: true, classCode: true, name: true, academicYear: true } },
    },
  });
  if (!teacher) throw AppError.notFound('Không tìm thấy giảng viên');
  return teacher;
};

const validateFaculty = async (facultyId) => {
  if (!facultyId) return;
  const faculty = await prisma.faculty.findUnique({ where: { id: facultyId } });
  if (!faculty) throw AppError.badRequest('Khoa không tồn tại');
};

const ensureUnique = async ({ teacherCode, email }, excludeTeacher) => {
  if (teacherCode) {
    const existing = await prisma.teacher.findUnique({ where: { teacherCode } });
    if (existing && existing.id !== excludeTeacher?.id) throw AppError.conflict('Mã giảng viên đã tồn tại');
  }
  if (email) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.id !== excludeTeacher?.userId) throw AppError.conflict('Email đã được sử dụng');
  }
};

const toProfileData = (data) => {
  const payload = {};
  for (const key of ['teacherCode', 'fullName', 'phone', 'facultyId', 'specialization', 'academicTitle']) {
    if (data[key] !== undefined) payload[key] = data[key];
  }
  return payload;
};

const create = async (data) => {
  await ensureUnique(data);
  await validateFaculty(data.facultyId);
  const passwordHash = await hashPassword(data.teacherCode);
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email: data.email, passwordHash, role: 'TEACHER', mustChangePassword: true },
    });
    return tx.teacher.create({ data: { ...toProfileData(data), userId: user.id }, include });
  });
};

const update = async (id, data) => {
  const current = await get(id);
  await ensureUnique(data, current);
  await validateFaculty(data.facultyId);
  return prisma.$transaction(async (tx) => {
    if (data.email && data.email !== current.user.email) {
      await tx.user.update({ where: { id: current.userId }, data: { email: data.email } });
    }
    return tx.teacher.update({ where: { id }, data: toProfileData(data), include });
  });
};

const remove = async (id) => {
  const teacher = await get(id);
  if (teacher._count.courseSections > 0) {
    await prisma.user.update({ where: { id: teacher.userId }, data: { isActive: false } });
    return { deleted: false, locked: true, message: 'Giảng viên đã được phân công lớp học phần nên chỉ khóa tài khoản' };
  }
  await prisma.user.delete({ where: { id: teacher.userId } });
  return null;
};

module.exports = { list, get, create, update, remove };
