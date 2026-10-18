class AppError extends Error {
  constructor(statusCode, code, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  static badRequest(message, code = 'BUSINESS_RULE_VIOLATION') {
    return new AppError(400, code, message);
  }

  static unauthorized(message = 'Bạn chưa đăng nhập hoặc phiên đăng nhập đã hết hạn') {
    return new AppError(401, 'UNAUTHORIZED', message);
  }

  static forbidden(message = 'Bạn không có quyền thực hiện thao tác này') {
    return new AppError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Không tìm thấy dữ liệu') {
    return new AppError(404, 'NOT_FOUND', message);
  }

  static conflict(message = 'Dữ liệu đã tồn tại') {
    return new AppError(409, 'CONFLICT', message);
  }
}

module.exports = AppError;
