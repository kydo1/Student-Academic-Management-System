import { as, loginAs, prisma, resetDatabase } from '../setup/helpers.mjs';

let admin;

beforeAll(async () => {
  await resetDatabase();
  admin = as(await loginAs('admin'));
});

describe('Phân quyền nhóm học vụ', () => {
  it.each([
    ['teacher', '/enrollments'],
    ['admin', '/dashboard/student'],
    ['admin', '/scores/me'],
  ])('%s gọi %s bị 403', async (role, url) => {
    const token = await loginAs(role);
    expect((await as(token).get(url)).status).toBe(403);
  });
});

describe('Ràng buộc dữ liệu học vụ', () => {
  it('xóa môn đã có lớp học phần trả 409', async () => {
    const subject = await prisma.subject.findUnique({ where: { subjectCode: 'IT2004' } });
    expect((await admin.delete(`/subjects/${subject.id}`)).status).toBe(409);
  });

  it('xóa SV đã có đăng ký chỉ khóa tài khoản', async () => {
    const student = await prisma.student.findUnique({ where: { studentCode: 'SV003' } });
    const response = await admin.delete(`/students/${student.id}`);
    expect(response.status).toBeLessThan(300);
    const user = await prisma.user.findUnique({ where: { id: student.userId } });
    expect(user).not.toBeNull();
    expect(user.isActive).toBe(false);
  });
});

describe('Dashboard giảng viên và sinh viên', () => {
  it('giảng viên và sinh viên đều tải được dashboard', async () => {
    expect((await as(await loginAs('teacher')).get('/dashboard/teacher')).status).toBe(200);
    expect((await as(await loginAs('student')).get('/dashboard/student')).status).toBe(200);
  });
});
