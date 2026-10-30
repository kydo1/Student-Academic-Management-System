const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { getPagination, buildPagination } = require('../utils/pagination');

const include = {
  faculty: { select: { id: true, facultyCode: true, name: true } },
  advisor: { select: { id: true, teacherCode: true, fullName: true } },
  _count: { select: { students: true } },
};

const list = async (query) => {
  const paging = getPagination(query);
  const where = {};
  if (query.facultyId) where.facultyId = Number(query.facultyId);
  if (query.academicYear) where.academicYear = query.academicYear;
  if (query.search) {
    const search = query.search.trim();
    where.OR = [{ classCode: { contains: search } }, { name: { contains: search } }];
  }
  const [items, total] = await prisma.$transaction([
    prisma.academicClass.findMany({ where, include, orderBy: { classCode: 'asc' }, skip: paging.skip, take: paging.take }),
    prisma.academicClass.count({ where }),
  ]);
  return { items, pagination: buildPagination(paging, total) };
};

const get = async (id) => {
  const academicClass = await prisma.academicClass.findUnique({ where: { id }, include });
  if (!academicClass) throw AppError.notFound('Không tìm thấy lớp');
  return academicClass;
};

const validateRelations = async ({ facultyId, advisorId }) => {
  if (facultyId) {
    const faculty = await prisma.faculty.findUnique({ where: { id: facultyId } });
    if (!faculty) throw AppError.badRequest('Khoa không tồn tại');
  }
  if (advisorId) {
    const advisor = await prisma.teacher.findUnique({ where: { id: advisorId } });
    if (!advisor) throw AppError.badRequest('Giảng viên cố vấn không tồn tại');
  }
};

const ensureUniqueCode = async (classCode, excludeId) => {
  const existing = await prisma.academicClass.findUnique({ where: { classCode } });
  if (existing && existing.id !== excludeId) throw AppError.conflict('Mã lớp đã tồn tại');
};

const create = async (data) => {
  await ensureUniqueCode(data.classCode);
  await validateRelations(data);
  return prisma.academicClass.create({ data: { ...data, advisorId: data.advisorId ?? null }, include });
};

const update = async (id, data) => {
  const current = await get(id);
  if (data.classCode) await ensureUniqueCode(data.classCode, id);
  await validateRelations(data);
  if (data.facultyId && data.facultyId !== current.facultyId && current._count.students > 0) {
    throw AppError.badRequest('Không thể đổi khoa của lớp đang có sinh viên');
  }
  return prisma.academicClass.update({ where: { id }, data, include });
};

const setAdvisor = async (id, advisorId) => {
  await get(id);
  await validateRelations({ advisorId });
  return prisma.academicClass.update({ where: { id }, data: { advisorId }, include });
};

const remove = async (id) => {
  const academicClass = await get(id);
  if (academicClass._count.students > 0) throw AppError.conflict('Không thể xóa lớp vì đang có sinh viên');
  await prisma.academicClass.delete({ where: { id } });
};

const listStudents = async (id) => {
  await get(id);
  return prisma.student.findMany({
    where: { classId: id },
    include: { user: { select: { email: true, isActive: true } } },
    orderBy: { studentCode: 'asc' },
  });
};

module.exports = { list, get, create, update, setAdvisor, remove, listStudents };
