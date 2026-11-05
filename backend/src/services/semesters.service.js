const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { getPagination, buildPagination } = require('../utils/pagination');
const { toDateOnly, formatDateOnly } = require('../utils/date');
const optionalRequire = require('../utils/optionalRequire');

const include = { _count: { select: { courseSections: true } } };

const STATUS_FLOW = { UPCOMING: 'ACTIVE', ACTIVE: 'CLOSED' };

const STATUS_LABELS = { UPCOMING: 'Sắp diễn ra', ACTIVE: 'Đang hoạt động', CLOSED: 'Đã kết thúc' };

const list = async (query) => {
  const paging = getPagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  if (query.academicYear) where.academicYear = query.academicYear;
  if (query.search) {
    const search = query.search.trim();
    where.OR = [{ name: { contains: search } }, { academicYear: { contains: search } }];
  }
  const [items, total] = await prisma.$transaction([
    prisma.semester.findMany({
      where,
      include,
      orderBy: [{ startDate: 'desc' }],
      skip: paging.skip,
      take: paging.take,
    }),
    prisma.semester.count({ where }),
  ]);
  return { items, pagination: buildPagination(paging, total) };
};

const get = async (id) => {
  const semester = await prisma.semester.findUnique({ where: { id }, include });
  if (!semester) throw AppError.notFound('Không tìm thấy học kỳ');
  return semester;
};

const getCurrent = async () => {
  const active = await prisma.semester.findFirst({ where: { status: 'ACTIVE' }, include });
  if (active) return active;
  return prisma.semester.findFirst({ where: { status: 'UPCOMING' }, include, orderBy: { startDate: 'asc' } });
};

const ensureUniqueName = async ({ name, academicYear }, excludeId) => {
  if (!name || !academicYear) return;
  const existing = await prisma.semester.findUnique({ where: { name_academicYear: { name, academicYear } } });
  if (existing && existing.id !== excludeId) throw AppError.conflict(`${name} năm học ${academicYear} đã tồn tại`);
};

const toData = (data) => {
  const payload = { ...data };
  if (data.startDate) payload.startDate = toDateOnly(data.startDate);
  if (data.endDate) payload.endDate = toDateOnly(data.endDate);
  return payload;
};

const create = async (data) => {
  await ensureUniqueName(data);
  return prisma.semester.create({ data: { ...toData(data), status: 'UPCOMING' }, include });
};

const update = async (id, data) => {
  const current = await get(id);
  if (current.status === 'CLOSED') throw AppError.badRequest('Không thể sửa học kỳ đã kết thúc');
  const merged = {
    name: data.name ?? current.name,
    academicYear: data.academicYear ?? current.academicYear,
    startDate: data.startDate ?? formatDateOnly(current.startDate),
    endDate: data.endDate ?? formatDateOnly(current.endDate),
  };
  if (merged.startDate > merged.endDate) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ', [
      { field: 'endDate', message: 'Ngày kết thúc không được trước ngày bắt đầu' },
    ]);
  }
  await ensureUniqueName(merged, id);
  return prisma.semester.update({ where: { id }, data: toData(data), include });
};

const closeSemester = async (tx, semesterId) => {
  await tx.enrollment.updateMany({
    where: { status: 'REGISTERED', courseSection: { semesterId } },
    data: { status: 'COMPLETED' },
  });
  await tx.courseSection.updateMany({ where: { semesterId }, data: { status: 'CLOSED' } });
  const gradeService = optionalRequire(`${__dirname}/grade.service`);
  if (typeof gradeService?.lockScoresBySemester === 'function') {
    await gradeService.lockScoresBySemester(tx, semesterId);
  } else {
    await tx.score.updateMany({ where: { enrollment: { courseSection: { semesterId } } }, data: { isLocked: true } });
  }
};

const changeStatus = async (id, status) => {
  const current = await get(id);
  if (current.status === status) throw AppError.badRequest(`Học kỳ đang ở trạng thái ${STATUS_LABELS[status]}`);
  if (STATUS_FLOW[current.status] !== status) {
    throw AppError.badRequest(
      `Không thể chuyển từ "${STATUS_LABELS[current.status]}" sang "${STATUS_LABELS[status]}". Thứ tự hợp lệ: Sắp diễn ra → Đang hoạt động → Đã kết thúc`,
    );
  }
  if (status === 'ACTIVE') {
    const otherActive = await prisma.semester.findFirst({ where: { status: 'ACTIVE', id: { not: id } } });
    if (otherActive) {
      throw AppError.badRequest(`Đang có học kỳ hoạt động (${otherActive.name} ${otherActive.academicYear}). Hãy kết thúc học kỳ đó trước`);
    }
    return prisma.semester.update({ where: { id }, data: { status }, include });
  }
  return prisma.$transaction(async (tx) => {
    await closeSemester(tx, id);
    return tx.semester.update({ where: { id }, data: { status }, include });
  });
};

const remove = async (id) => {
  const semester = await get(id);
  if (semester.status !== 'UPCOMING') throw AppError.badRequest('Chỉ được xóa học kỳ ở trạng thái Sắp diễn ra');
  if (semester._count.courseSections > 0) throw AppError.conflict('Không thể xóa học kỳ đã có lớp học phần');
  await prisma.semester.delete({ where: { id } });
};

module.exports = { list, get, getCurrent, create, update, changeStatus, remove };
