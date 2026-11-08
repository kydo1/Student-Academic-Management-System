const { z, requiredText, optionalText, code, foreignId } = require('./common.schema');
const { phone } = require('./auth.schema');

const email = z.string({ required_error: 'Email là bắt buộc' }).trim().toLowerCase().email('Email không hợp lệ');

const dob = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày sinh phải có dạng YYYY-MM-DD'), z.literal(''), z.null()])
  .optional()
  .transform((value) => (value === '' ? null : value));

const studentSchema = z.object({
  studentCode: code('Mã sinh viên'),
  fullName: requiredText('Họ tên', 100),
  email,
  phone: phone.optional(),
  dob,
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], { errorMap: () => ({ message: 'Giới tính không hợp lệ' }) }).optional(),
  address: optionalText(255),
  facultyId: foreignId('Khoa'),
  classId: foreignId('Lớp'),
  status: z
    .enum(['ACTIVE', 'SUSPENDED', 'RESERVED', 'GRADUATED', 'DROPPED_OUT'], { errorMap: () => ({ message: 'Trạng thái không hợp lệ' }) })
    .optional(),
});

const teacherSchema = z.object({
  teacherCode: code('Mã giảng viên'),
  fullName: requiredText('Họ tên', 100),
  email,
  phone: phone.optional(),
  facultyId: foreignId('Khoa'),
  specialization: optionalText(150),
  academicTitle: optionalText(50),
});

module.exports = { studentSchema, teacherSchema };
