const { z } = require('./common.schema');

const loginSchema = z.object({
  email: z.string({ required_error: 'Email là bắt buộc' }).trim().email('Email không hợp lệ'),
  password: z.string({ required_error: 'Mật khẩu là bắt buộc' }).min(1, 'Mật khẩu là bắt buộc'),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string({ required_error: 'Vui lòng nhập mật khẩu hiện tại' }).min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z.string({ required_error: 'Vui lòng nhập mật khẩu mới' }).min(6, 'Mật khẩu mới tối thiểu 6 ký tự').max(100),
    confirmPassword: z.string({ required_error: 'Vui lòng nhập lại mật khẩu mới' }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  });

const phone = z
  .string()
  .trim()
  .max(20, 'Số điện thoại tối đa 20 ký tự')
  .regex(/^[0-9+\s-]*$/, 'Số điện thoại không hợp lệ');

const updateProfileSchema = z.object({
  phone: phone.optional(),
  address: z.string().trim().max(255, 'Địa chỉ tối đa 255 ký tự').optional(),
  dob: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày sinh phải có dạng YYYY-MM-DD'), z.literal(''), z.null()]).optional(),
  specialization: z.string().trim().max(150, 'Chuyên môn tối đa 150 ký tự').optional(),
});

module.exports = { loginSchema, changePasswordSchema, updateProfileSchema, phone };
