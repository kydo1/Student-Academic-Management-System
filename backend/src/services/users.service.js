const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { getPagination, buildPagination } = require('../utils/pagination');
const { hashPassword } = require('./account.service');

const DEFAULT_ADMIN_PASSWORD = 'Admin@123';

const userSelect = {
  id: true,
  email: true,
  role: true,
  isActive: true,
  mustChangePassword: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  student: { select: { id: true, studentCode: true, fullName: true } },
  teacher: { select: { id: true, teacherCode: true, fullName: true } },
};

const list = async (query) => {
  const paging = getPagination(query);
  const where = {};
  if (query.role) where.role = query.role;
  if (query.isActive === 'true' || query.isActive === 'false') where.isActive = query.isActive === 'true';
  if (query.search) {
    const search = query.search.trim();
    where.OR = [
      { email: { contains: search } },
      { student: { fullName: { contains: search } } },
      { student: { studentCode: { contains: search } } },
      { teacher: { fullName: { contains: search } } },
      { teacher: { teacherCode: { contains: search } } },
    ];
  }
  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({ where, select: userSelect, orderBy: [{ role: 'asc' }, { email: 'asc' }], skip: paging.skip, take: paging.take }),
    prisma.user.count({ where }),
  ]);
  return { items, pagination: buildPagination(paging, total) };
};

const createAdmin = async ({ email, password }) =>
  prisma.user.create({
    data: { email: email.toLowerCase(), passwordHash: await hashPassword(password), role: 'ADMIN' },
    select: userSelect,
  });

const findOrFail = async (id) => {
  const user = await prisma.user.findUnique({ where: { id }, select: userSelect });
  if (!user) throw AppError.notFound('Không tìm thấy tài khoản');
  return user;
};

const setStatus = async (actorId, id, isActive) => {
  await findOrFail(id);
  if (actorId === id && !isActive) throw AppError.badRequest('Bạn không thể tự khóa tài khoản của chính mình');
  return prisma.user.update({ where: { id }, data: { isActive }, select: userSelect });
};

const resetPassword = async (id) => {
  const user = await findOrFail(id);
  const newPassword = user.student?.studentCode || user.teacher?.teacherCode || DEFAULT_ADMIN_PASSWORD;
  await prisma.user.update({
    where: { id },
    data: { passwordHash: await hashPassword(newPassword), mustChangePassword: true },
  });
  return { id, email: user.email, temporaryPassword: newPassword };
};

module.exports = { list, createAdmin, setStatus, resetPassword };
