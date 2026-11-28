import { api, as, loginAs, prisma, resetDatabase } from '../setup/helpers.mjs';

beforeAll(async () => {
  await resetDatabase();
});

describe('Đăng nhập', () => {
  it.each([
    ['admin@sams.edu.vn', 'Admin@123', 'ADMIN'],
    ['gv001@sams.edu.vn', 'GV001', 'TEACHER'],
    ['sv001@sams.edu.vn', 'SV001', 'STUDENT'],
  ])('%s đăng nhập thành công với vai trò %s', async (email, password, role) => {
    const response = await api().post('/api/v1/auth/login').send({ email, password });
    expect(response.status).toBe(200);
    expect(response.body.data.token).toBeTruthy();
    expect(response.body.data.user.role).toBe(role);
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|password_hash/);
  });

  it('email viết hoa và có khoảng trắng vẫn đăng nhập được', async () => {
    const response = await api().post('/api/v1/auth/login').send({ email: '  SV001@SAMS.EDU.VN ', password: 'SV001' });
    expect(response.status).toBe(200);
  });

  it('sai mật khẩu trả 401 với thông báo tiếng Việt', async () => {
    const response = await api().post('/api/v1/auth/login').send({ email: 'sv001@sams.edu.vn', password: 'sai' });
    expect(response.status).toBe(401);
    expect(response.body.error.message).toMatch(/không chính xác/);
  });

  it('email không tồn tại cũng trả 401, không lộ thông tin', async () => {
    const response = await api().post('/api/v1/auth/login').send({ email: 'khongco@sams.edu.vn', password: 'abcdef' });
    expect(response.status).toBe(401);
  });

  it('thiếu dữ liệu trả 422 kèm chi tiết từng trường', async () => {
    const response = await api().post('/api/v1/auth/login').send({});
    expect(response.status).toBe(422);
    expect(response.body.error.details.map((item) => item.field)).toEqual(expect.arrayContaining(['email', 'password']));
  });

  it('JSON hỏng trả 400 chứ không phải 500', async () => {
    const response = await api().post('/api/v1/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(response.status).toBe(400);
  });

  it('tài khoản bị khóa trả 403', async () => {
    await prisma.user.update({ where: { email: 'sv002@sams.edu.vn' }, data: { isActive: false } });
    const response = await api().post('/api/v1/auth/login').send({ email: 'sv002@sams.edu.vn', password: 'SV002' });
    expect(response.status).toBe(403);
    await prisma.user.update({ where: { email: 'sv002@sams.edu.vn' }, data: { isActive: true } });
  });

  it('token của tài khoản vừa bị khóa không dùng tiếp được', async () => {
    const token = await loginAs('student2');
    await prisma.user.update({ where: { email: 'sv002@sams.edu.vn' }, data: { isActive: false } });
    const response = await as(token).get('/auth/me');
    expect(response.status).toBe(403);
    await prisma.user.update({ where: { email: 'sv002@sams.edu.vn' }, data: { isActive: true } });
  });
});

describe('Token và phân quyền', () => {
  it('không có token trả 401', async () => {
    expect((await api().get('/api/v1/auth/me')).status).toBe(401);
  });

  it('token sai chữ ký trả 401', async () => {
    const response = await api().get('/api/v1/auth/me').set('Authorization', 'Bearer abc.def.ghi');
    expect(response.status).toBe(401);
  });

  it('/auth/me trả đúng hợp đồng hồ sơ sinh viên', async () => {
    const token = await loginAs('student');
    const response = await as(token).get('/auth/me');
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      email: 'sv001@sams.edu.vn',
      role: 'STUDENT',
      displayName: expect.any(String),
      profile: { studentCode: 'SV001', faculty: expect.any(Object), academicClass: expect.any(Object) },
    });
  });

  it.each([
    ['student', '/users'],
    ['student', '/students'],
    ['student', '/dashboard/admin'],
    ['teacher', '/users'],
    ['teacher', '/dashboard/admin'],
  ])('%s gọi %s bị 403', async (role, url) => {
    const token = await loginAs(role);
    expect((await as(token).get(url)).status).toBe(403);
  });

  it('đường dẫn không tồn tại trả 404 tiếng Việt', async () => {
    const response = await api().get('/api/v1/khong-ton-tai');
    expect(response.status).toBe(404);
    expect(response.body.error.message).toMatch(/Không tìm thấy/);
  });
});

describe('Đổi mật khẩu và hồ sơ', () => {
  it('đổi mật khẩu: sai mật khẩu cũ 400, xác nhận không khớp 422, hợp lệ 200', async () => {
    const token = await loginAs('student2');
    const wrongOld = await as(token).patch('/auth/change-password', { currentPassword: 'sai', newPassword: 'MoiMoi1', confirmPassword: 'MoiMoi1' });
    expect(wrongOld.status).toBe(400);
    const mismatch = await as(token).patch('/auth/change-password', { currentPassword: 'SV002', newPassword: 'MoiMoi1', confirmPassword: 'Khac123' });
    expect(mismatch.status).toBe(422);
    const sameAsOld = await as(token).patch('/auth/change-password', { currentPassword: 'SV002', newPassword: 'SV002', confirmPassword: 'SV002' });
    expect([400, 422]).toContain(sameAsOld.status);
    const ok = await as(token).patch('/auth/change-password', { currentPassword: 'SV002', newPassword: 'MoiMoi1', confirmPassword: 'MoiMoi1' });
    expect(ok.status).toBe(200);
    const relogin = await api().post('/api/v1/auth/login').send({ email: 'sv002@sams.edu.vn', password: 'MoiMoi1' });
    expect(relogin.status).toBe(200);
  });

  it('sinh viên chỉ sửa được trường cho phép, không đổi được mã SV hay trạng thái', async () => {
    const token = await loginAs('student');
    const response = await as(token).patch('/auth/profile', { phone: '0900000001', address: 'Hà Nội', studentCode: 'HACK', status: 'GRADUATED' });
    expect(response.status).toBeLessThan(500);
    const student = await prisma.student.findUnique({ where: { studentCode: 'SV001' } });
    expect(student).not.toBeNull();
    expect(student.status).toBe('ACTIVE');
  });

  it('tiếng Việt có dấu được lưu nguyên vẹn', async () => {
    const token = await loginAs('student');
    await as(token).patch('/auth/profile', { address: 'Số 1 Đường Giải Phóng, Hai Bà Trưng' });
    const student = await prisma.student.findUnique({ where: { studentCode: 'SV001' } });
    expect(student.address).toBe('Số 1 Đường Giải Phóng, Hai Bà Trưng');
  });
});
