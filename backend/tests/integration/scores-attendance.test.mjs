import { as, loginAs, prisma, resetDatabase } from '../setup/helpers.mjs';

let teacher;
let section;
let otherSection;

beforeAll(async () => {
  await resetDatabase();
  teacher = as(await loginAs('teacher'));
  const teacherProfile = await prisma.teacher.findUnique({ where: { teacherCode: 'GV001' } });
  section = await prisma.courseSection.findFirst({ where: { teacherId: teacherProfile.id, semester: { status: 'ACTIVE' } } });
  otherSection = await prisma.courseSection.findFirst({ where: { teacherId: { not: teacherProfile.id }, semester: { status: 'ACTIVE' } } });
});

const enrollmentsOf = (courseSectionId) =>
  prisma.enrollment.findMany({ where: { courseSectionId, status: 'REGISTERED' }, orderBy: { id: 'asc' } });

describe('Nhập điểm', () => {
  it('giảng viên lưu điểm hàng loạt, server tự tính tổng và điểm chữ', async () => {
    const [first, second] = await enrollmentsOf(section.id);
    const response = await teacher.put(`/course-sections/${section.id}/scores`, {
      items: [
        { enrollmentId: first.id, attendanceScore: 9, midtermScore: 7.5, finalScore: 8 },
        { enrollmentId: second.id, attendanceScore: 2, midtermScore: 3, finalScore: 3.5 },
      ],
    });
    expect(response.status).toBe(200);
    const firstScore = await prisma.score.findUnique({ where: { enrollmentId: first.id } });
    expect(Number(firstScore.totalScore)).toBe(8);
    expect(firstScore.letterGrade).toBe('B+');
    const secondScore = await prisma.score.findUnique({ where: { enrollmentId: second.id } });
    expect(secondScore.isPassed).toBe(false);
    expect(secondScore.letterGrade).toBe('F');
  });

  it('client gửi totalScore giả bị bỏ qua', async () => {
    const [first] = await enrollmentsOf(section.id);
    await teacher.put(`/course-sections/${section.id}/scores`, {
      items: [{ enrollmentId: first.id, attendanceScore: 5, midtermScore: 5, finalScore: 5, totalScore: 10, letterGrade: 'A' }],
    });
    const score = await prisma.score.findUnique({ where: { enrollmentId: first.id } });
    expect(Number(score.totalScore)).toBe(5);
  });

  it('điểm ngoài 0–10 hoặc sai bước 0.25 trả 422', async () => {
    const [first] = await enrollmentsOf(section.id);
    for (const bad of [11, -1, 7.3]) {
      const response = await teacher.put(`/course-sections/${section.id}/scores`, {
        items: [{ enrollmentId: first.id, attendanceScore: bad, midtermScore: 5, finalScore: 5 }],
      });
      expect(response.status, `điểm ${bad}`).toBe(422);
    }
  });

  it('nhập điểm lớp không phụ trách trả 403', async () => {
    const [first] = await enrollmentsOf(otherSection.id);
    const response = await teacher.put(`/course-sections/${otherSection.id}/scores`, {
      items: [{ enrollmentId: first.id, attendanceScore: 5, midtermScore: 5, finalScore: 5 }],
    });
    expect(response.status).toBe(403);
  });

  it('không nhập được điểm cho enrollment của lớp khác qua lớp mình', async () => {
    const [foreign] = await enrollmentsOf(otherSection.id);
    const response = await teacher.put(`/course-sections/${section.id}/scores`, {
      items: [{ enrollmentId: foreign.id, attendanceScore: 10, midtermScore: 10, finalScore: 10 }],
    });
    expect(response.status).toBeGreaterThanOrEqual(400);
    const score = await prisma.score.findUnique({ where: { enrollmentId: foreign.id } });
    expect(score === null || Number(score.totalScore) !== 10 || score.updatedById !== null).toBe(true);
  });

  it('bảng điểm đã khóa thì giảng viên không sửa được', async () => {
    const admin = as(await loginAs('admin'));
    const [first] = await enrollmentsOf(section.id);
    const score = await prisma.score.findUnique({ where: { enrollmentId: first.id } });
    expect((await admin.patch(`/scores/${score.id}/lock`, { isLocked: true })).status).toBe(200);
    const response = await teacher.put(`/course-sections/${section.id}/scores`, {
      items: [{ enrollmentId: first.id, attendanceScore: 6, midtermScore: 6, finalScore: 6 }],
    });
    expect(response.status).toBe(400);
    await admin.patch(`/scores/${score.id}/lock`, { isLocked: false });
  });

  it('sinh viên xem điểm của mình kèm GPA', async () => {
    const student = as(await loginAs('student'));
    const response = await student.get('/scores/me');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveProperty('cumulativeGpa');
    expect(response.body.data).toHaveProperty('semesters');
  });
});

describe('Điểm danh', () => {
  let sessionId;

  it('tạo buổi điểm danh sinh sẵn bản ghi Có mặt cho cả lớp', async () => {
    const response = await teacher.post(`/course-sections/${section.id}/attendance-sessions`, { sessionDate: '2026-03-04', topic: 'Buổi kiểm thử' });
    expect(response.status).toBe(201);
    sessionId = response.body.data.id;
    const records = await prisma.attendanceRecord.findMany({ where: { sessionId } });
    expect(records.length).toBe((await enrollmentsOf(section.id)).length);
    expect(records.every((record) => record.status === 'PRESENT')).toBe(true);
  });

  it('ngày ngoài học kỳ bị chặn', async () => {
    const response = await teacher.post(`/course-sections/${section.id}/attendance-sessions`, { sessionDate: '2020-01-01' });
    expect(response.status).toBe(400);
  });

  it('cập nhật trạng thái và ghi chú', async () => {
    const [first] = await enrollmentsOf(section.id);
    const response = await teacher.put(`/attendance-sessions/${sessionId}/records`, {
      items: [{ studentId: first.studentId, status: 'ABSENT', note: 'Không phép' }],
    });
    expect(response.status).toBe(200);
    const record = await prisma.attendanceRecord.findUnique({ where: { sessionId_studentId: { sessionId, studentId: first.studentId } } });
    expect(record.status).toBe('ABSENT');
  });

  it('không điểm danh được sinh viên ngoài lớp', async () => {
    const outsider = await prisma.student.findFirst({
      where: { enrollments: { none: { courseSectionId: section.id } } },
    });
    const response = await teacher.put(`/attendance-sessions/${sessionId}/records`, {
      items: [{ studentId: outsider.id, status: 'PRESENT' }],
    });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
  });

  it('trạng thái không hợp lệ trả 422', async () => {
    const [first] = await enrollmentsOf(section.id);
    const response = await teacher.put(`/attendance-sessions/${sessionId}/records`, { items: [{ studentId: first.studentId, status: 'NGU' }] });
    expect(response.status).toBe(422);
  });

  it('giảng viên khác không sửa được buổi điểm danh', async () => {
    const other = as(await loginAs('teacher2'));
    const [first] = await enrollmentsOf(section.id);
    const response = await other.put(`/attendance-sessions/${sessionId}/records`, { items: [{ studentId: first.studentId, status: 'PRESENT' }] });
    expect(response.status).toBe(403);
  });

  it('thống kê chuyên cần tính tỷ lệ vắng trong khoảng 0–1', async () => {
    const response = await teacher.get(`/course-sections/${section.id}/attendance-summary`);
    expect(response.status).toBe(200);
    const rows = response.body.data.items || response.body.data.students || response.body.data;
    expect(Array.isArray(rows)).toBe(true);
    for (const row of rows) {
      expect(row.absenceRate).toBeGreaterThanOrEqual(0);
      expect(row.absenceRate).toBeLessThanOrEqual(1);
    }
  });

  it('sinh viên xem lịch sử điểm danh của mình', async () => {
    const student = as(await loginAs('student'));
    const response = await student.get('/attendance/me');
    expect(response.status).toBe(200);
  });
});

describe('Đóng học kỳ', () => {
  it('đóng kỳ: đăng ký thành COMPLETED, điểm bị khóa, giảng viên không sửa được nữa', async () => {
    const admin = as(await loginAs('admin'));
    const semester = await prisma.semester.findFirst({ where: { status: 'ACTIVE' } });
    const response = await admin.patch(`/semesters/${semester.id}/status`, { status: 'CLOSED' });
    expect(response.status).toBe(200);
    const stillRegistered = await prisma.enrollment.count({ where: { status: 'REGISTERED', courseSection: { semesterId: semester.id } } });
    expect(stillRegistered).toBe(0);
    const unlocked = await prisma.score.count({ where: { isLocked: false, enrollment: { courseSection: { semesterId: semester.id } } } });
    expect(unlocked).toBe(0);
    const [first] = await prisma.enrollment.findMany({ where: { courseSectionId: section.id } });
    const save = await teacher.put(`/course-sections/${section.id}/scores`, {
      items: [{ enrollmentId: first.id, attendanceScore: 1, midtermScore: 1, finalScore: 1 }],
    });
    expect(save.status).toBe(400);
    const student = as(await loginAs('student'));
    expect((await student.get('/course-sections/open')).status).toBe(200);
  });
});
