const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

const dateOnly = (value) => new Date(`${value}T00:00:00.000Z`);

const pad = (value) => String(value).padStart(3, '0');

const FACULTIES = [
  { facultyCode: 'CNTT', name: 'Khoa Công nghệ thông tin', description: 'Đào tạo kỹ sư phần mềm, hệ thống thông tin và mạng máy tính' },
  { facultyCode: 'KT', name: 'Khoa Kinh tế và Quản lý', description: 'Đào tạo kế toán, quản trị kinh doanh và kinh tế xây dựng' },
  { facultyCode: 'XD', name: 'Khoa Xây dựng Dân dụng và Công nghiệp', description: 'Đào tạo kỹ sư xây dựng công trình dân dụng và công nghiệp' },
  { facultyCode: 'NN', name: 'Khoa Ngoại ngữ', description: 'Đào tạo tiếng Anh chuyên ngành và ngôn ngữ Anh' },
];

const TEACHERS = [
  { fullName: 'Phạm Hữu Tùng', faculty: 'CNTT', specialization: 'Công nghệ phần mềm', academicTitle: 'ThS.', phone: '0912345601' },
  { fullName: 'Nguyễn Thị Lan', faculty: 'CNTT', specialization: 'Cơ sở dữ liệu', academicTitle: 'TS.', phone: '0912345602' },
  { fullName: 'Trần Minh Đức', faculty: 'CNTT', specialization: 'Mạng máy tính', academicTitle: 'ThS.', phone: '0912345603' },
  { fullName: 'Lê Thu Hà', faculty: 'CNTT', specialization: 'Trí tuệ nhân tạo', academicTitle: 'PGS.TS.', phone: '0912345604' },
  { fullName: 'Hoàng Văn Nam', faculty: 'KT', specialization: 'Quản trị kinh doanh', academicTitle: 'TS.', phone: '0912345605' },
  { fullName: 'Vũ Thị Mai', faculty: 'KT', specialization: 'Kế toán', academicTitle: 'ThS.', phone: '0912345606' },
  { fullName: 'Đặng Quốc Bảo', faculty: 'XD', specialization: 'Kết cấu công trình', academicTitle: 'TS.', phone: '0912345607' },
  { fullName: 'Bùi Thanh Hương', faculty: 'NN', specialization: 'Tiếng Anh chuyên ngành', academicTitle: 'ThS.', phone: '0912345608' },
];

const CLASSES = [
  { classCode: '67CNTT1', name: 'Công nghệ thông tin 1 - K67', faculty: 'CNTT', academicYear: '2022-2026', advisor: 0 },
  { classCode: '67CNTT2', name: 'Công nghệ thông tin 2 - K67', faculty: 'CNTT', academicYear: '2022-2026', advisor: 1 },
  { classCode: '68CNTT1', name: 'Công nghệ thông tin 1 - K68', faculty: 'CNTT', academicYear: '2023-2027', advisor: 2 },
  { classCode: '68CNTT2', name: 'Công nghệ thông tin 2 - K68', faculty: 'CNTT', academicYear: '2023-2027', advisor: 3 },
  { classCode: '67KT1', name: 'Kinh tế xây dựng 1 - K67', faculty: 'KT', academicYear: '2022-2026', advisor: 4 },
  { classCode: '68KT1', name: 'Kế toán 1 - K68', faculty: 'KT', academicYear: '2023-2027', advisor: 5 },
  { classCode: '67XD1', name: 'Xây dựng dân dụng 1 - K67', faculty: 'XD', academicYear: '2022-2026', advisor: 6 },
  { classCode: '68NN1', name: 'Ngôn ngữ Anh 1 - K68', faculty: 'NN', academicYear: '2023-2027', advisor: 7 },
];

const STUDENT_NAMES = [
  ['Nguyễn Văn An', 'MALE'], ['Trần Thị Bích', 'FEMALE'], ['Lê Hoàng Cường', 'MALE'], ['Phạm Thu Dung', 'FEMALE'],
  ['Hoàng Minh Đạt', 'MALE'], ['Vũ Ngọc Hân', 'FEMALE'], ['Đỗ Quang Huy', 'MALE'], ['Bùi Thị Hồng', 'FEMALE'],
  ['Ngô Đức Khánh', 'MALE'], ['Dương Thùy Linh', 'FEMALE'], ['Lý Văn Long', 'MALE'], ['Đinh Thị Mai', 'FEMALE'],
  ['Trịnh Công Minh', 'MALE'], ['Phan Hải Nam', 'MALE'], ['Võ Thị Ngọc', 'FEMALE'], ['Tạ Văn Phong', 'MALE'],
  ['Mai Thanh Phương', 'FEMALE'], ['Cao Minh Quân', 'MALE'], ['Lương Thị Quỳnh', 'FEMALE'], ['Hồ Văn Sơn', 'MALE'],
  ['Chu Thị Tâm', 'FEMALE'], ['Kiều Đức Thắng', 'MALE'], ['Lại Thị Thảo', 'FEMALE'], ['Đàm Văn Thịnh', 'MALE'],
  ['Quách Thị Trang', 'FEMALE'], ['Tô Minh Tuấn', 'MALE'], ['Văn Thị Uyên', 'FEMALE'], ['Khúc Quốc Việt', 'MALE'],
  ['Hà Thị Xuân', 'FEMALE'], ['La Văn Yên', 'MALE'], ['Nguyễn Hữu Bình', 'MALE'], ['Trần Khánh Chi', 'FEMALE'],
  ['Lê Minh Đức', 'MALE'], ['Phạm Gia Hưng', 'MALE'], ['Hoàng Thị Kim', 'FEMALE'], ['Vũ Tiến Lộc', 'MALE'],
  ['Đỗ Thị Nhung', 'FEMALE'], ['Bùi Văn Quang', 'MALE'], ['Ngô Thị Thu', 'FEMALE'], ['Dương Minh Vũ', 'OTHER'],
];

const STUDENT_CLASS_PLAN = [
  ...Array(10).fill('67CNTT1'),
  ...Array(8).fill('67CNTT2'),
  ...Array(6).fill('68CNTT1'),
  ...Array(5).fill('68CNTT2'),
  ...Array(4).fill('67KT1'),
  ...Array(3).fill('68KT1'),
  ...Array(2).fill('67XD1'),
  ...Array(2).fill('68NN1'),
];

const SPECIAL_STATUS = { 9: 'RESERVED', 17: 'SUSPENDED', 28: 'GRADUATED', 39: 'DROPPED_OUT' };

const CITIES = ['Hà Nội', 'Hải Phòng', 'Nam Định', 'Thái Bình', 'Bắc Ninh', 'Hưng Yên', 'Thanh Hóa', 'Nghệ An'];

const SUBJECTS = [
  { subjectCode: 'IT1001', name: 'Nhập môn lập trình', credits: 3, faculty: 'CNTT' },
  { subjectCode: 'IT1002', name: 'Cấu trúc dữ liệu và giải thuật', credits: 3, faculty: 'CNTT' },
  { subjectCode: 'IT2001', name: 'Cơ sở dữ liệu', credits: 3, faculty: 'CNTT' },
  { subjectCode: 'IT2002', name: 'Lập trình hướng đối tượng', credits: 3, faculty: 'CNTT' },
  { subjectCode: 'IT2003', name: 'Mạng máy tính', credits: 3, faculty: 'CNTT' },
  { subjectCode: 'IT2004', name: 'Hệ điều hành', credits: 3, faculty: 'CNTT' },
  { subjectCode: 'IT3001', name: 'Lập trình Web', credits: 4, faculty: 'CNTT' },
  { subjectCode: 'IT3002', name: 'Phân tích và thiết kế hệ thống', credits: 3, faculty: 'CNTT' },
  { subjectCode: 'IT3003', name: 'Trí tuệ nhân tạo', credits: 3, faculty: 'CNTT' },
  { subjectCode: 'IT3004', name: 'Kiểm thử phần mềm', credits: 2, faculty: 'CNTT' },
  { subjectCode: 'IT3005', name: 'An toàn thông tin', credits: 2, faculty: 'CNTT' },
  { subjectCode: 'EC1001', name: 'Kinh tế vi mô', credits: 3, faculty: 'KT' },
  { subjectCode: 'EC1002', name: 'Nguyên lý kế toán', credits: 3, faculty: 'KT' },
  { subjectCode: 'CE1001', name: 'Cơ học kết cấu', credits: 4, faculty: 'XD' },
  { subjectCode: 'EN1001', name: 'Tiếng Anh chuyên ngành 1', credits: 2, faculty: 'NN' },
];

const clearAll = async (prisma) => {
  await prisma.attendanceRecord.deleteMany();
  await prisma.attendanceSession.deleteMany();
  await prisma.score.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.courseSection.deleteMany();
  await prisma.student.deleteMany();
  await prisma.academicClass.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.semester.deleteMany();
  await prisma.faculty.deleteMany();
  await prisma.user.deleteMany();
};

const seedBase = async (prisma) => {
  await clearAll(prisma);

  const admin = await prisma.user.create({
    data: { email: 'admin@sams.edu.vn', passwordHash: await bcrypt.hash('Admin@123', SALT_ROUNDS), role: 'ADMIN' },
  });

  const faculties = [];
  for (const faculty of FACULTIES) faculties.push(await prisma.faculty.create({ data: faculty }));
  const facultyByCode = Object.fromEntries(faculties.map((faculty) => [faculty.facultyCode, faculty]));

  const teachers = [];
  for (const [index, teacher] of TEACHERS.entries()) {
    const teacherCode = `GV${pad(index + 1)}`;
    const user = await prisma.user.create({
      data: {
        email: `${teacherCode.toLowerCase()}@sams.edu.vn`,
        passwordHash: await bcrypt.hash(teacherCode, SALT_ROUNDS),
        role: 'TEACHER',
      },
    });
    teachers.push(
      await prisma.teacher.create({
        data: {
          userId: user.id,
          teacherCode,
          fullName: teacher.fullName,
          phone: teacher.phone,
          facultyId: facultyByCode[teacher.faculty].id,
          specialization: teacher.specialization,
          academicTitle: teacher.academicTitle,
        },
      }),
    );
  }

  const classes = [];
  for (const item of CLASSES) {
    classes.push(
      await prisma.academicClass.create({
        data: {
          classCode: item.classCode,
          name: item.name,
          facultyId: facultyByCode[item.faculty].id,
          academicYear: item.academicYear,
          advisorId: teachers[item.advisor].id,
        },
      }),
    );
  }
  const classByCode = Object.fromEntries(classes.map((item) => [item.classCode, item]));

  const students = [];
  for (const [index, [fullName, gender]] of STUDENT_NAMES.entries()) {
    const studentCode = `SV${pad(index + 1)}`;
    const academicClass = classByCode[STUDENT_CLASS_PLAN[index]];
    const birthYear = academicClass.academicYear.startsWith('2022') ? 2004 : 2005;
    const user = await prisma.user.create({
      data: {
        email: `${studentCode.toLowerCase()}@sams.edu.vn`,
        passwordHash: await bcrypt.hash(studentCode, SALT_ROUNDS),
        role: 'STUDENT',
        isActive: SPECIAL_STATUS[index] !== 'DROPPED_OUT',
      },
    });
    students.push(
      await prisma.student.create({
        data: {
          userId: user.id,
          studentCode,
          fullName,
          gender,
          phone: `09${String(81234500 + index).padStart(8, '0')}`,
          dob: dateOnly(`${birthYear}-${String((index % 12) + 1).padStart(2, '0')}-${String((index % 27) + 1).padStart(2, '0')}`),
          address: `${(index % 90) + 1} đường Giải Phóng, ${CITIES[index % CITIES.length]}`,
          facultyId: academicClass.facultyId,
          classId: academicClass.id,
          status: SPECIAL_STATUS[index] || 'ACTIVE',
        },
      }),
    );
  }

  const subjects = [];
  for (const subject of SUBJECTS) {
    subjects.push(
      await prisma.subject.create({
        data: {
          subjectCode: subject.subjectCode,
          name: subject.name,
          credits: subject.credits,
          facultyId: facultyByCode[subject.faculty].id,
        },
      }),
    );
  }

  const closed = await prisma.semester.create({
    data: { name: 'Học kỳ 1', academicYear: '2025-2026', startDate: dateOnly('2025-09-01'), endDate: dateOnly('2026-01-15'), status: 'CLOSED' },
  });
  const active = await prisma.semester.create({
    data: { name: 'Học kỳ 2', academicYear: '2025-2026', startDate: dateOnly('2026-02-01'), endDate: dateOnly('2026-12-31'), status: 'ACTIVE' },
  });
  const upcoming = await prisma.semester.create({
    data: { name: 'Học kỳ 1', academicYear: '2026-2027', startDate: dateOnly('2027-01-15'), endDate: dateOnly('2027-06-15'), status: 'UPCOMING' },
  });

  console.log(`Seed base: ${faculties.length} khoa, ${teachers.length} GV, ${classes.length} lớp, ${students.length} SV, ${subjects.length} môn, 3 học kỳ`);

  return { admin, faculties, teachers, classes, students, subjects, semesters: { closed, active, upcoming } };
};

module.exports = seedBase;
