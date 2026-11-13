const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { toDateOnly } = require('../utils/date');
const { getSectionWithAccess } = require('./sectionAccess.service');
const { suggestAttendanceScore, round2 } = require('./grade.calculator');

const DANGER_THRESHOLD = 0.2;
const WARNING_THRESHOLD = 0.1;

const computeRates = (statuses) => {
  const counts = { present: 0, absent: 0, late: 0, excused: 0 };
  for (const status of statuses) counts[status.toLowerCase()] += 1;
  const totalSessions = statuses.length;
  const absenceRate = totalSessions === 0 ? 0 : round2((counts.absent + 0.5 * counts.late) / totalSessions);
  let warningLevel = 'none';
  if (absenceRate > DANGER_THRESHOLD) warningLevel = 'danger';
  else if (absenceRate >= WARNING_THRESHOLD) warningLevel = 'warning';
  return { totalSessions, ...counts, absenceRate, warningLevel };
};

const getStudentAttendanceSummary = async (studentId, semesterId) => {
  const enrollments = await prisma.enrollment.findMany({
    where: {
      studentId: Number(studentId),
      status: { in: ['REGISTERED', 'COMPLETED'] },
      ...(semesterId ? { courseSection: { semesterId: Number(semesterId) } } : {}),
    },
    include: {
      courseSection: {
        include: {
          subject: { select: { id: true, subjectCode: true, name: true } },
          semester: { select: { id: true, name: true, academicYear: true, startDate: true } },
          attendanceSessions: {
            orderBy: [{ sessionDate: 'asc' }, { sessionNo: 'asc' }],
            include: { records: { where: { studentId: Number(studentId) } } },
          },
        },
      },
    },
    orderBy: [{ courseSection: { semester: { startDate: 'desc' } } }, { id: 'asc' }],
  });

  return enrollments.map(({ courseSection }) => {
    const records = courseSection.attendanceSessions
      .filter((session) => session.records.length > 0)
      .map((session) => ({
        sessionId: session.id,
        sessionDate: session.sessionDate,
        sessionNo: session.sessionNo,
        topic: session.topic,
        status: session.records[0].status,
        note: session.records[0].note,
      }));
    return {
      courseSection: {
        id: courseSection.id,
        sectionCode: courseSection.sectionCode,
        subject: courseSection.subject,
        semester: {
          id: courseSection.semester.id,
          name: courseSection.semester.name,
          academicYear: courseSection.semester.academicYear,
        },
      },
      ...computeRates(records.map((record) => record.status)),
      records,
    };
  });
};

const getRegisteredStudents = (client, courseSectionId) =>
  client.enrollment.findMany({
    where: { courseSectionId: Number(courseSectionId), status: { in: ['REGISTERED', 'COMPLETED'] } },
    include: { student: { select: { id: true, studentCode: true, fullName: true } } },
    orderBy: { student: { studentCode: 'asc' } },
  });

const listSessions = async (sectionId, user) => {
  const section = await getSectionWithAccess(sectionId, user);
  const [sessions, enrolledCount] = await Promise.all([
    prisma.attendanceSession.findMany({
      where: { courseSectionId: section.id },
      orderBy: [{ sessionDate: 'desc' }, { sessionNo: 'desc' }],
      include: { records: { select: { status: true } } },
    }),
    prisma.enrollment.count({ where: { courseSectionId: section.id, status: { in: ['REGISTERED', 'COMPLETED'] } } }),
  ]);
  return {
    courseSection: section,
    enrolledCount,
    sessions: sessions.map(({ records, ...session }) => ({ ...session, ...computeRates(records.map((record) => record.status)) })),
  };
};

const createSession = async (sectionId, user, { sessionDate, topic }) => {
  const section = await getSectionWithAccess(sectionId, user, { requireOwner: true, requireEditable: true });
  const date = toDateOnly(sessionDate);
  if (date < section.semester.startDate || date > section.semester.endDate) {
    throw AppError.badRequest('Ngày điểm danh phải nằm trong thời gian của học kỳ');
  }

  return prisma.$transaction(async (tx) => {
    const last = await tx.attendanceSession.findFirst({
      where: { courseSectionId: section.id, sessionDate: date },
      orderBy: { sessionNo: 'desc' },
    });
    const session = await tx.attendanceSession.create({
      data: {
        courseSectionId: section.id,
        sessionDate: date,
        sessionNo: (last?.sessionNo || 0) + 1,
        topic: topic || '',
        createdById: user.teacherId,
      },
    });
    const enrollments = await getRegisteredStudents(tx, section.id);
    if (enrollments.length > 0) {
      await tx.attendanceRecord.createMany({
        data: enrollments.map((enrollment) => ({ sessionId: session.id, studentId: enrollment.studentId, status: 'PRESENT' })),
      });
    }
    return session;
  });
};

const getSessionWithAccess = async (sessionId, user, options = {}) => {
  const session = await prisma.attendanceSession.findUnique({ where: { id: Number(sessionId) } });
  if (!session) throw AppError.notFound('Không tìm thấy buổi điểm danh');
  const section = await getSectionWithAccess(session.courseSectionId, user, options);
  return { session, section };
};

const getSessionDetail = async (sessionId, user) => {
  const { session, section } = await getSessionWithAccess(sessionId, user);
  const [enrollments, records] = await Promise.all([
    getRegisteredStudents(prisma, section.id),
    prisma.attendanceRecord.findMany({ where: { sessionId: session.id } }),
  ]);
  const recordByStudent = new Map(records.map((record) => [record.studentId, record]));
  return {
    session,
    courseSection: section,
    isEditable: section.semester.status !== 'CLOSED' && user.role === 'TEACHER',
    records: enrollments.map(({ student }) => ({
      student,
      recordId: recordByStudent.get(student.id)?.id ?? null,
      status: recordByStudent.get(student.id)?.status ?? 'PRESENT',
      note: recordByStudent.get(student.id)?.note ?? '',
    })),
  };
};

const saveRecords = async (sessionId, user, items) => {
  const { session, section } = await getSessionWithAccess(sessionId, user, { requireOwner: true, requireEditable: true });
  const enrollments = await getRegisteredStudents(prisma, section.id);
  const allowedIds = new Set(enrollments.map((enrollment) => enrollment.studentId));
  const invalid = items.find((item) => !allowedIds.has(item.studentId));
  if (invalid) throw AppError.badRequest(`Sinh viên (ID ${invalid.studentId}) không thuộc lớp học phần này`);

  await prisma.$transaction(
    items.map((item) =>
      prisma.attendanceRecord.upsert({
        where: { sessionId_studentId: { sessionId: session.id, studentId: item.studentId } },
        create: { sessionId: session.id, studentId: item.studentId, status: item.status, note: item.note || '' },
        update: { status: item.status, note: item.note || '' },
      }),
    ),
  );
  return getSessionDetail(session.id, user);
};

const deleteSession = async (sessionId, user) => {
  const { session } = await getSessionWithAccess(sessionId, user, { requireOwner: true, requireEditable: true });
  await prisma.attendanceSession.delete({ where: { id: session.id } });
};

const getSectionSummary = async (sectionId, user) => {
  const section = await getSectionWithAccess(sectionId, user);
  const [enrollments, sessions] = await Promise.all([
    getRegisteredStudents(prisma, section.id),
    prisma.attendanceSession.findMany({
      where: { courseSectionId: section.id },
      include: { records: { select: { studentId: true, status: true } } },
    }),
  ]);
  const statusesByStudent = new Map();
  for (const session of sessions) {
    for (const record of session.records) {
      if (!statusesByStudent.has(record.studentId)) statusesByStudent.set(record.studentId, []);
      statusesByStudent.get(record.studentId).push(record.status);
    }
  }
  const students = enrollments.map(({ id: enrollmentId, student }) => {
    const rates = computeRates(statusesByStudent.get(student.id) || []);
    return {
      enrollmentId,
      student,
      ...rates,
      suggestedAttendanceScore: rates.totalSessions === 0 ? null : suggestAttendanceScore(rates.absenceRate),
    };
  });
  return {
    courseSection: section,
    totalSessions: sessions.length,
    students,
    warningCount: students.filter((item) => item.warningLevel === 'danger').length,
  };
};

module.exports = {
  computeRates,
  getStudentAttendanceSummary,
  listSessions,
  createSession,
  getSessionDetail,
  saveRecords,
  deleteSession,
  getSectionSummary,
};
