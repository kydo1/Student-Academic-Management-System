const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { getPagination, buildPagination } = require('../utils/pagination');

const include = {
  faculty: { select: { id: true, facultyCode: true, name: true } },
  _count: { select: { courseSections: true } },
};

const list = async (query) => {
  const paging = getPagination(query);
  const where = {};
  if (query.facultyId) where.facultyId = Number(query.facultyId);
  if (query.credits) where.credits = Number(query.credits);
  if (query.search) {
    const search = query.search.trim();
    where.OR = [{ subjectCode: { contains: search } }, { name: { contains: search } }];
  }
  const [items, total] = await prisma.$transaction([
    prisma.subject.findMany({ where, include, orderBy: { subjectCode: 'asc' }, skip: paging.skip, take: paging.take }),
    prisma.subject.count({ where }),
  ]);
  return { items, pagination: buildPagination(paging, total) };
};

const get = async (id) => {
  const subject = await prisma.subject.findUnique({ where: { id }, include });
  if (!subject) throw AppError.notFound('Không tìm thấy môn học');
  return subject;
};

const validateFaculty = async (facultyId) => {
  if (!facultyId) return;
  const faculty = await prisma.faculty.findUnique({ where: { id: facultyId } });
  if (!faculty) throw AppError.badRequest('Khoa không tồn tại');
};

const ensureUniqueCode = async (subjectCode, excludeId) => {
  const existing = await prisma.subject.findUnique({ where: { subjectCode } });
  if (existing && existing.id !== excludeId) throw AppError.conflict('Mã môn học đã tồn tại');
};

const create = async (data) => {
  await ensureUniqueCode(data.subjectCode);
  await validateFaculty(data.facultyId);
  return prisma.subject.create({ data, include });
};

const update = async (id, data) => {
  const current = await get(id);
  if (data.subjectCode) await ensureUniqueCode(data.subjectCode, id);
  await validateFaculty(data.facultyId);
  if (data.credits !== undefined && data.credits !== current.credits && current._count.courseSections > 0) {
    const enrolled = await prisma.enrollment.count({ where: { courseSection: { subjectId: id } } });
    if (enrolled > 0) throw AppError.badRequest('Không thể đổi số tín chỉ của môn đã có sinh viên đăng ký');
  }
  return prisma.subject.update({ where: { id }, data, include });
};

const remove = async (id) => {
  const subject = await get(id);
  if (subject._count.courseSections > 0) throw AppError.conflict('Không thể xóa môn học vì đã được mở lớp học phần');
  await prisma.subject.delete({ where: { id } });
};

module.exports = { list, get, create, update, remove };
