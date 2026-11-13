const prisma = require('../config/prisma');
const { getStudentAcademicSummary } = require('./grade.service');
const { getStudentAttendanceSummary } = require('./attendance.service');
const { countEnrolled, sectionInclude } = require('./courseSections.service');
const { round2 } = require('./grade.calculator');

const findCurrentSemester = async () =>
  (await prisma.semester.findFirst({ where: { status: 'ACTIVE' } })) ||
  prisma.semester.findFirst({ orderBy: { startDate: 'desc' } });

const teacherDashboard = async (teacherId) => {
  const semester = await findCurrentSemester();
  const sections = semester
    ? await prisma.courseSection.findMany({
        where: { teacherId, semesterId: semester.id },
        include: sectionInclude,
        orderBy: [{ dayOfWeek: 'asc' }, { startPeriod: 'asc' }],
      })
    : [];
  const sectionIds = sections.map((section) => section.id);
  const counts = await countEnrolled(sectionIds);

  const [sessionCount, enrollments] = await Promise.all([
    prisma.attendanceSession.count({ where: { courseSectionId: { in: sectionIds } } }),
    prisma.enrollment.findMany({
      where: { courseSectionId: { in: sectionIds }, status: { in: ['REGISTERED', 'COMPLETED'] } },
      select: { studentId: true, courseSectionId: true, score: { select: { totalScore: true } } },
    }),
  ]);

  const incompleteSectionIds = new Set(
    enrollments.filter((enrollment) => !enrollment.score || enrollment.score.totalScore === null).map((enrollment) => enrollment.courseSectionId),
  );

  return {
    semester,
    stats: {
      sectionCount: sections.length,
      studentCount: new Set(enrollments.map((enrollment) => enrollment.studentId)).size,
      subjectCount: new Set(sections.map((section) => section.subjectId)).size,
      sessionCount,
      incompleteGradeSections: incompleteSectionIds.size,
    },
    schedule: sections.map((section) => ({
      ...section,
      enrolledCount: counts.get(section.id) || 0,
      hasIncompleteGrades: incompleteSectionIds.has(section.id),
    })),
  };
};

const studentDashboard = async (studentId) => {
  const semester = await findCurrentSemester();
  const [student, currentEnrollments, academic, attendance] = await Promise.all([
    prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        studentCode: true,
        fullName: true,
        status: true,
        academicClass: { select: { classCode: true, name: true } },
        faculty: { select: { name: true } },
      },
    }),
    semester
      ? prisma.enrollment.findMany({
          where: { studentId, status: { in: ['REGISTERED', 'COMPLETED'] }, courseSection: { semesterId: semester.id } },
          include: { courseSection: { include: sectionInclude } },
          orderBy: [{ courseSection: { dayOfWeek: 'asc' } }, { courseSection: { startPeriod: 'asc' } }],
        })
      : [],
    getStudentAcademicSummary(studentId),
    getStudentAttendanceSummary(studentId, semester?.id),
  ]);

  const withSessions = attendance.filter((item) => item.totalSessions > 0);
  const totalSessions = withSessions.reduce((sum, item) => sum + item.totalSessions, 0);
  const weightedAbsence = withSessions.reduce((sum, item) => sum + item.absenceRate * item.totalSessions, 0);
  const attendanceRate = totalSessions === 0 ? null : round2(1 - weightedAbsence / totalSessions);

  return {
    student,
    semester,
    stats: {
      currentSubjectCount: currentEnrollments.length,
      currentCredits: currentEnrollments.reduce((sum, enrollment) => sum + enrollment.courseSection.subject.credits, 0),
      maxCredits: semester?.maxCredits ?? null,
      accumulatedCredits: academic.accumulatedCredits,
      cumulativeGpa: academic.cumulativeGpa,
      classification: academic.classification,
      attendanceRate,
    },
    warnings: attendance
      .filter((item) => item.warningLevel !== 'none')
      .map((item) => ({
        courseSection: item.courseSection,
        absenceRate: item.absenceRate,
        warningLevel: item.warningLevel,
        totalSessions: item.totalSessions,
      })),
    schedule: currentEnrollments.map((enrollment) => enrollment.courseSection),
  };
};

module.exports = { teacherDashboard, studentDashboard };
