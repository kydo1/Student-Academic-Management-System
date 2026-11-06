const { z, requiredText, optionalText, code, foreignId, dateString } = require('./common.schema');

const facultySchema = z.object({
  facultyCode: code('Mã khoa'),
  name: requiredText('Tên khoa'),
  description: optionalText(500),
});

const academicYearPattern = /^\d{4}-\d{4}$/;

const classSchema = z.object({
  classCode: code('Mã lớp'),
  name: requiredText('Tên lớp'),
  facultyId: foreignId('Khoa'),
  academicYear: requiredText('Niên khóa', 20).regex(academicYearPattern, 'Niên khóa phải có dạng 2023-2027'),
  advisorId: z.union([foreignId('Giảng viên cố vấn'), z.null(), z.literal('')]).optional().transform((value) => (value === '' ? null : value)),
});

const advisorSchema = z.object({
  advisorId: z.union([foreignId('Giảng viên cố vấn'), z.null()]),
});

const subjectSchema = z.object({
  subjectCode: code('Mã môn học'),
  name: requiredText('Tên môn học'),
  credits: z.coerce
    .number({ invalid_type_error: 'Số tín chỉ phải là số' })
    .int('Số tín chỉ phải là số nguyên')
    .min(1, 'Số tín chỉ tối thiểu là 1')
    .max(10, 'Số tín chỉ tối đa là 10'),
  facultyId: foreignId('Khoa'),
  description: optionalText(500),
});

const semesterStatus = z.enum(['UPCOMING', 'ACTIVE', 'CLOSED'], { errorMap: () => ({ message: 'Trạng thái học kỳ không hợp lệ' }) });

const semesterBase = z.object({
  name: requiredText('Tên học kỳ', 50),
  academicYear: requiredText('Năm học', 20).regex(/^\d{4}-\d{4}$/, 'Năm học phải có dạng 2025-2026'),
  startDate: dateString('Ngày bắt đầu'),
  endDate: dateString('Ngày kết thúc'),
  maxCredits: z.coerce
    .number({ invalid_type_error: 'Số tín chỉ tối đa phải là số' })
    .int('Số tín chỉ tối đa phải là số nguyên')
    .min(1, 'Số tín chỉ tối đa phải lớn hơn 0')
    .max(40, 'Số tín chỉ tối đa không vượt quá 40')
    .optional(),
});

const withDateOrder = (schema) =>
  schema.refine((data) => !data.startDate || !data.endDate || data.startDate <= data.endDate, {
    path: ['endDate'],
    message: 'Ngày kết thúc không được trước ngày bắt đầu',
  });

const semesterSchema = withDateOrder(semesterBase);

const semesterUpdateSchema = withDateOrder(semesterBase.partial());

const semesterStatusSchema = z.object({ status: semesterStatus });

module.exports = {
  facultySchema,
  classSchema,
  advisorSchema,
  subjectSchema,
  semesterSchema,
  semesterUpdateSchema,
  semesterStatusSchema,
};
