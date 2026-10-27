const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { getPagination, buildPagination } = require('../utils/pagination');

const include = { _count: { select: { classes: true, subjects: true, students: true, teachers: true } } };

const list = async (query) => {
  const paging = getPagination(query);
  const where = {};
  if (query.search) {
    const search = query.search.trim();
    where.OR = [{ facultyCode: { contains: search } }, { name: { contains: search } }];
  }
  const [items, total] = await prisma.$transaction([
    prisma.faculty.findMany({ where, include, orderBy: { facultyCode: 'asc' }, skip: paging.skip, take: paging.take }),
    prisma.faculty.count({ where }),
  ]);
  return { items, pagination: buildPagination(paging, total) };
};

const get = async (id) => {
  const faculty = await prisma.faculty.findUnique({ where: { id }, include });
  if (!faculty) throw AppError.notFound('Không tìm thấy khoa');
  return faculty;
};

const ensureUniqueCode = async (facultyCode, excludeId) => {
  const existing = await prisma.faculty.findUnique({ where: { facultyCode } });
  if (existing && existing.id !== excludeId) throw AppError.conflict('Mã khoa đã tồn tại');
};

const create = async (data) => {
  await ensureUniqueCode(data.facultyCode);
  return prisma.faculty.create({ data, include });
};

const update = async (id, data) => {
  await get(id);
  if (data.facultyCode) await ensureUniqueCode(data.facultyCode, id);
  return prisma.faculty.update({ where: { id }, data, include });
};

const remove = async (id) => {
  const faculty = await get(id);
  const related = Object.values(faculty._count).reduce((sum, value) => sum + value, 0);
  if (related > 0) throw AppError.conflict('Không thể xóa khoa vì đang có lớp, môn học, sinh viên hoặc giảng viên liên kết');
  await prisma.faculty.delete({ where: { id } });
};

module.exports = { list, get, create, update, remove };
