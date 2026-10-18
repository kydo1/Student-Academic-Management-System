const { Prisma } = require('@prisma/client');
const AppError = require('../utils/AppError');

const notFoundRoute = (req, res, next) => {
  next(AppError.notFound(`Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}`));
};

const translatePrismaError = (error) => {
  if (error.code === 'P2002') {
    const fields = Array.isArray(error.meta?.target) ? error.meta.target.join(', ') : error.meta?.target;
    return new AppError(409, 'DUPLICATE', 'Dữ liệu đã tồn tại (trùng mã hoặc email)', fields ? [{ field: fields, message: 'Giá trị đã được sử dụng' }] : undefined);
  }
  if (error.code === 'P2003' || error.code === 'P2014') {
    return new AppError(409, 'HAS_RELATED_DATA', 'Không thể thực hiện vì đang có dữ liệu liên kết');
  }
  if (error.code === 'P2025') {
    return AppError.notFound();
  }
  return null;
};

const errorHandler = (error, req, res, next) => {
  let appError = error instanceof AppError ? error : null;

  if (!appError && error instanceof Prisma.PrismaClientKnownRequestError) {
    appError = translatePrismaError(error);
  }
  if (!appError && error.type === 'entity.parse.failed') {
    appError = new AppError(400, 'INVALID_JSON', 'Dữ liệu gửi lên không đúng định dạng JSON');
  }
  if (!appError) {
    console.error(error);
    appError = new AppError(500, 'INTERNAL_ERROR', 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau');
  }

  const body = { success: false, error: { code: appError.code, message: appError.message } };
  if (appError.details) body.error.details = appError.details;
  res.status(appError.statusCode).json(body);
};

module.exports = { errorHandler, notFoundRoute };
