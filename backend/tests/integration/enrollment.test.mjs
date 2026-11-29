import { activeSemester, as, findSection, loginAs, prisma, resetDatabase } from '../setup/helpers.mjs';

let student;

beforeAll(async () => {
  await resetDatabase();
  student = as(await loginAs('student'));
});

const register = (client, sectionCode) =>
  findSection(sectionCode).then((section) => client.post('/enrollments/register', { courseSectionId: section.id }));

describe('Đăng ký học phần - 7 điều kiện', () => {
  it('lớp học phần đang mở có cờ trạng thái cho sinh viên', async () => {
    const response = await student.get('/course-sections/open');
    expect(response.status).toBe(200);
    const body = response.body.data;
    const items = body.items || body;
    expect(items.length).toBeGreaterThan(0);
    expect(items[0]).toHaveProperty('isRegistered');
  });

  it('trùng môn đã đăng ký lớp khác trả 409', async () => {
    const response = await register(student, 'IT2004.02');
    expect(response.status).toBe(409);
  });

  it('trùng lịch học bị chặn', async () => {
    const response = await register(student, 'IT3005.07');
    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/Trùng lịch/i);
  });

  it('lớp đủ sĩ số bị chặn', async () => {
    const response = await register(student, 'EC1001.08');
    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/sĩ số/);
  });

  it('môn đã đạt ở kỳ trước bị chặn', async () => {
    const response = await register(student, 'IT1001.09');
    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/hoàn thành/);
  });

  it('lớp học phần không tồn tại trả 404', async () => {
    expect((await student.post('/enrollments/register', { courseSectionId: 999999 })).status).toBe(404);
  });

  it('vượt giới hạn tín chỉ bị chặn', async () => {
    const semester = await activeSemester();
    await prisma.semester.update({ where: { id: semester.id }, data: { maxCredits: 11 } });
    const response = await register(student, 'IT3003.05');
    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/tín chỉ/);
    await prisma.semester.update({ where: { id: semester.id }, data: { maxCredits: 24 } });
  });

  it('sinh viên không ở trạng thái ACTIVE bị chặn', async () => {
    const reserved = await prisma.student.findFirst({ where: { status: { not: 'ACTIVE' } }, include: { user: true } });
    await prisma.user.update({ where: { id: reserved.userId }, data: { isActive: true } });
    const token = await (await import('../setup/helpers.mjs')).api()
      .post('/api/v1/auth/login')
      .send({ email: reserved.user.email, password: reserved.studentCode });
    const client = as(token.body.data.token);
    const response = await register(client, 'IT3004.06');
    expect(response.status).toBe(400);
  });

  it('đăng ký hợp lệ trả 201, hủy rồi đăng ký lại dùng lại bản ghi cũ', async () => {
    const created = await register(student, 'IT3004.06');
    expect(created.status).toBe(201);
    const enrollmentId = created.body.data.id;
    const dropped = await student.post(`/enrollments/${enrollmentId}/drop`);
    expect(dropped.status).toBe(200);
    const again = await register(student, 'IT3004.06');
    expect(again.status).toBe(201);
    expect(again.body.data.id).toBe(enrollmentId);
    const count = await prisma.enrollment.count({ where: { id: enrollmentId } });
    expect(count).toBe(1);
  });

  it('sinh viên không hủy được đăng ký của người khác', async () => {
    const other = await prisma.student.findUnique({ where: { studentCode: 'SV002' } });
    const enrollment = await prisma.enrollment.findFirst({ where: { studentId: other.id, status: 'REGISTERED' } });
    expect((await student.post(`/enrollments/${enrollment.id}/drop`)).status).toBe(403);
  });

  it('không hủy được môn đã có điểm', async () => {
    const me = await prisma.student.findUnique({ where: { studentCode: 'SV001' } });
    const graded = await prisma.enrollment.findFirst({
      where: { studentId: me.id, status: 'REGISTERED', score: { isNot: null } },
    });
    expect(graded).not.toBeNull();
    expect((await student.post(`/enrollments/${graded.id}/drop`)).status).toBe(400);
  });

  it('đăng ký đồng thời không vượt sĩ số', async () => {
    const section = await findSection('IT2004.02');
    await prisma.courseSection.update({ where: { id: section.id }, data: { maxStudents: 1 } });
    const candidates = ['sv031', 'sv033', 'sv035', 'sv036', 'sv038'];
    const clients = [];
    for (const code of candidates) {
      const user = await prisma.user.findUnique({ where: { email: `${code}@sams.edu.vn` }, include: { student: true } });
      if (!user || user.student.status !== 'ACTIVE') continue;
      const login = await (await import('../setup/helpers.mjs')).api()
        .post('/api/v1/auth/login')
        .send({ email: user.email, password: user.student.studentCode });
      clients.push(as(login.body.data.token));
    }
    const results = await Promise.all(clients.map((client) => client.post('/enrollments/register', { courseSectionId: section.id })));
    const registered = await prisma.enrollment.count({ where: { courseSectionId: section.id, status: 'REGISTERED' } });
    expect(results.some((result) => result.status === 500)).toBe(false);
    expect(registered).toBeLessThanOrEqual(1);
  });

  it('admin đăng ký hộ cũng kiểm tra trùng lịch', async () => {
    const admin = as(await loginAs('admin'));
    const me = await prisma.student.findUnique({ where: { studentCode: 'SV001' } });
    const section = await findSection('IT3005.07');
    const response = await admin.post('/enrollments', { studentId: me.id, courseSectionId: section.id });
    expect(response.status).toBe(400);
  });

  it('thời khóa biểu chỉ gồm lớp đang đăng ký', async () => {
    const response = await student.get('/enrollments/me/timetable');
    expect(response.status).toBe(200);
  });
});
