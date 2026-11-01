const { z, foreignId, dateString, optionalText } = require('./common.schema');

const period = (label) =>
  z.coerce.number({ invalid_type_error: `${label} không hợp lệ` }).int().min(1, `${label} từ 1 đến 12`).max(12, `${label} từ 1 đến 12`);

const sectionBase = {
  sectionCode: z
    .string({ required_error: 'Mã lớp học phần là bắt buộc' })
    .trim()
    .min(1, 'Mã lớp học phần là bắt buộc')
    .max(30, 'Mã lớp học phần tối đa 30 ký tự')
    .transform((value) => value.toUpperCase()),
  subjectId: foreignId('Môn học'),
  semesterId: foreignId('Học kỳ'),
  teacherId: foreignId('Giảng viên'),
  maxStudents: z.coerce.number().int().min(1, 'Sĩ số tối thiểu là 1').max(300, 'Sĩ số tối đa là 300'),
  dayOfWeek: z.coerce.number().int().min(2, 'Thứ trong tuần từ 2 đến 8').max(8, 'Thứ trong tuần từ 2 đến 8'),
  startPeriod: period('Tiết bắt đầu'),
  endPeriod: period('Tiết kết thúc'),
  room: optionalText(50),
  status: z.enum(['OPEN', 'CLOSED'], { message: 'Trạng thái không hợp lệ' }).optional(),
};

const periodOrder = (data) => data.startPeriod === undefined || data.endPeriod === undefined || data.startPeriod <= data.endPeriod;
const periodMessage = { message: 'Tiết bắt đầu phải nhỏ hơn hoặc bằng tiết kết thúc', path: ['endPeriod'] };

const createSectionSchema = z.object(sectionBase).refine(periodOrder, periodMessage);
const updateSectionSchema = z.object(sectionBase).partial().refine(periodOrder, periodMessage);

const registerSchema = z.object({ courseSectionId: foreignId('Lớp học phần') });
const adminEnrollSchema = z.object({ studentId: foreignId('Sinh viên'), courseSectionId: foreignId('Lớp học phần') });

const scoreValue = (label) =>
  z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((value, ctx) => {
      if (value === null || value === undefined || value === '') return null;
      const number = Number(value);
      if (Number.isNaN(number)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} phải là số` });
        return z.NEVER;
      }
      if (number < 0 || number > 10) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Giá trị điểm phải nằm trong khoảng từ 0 đến 10' });
        return z.NEVER;
      }
      if (Math.round(number * 4) !== number * 4) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} phải theo bước 0.25` });
        return z.NEVER;
      }
      return number;
    });

const saveScoresSchema = z.object({
  items: z
    .array(
      z.object({
        enrollmentId: foreignId('Đăng ký'),
        attendanceScore: scoreValue('Điểm chuyên cần'),
        midtermScore: scoreValue('Điểm giữa kỳ'),
        finalScore: scoreValue('Điểm cuối kỳ'),
      }),
    )
    .min(1, 'Danh sách điểm không được rỗng'),
});

const lockSchema = z.object({ isLocked: z.boolean({ required_error: 'Trạng thái khóa là bắt buộc' }) });

const createSessionSchema = z.object({
  sessionDate: dateString('Ngày điểm danh'),
  topic: optionalText(255),
});

const saveRecordsSchema = z.object({
  items: z
    .array(
      z.object({
        studentId: foreignId('Sinh viên'),
        status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'], { message: 'Trạng thái điểm danh không hợp lệ' }),
        note: optionalText(255),
      }),
    )
    .min(1, 'Danh sách điểm danh không được rỗng'),
});

module.exports = {
  createSectionSchema,
  updateSectionSchema,
  registerSchema,
  adminEnrollSchema,
  saveScoresSchema,
  lockSchema,
  createSessionSchema,
  saveRecordsSchema,
};
