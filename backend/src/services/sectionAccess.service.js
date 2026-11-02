const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');

const getSectionWithAccess = async (sectionId, user, { requireOwner = false, requireEditable = false, client = prisma } = {}) => {
  const section = await client.courseSection.findUnique({
    where: { id: Number(sectionId) },
    include: {
      subject: true,
      semester: true,
      teacher: { select: { id: true, teacherCode: true, fullName: true } },
    },
  });
  if (!section) throw AppError.notFound('Không tìm thấy lớp học phần');

  const isOwner = user.role === 'TEACHER' && section.teacherId === user.teacherId;
  if (user.role === 'TEACHER' && !isOwner) {
    throw AppError.forbidden('Bạn không phụ trách lớp học phần này');
  }
  if (user.role === 'STUDENT') throw AppError.forbidden();
  if (requireOwner && !isOwner) throw AppError.forbidden('Chỉ giảng viên phụ trách mới được thực hiện thao tác này');
  if (requireEditable && section.semester.status === 'CLOSED') {
    throw AppError.badRequest('Học kỳ đã kết thúc, không thể chỉnh sửa dữ liệu');
  }
  return section;
};

module.exports = { getSectionWithAccess };
