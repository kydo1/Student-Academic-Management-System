const { z } = require('./common.schema');

const createAdminSchema = z.object({
  email: z.string({ required_error: 'Email là bắt buộc' }).trim().email('Email không hợp lệ'),
  password: z.string({ required_error: 'Mật khẩu là bắt buộc' }).min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});

const statusSchema = z.object({
  isActive: z.boolean({ required_error: 'Trạng thái là bắt buộc', invalid_type_error: 'Trạng thái không hợp lệ' }),
});

module.exports = { createAdminSchema, statusSchema };
