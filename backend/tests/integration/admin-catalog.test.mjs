import { api, as, loginAs, prisma, resetDatabase } from '../setup/helpers.mjs';

let admin;

beforeAll(async () => {
  await resetDatabase();
  admin = as(await loginAs('admin'));
});

describe('Khoa', () => {
  it('tạo khoa, mã tự viết hoa, trùng mã trả 409', async () => {
    const created = await admin.post('/faculties', { facultyCode: 'ck', name: 'Khoa Cơ khí' });
    expect(created.status).toBe(201);
    expect(created.body.data.facultyCode).toBe('CK');
    const duplicate = await admin.post('/faculties', { facultyCode: 'CK', name: 'Khoa khác' });
    expect(duplicate.status).toBe(409);
  });

  it('thiếu tên trả 422', async () => {
    expect((await admin.post('/faculties', { facultyCode: 'X1' })).status).toBe(422);
  });

  it('xóa khoa đang có lớp/sinh viên trả 409', async () => {
    const faculty = await prisma.faculty.findUnique({ where: { facultyCode: 'CNTT' } });
    expect((await admin.delete(`/faculties/${faculty.id}`)).status).toBe(409);
  });

  it('xóa khoa trống thành công', async () => {
    const faculty = await prisma.faculty.findUnique({ where: { facultyCode: 'CK' } });
    expect((await admin.delete(`/faculties/${faculty.id}`)).status).toBeLessThan(300);
  });

  it('id không phải số trả 422, id không tồn tại trả 404', async () => {
    expect((await admin.get('/faculties/abc')).status).toBe(422);
    expect((await admin.get('/faculties/999999')).status).toBe(404);
  });

  it('limit quá lớn bị giới hạn 100, page âm về trang 1', async () => {
    const response = await admin.get('/faculties?limit=5000&page=-3');
    expect(response.status).toBe(200);
    expect(response.body.pagination.limit).toBeLessThanOrEqual(100);
    expect(response.body.pagination.page).toBe(1);
  });

  it('mặc định mỗi trang 10 bản ghi', async () => {
    const response = await admin.get('/students');
    expect(response.status).toBe(200);
    expect(response.body.pagination.limit).toBe(10);
    expect(response.body.data.length).toBeLessThanOrEqual(10);
    expect(response.body.pagination.totalPages).toBe(Math.ceil(response.body.pagination.totalItems / 10));
  });

  it('tìm kiếm tiếng Việt có dấu', async () => {
    const response = await admin.get(`/faculties?search=${encodeURIComponent('Công nghệ')}`);
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
  });
});

describe('Môn học', () => {
  it('số tín chỉ ngoài khoảng 1–10 hoặc lẻ trả 422', async () => {
    const faculty = await prisma.faculty.findUnique({ where: { facultyCode: 'CNTT' } });
    for (const credits of [0, 11, 2.5, -1]) {
      const response = await admin.post('/subjects', { subjectCode: `T${Math.abs(credits * 10)}`, name: 'Môn thử', credits, facultyId: faculty.id });
      expect(response.status, `credits=${credits}`).toBe(422);
    }
  });

  it('khoa không tồn tại trả lỗi 4xx, không phải 500', async () => {
    const response = await admin.post('/subjects', { subjectCode: 'NOFAC', name: 'Môn thử', credits: 3, facultyId: 999999 });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
  });
});

describe('Học kỳ', () => {
  it('ngày kết thúc trước ngày bắt đầu bị chặn', async () => {
    const response = await admin.post('/semesters', { name: 'Học kỳ hè', academicYear: '2026-2027', startDate: '2027-08-01', endDate: '2027-07-01' });
    expect([400, 422]).toContain(response.status);
  });

  it('không thể có 2 học kỳ ACTIVE', async () => {
    const upcoming = await prisma.semester.findFirst({ where: { status: 'UPCOMING' } });
    const response = await admin.patch(`/semesters/${upcoming.id}/status`, { status: 'ACTIVE' });
    expect(response.status).toBe(400);
  });

  it('không chuyển ngược trạng thái CLOSED về ACTIVE', async () => {
    const closed = await prisma.semester.findFirst({ where: { status: 'CLOSED' } });
    expect((await admin.patch(`/semesters/${closed.id}/status`, { status: 'ACTIVE' })).status).toBe(400);
  });

  it('không xóa được học kỳ đang hoạt động', async () => {
    const active = await prisma.semester.findFirst({ where: { status: 'ACTIVE' } });
    expect([400, 409]).toContain((await admin.delete(`/semesters/${active.id}`)).status);
  });

  it('/semesters/current trả học kỳ ACTIVE', async () => {
    const token = await loginAs('student');
    const response = await as(token).get('/semesters/current');
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('ACTIVE');
  });
});

describe('Sinh viên và giảng viên', () => {
  let facultyId;
  let classId;

  beforeAll(async () => {
    const faculty = await prisma.faculty.findUnique({ where: { facultyCode: 'CNTT' } });
    const academicClass = await prisma.academicClass.findFirst({ where: { facultyId: faculty.id } });
    facultyId = faculty.id;
    classId = academicClass.id;
  });

  it('tạo sinh viên tự tạo tài khoản, đăng nhập bằng mã SV và bị bắt đổi mật khẩu', async () => {
    const response = await admin.post('/students', {
      studentCode: 'sv900',
      fullName: 'Nguyễn Thị Kiểm Thử',
      email: 'sv900@sams.edu.vn',
      facultyId,
      classId,
      gender: 'FEMALE',
    });
    expect(response.status).toBe(201);
    const login = await api().post('/api/v1/auth/login').send({ email: 'sv900@sams.edu.vn', password: 'SV900' });
    expect(login.status).toBe(200);
    expect(login.body.data.user.mustChangePassword).toBe(true);
  });

  it('trùng email hoặc mã SV trả 409 và không tạo user mồ côi', async () => {
    const before = await prisma.user.count();
    const response = await admin.post('/students', { studentCode: 'SV901', fullName: 'Trùng Email', email: 'sv900@sams.edu.vn', facultyId, classId });
    expect(response.status).toBe(409);
    const duplicateCode = await admin.post('/students', { studentCode: 'SV900', fullName: 'Trùng Mã', email: 'sv902@sams.edu.vn', facultyId, classId });
    expect(duplicateCode.status).toBe(409);
    expect(await prisma.user.count()).toBe(before);
  });

  it('lớp không thuộc khoa bị chặn', async () => {
    const otherFaculty = await prisma.faculty.findFirst({ where: { NOT: { id: facultyId } } });
    const response = await admin.post('/students', { studentCode: 'SV903', fullName: 'Sai Khoa', email: 'sv903@sams.edu.vn', facultyId: otherFaculty.id, classId });
    expect(response.status).toBe(400);
  });

  it('email sai định dạng trả 422', async () => {
    const response = await admin.post('/students', { studentCode: 'SV904', fullName: 'Sai Email', email: 'khong-phai-email', facultyId, classId });
    expect(response.status).toBe(422);
  });

  it('danh sách SV không chứa mật khẩu và lọc theo trạng thái', async () => {
    const response = await admin.get('/students?status=ACTIVE&limit=100');
    expect(response.status).toBe(200);
    expect(response.body.data.every((student) => student.status === 'ACTIVE')).toBe(true);
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash/);
  });

  it('xóa SV mới chưa có đăng ký thì xóa hẳn cả tài khoản', async () => {
    const student = await prisma.student.findUnique({ where: { studentCode: 'SV900' } });
    expect((await admin.delete(`/students/${student.id}`)).status).toBeLessThan(300);
    expect(await prisma.user.findUnique({ where: { email: 'sv900@sams.edu.vn' } })).toBeNull();
  });
});

describe('Tài khoản', () => {
  it('admin không tự khóa chính mình', async () => {
    const me = await prisma.user.findUnique({ where: { email: 'admin@sams.edu.vn' } });
    expect((await admin.patch(`/users/${me.id}/status`, { isActive: false })).status).toBe(400);
  });

  it('reset mật khẩu đưa về mã SV và bật bắt đổi mật khẩu', async () => {
    const user = await prisma.user.findUnique({ where: { email: 'sv004@sams.edu.vn' } });
    expect((await admin.post(`/users/${user.id}/reset-password`)).status).toBe(200);
    const login = await api().post('/api/v1/auth/login').send({ email: 'sv004@sams.edu.vn', password: 'SV004' });
    expect(login.status).toBe(200);
    expect(login.body.data.user.mustChangePassword).toBe(true);
  });
});

describe('Dashboard', () => {
  it('admin tải được dashboard quản trị', async () => {
    expect((await admin.get('/dashboard/admin')).status).toBe(200);
  });
});
