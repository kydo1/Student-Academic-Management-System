const prisma = require('../config/prisma');

const getAdminDashboard = async () => {
  const currentSemester =
    (await prisma.semester.findFirst({ where: { status: 'ACTIVE' } })) ||
    (await prisma.semester.findFirst({ where: { status: 'UPCOMING' }, orderBy: { startDate: 'asc' } }));

  const [activeStudents, totalStudents, totalTeachers, totalFaculties, totalClasses, totalSubjects, lockedAccounts] =
    await Promise.all([
      prisma.student.count({ where: { status: 'ACTIVE' } }),
      prisma.student.count(),
      prisma.teacher.count(),
      prisma.faculty.count(),
      prisma.academicClass.count(),
      prisma.subject.count(),
      prisma.user.count({ where: { isActive: false } }),
    ]);

  let sectionCount = 0;
  let enrollmentCount = 0;
  let studentsRegistered = 0;
  let fullSections = 0;
  let pendingScores = 0;
  let topSections = [];
  if (currentSemester) {
    const semesterFilter = { semesterId: currentSemester.id };
    const registeredInSemester = { status: 'REGISTERED', courseSection: semesterFilter };
    let registeredStudents;
    [sectionCount, enrollmentCount, registeredStudents, pendingScores] = await Promise.all([
      prisma.courseSection.count({ where: semesterFilter }),
      prisma.enrollment.count({ where: registeredInSemester }),
      prisma.enrollment.findMany({ where: registeredInSemester, distinct: ['studentId'], select: { studentId: true } }),
      prisma.enrollment.count({
        where: { ...registeredInSemester, OR: [{ score: null }, { score: { totalScore: null } }] },
      }),
    ]);
    studentsRegistered = registeredStudents.length;
    const sections = await prisma.courseSection.findMany({
      where: semesterFilter,
      include: {
        subject: { select: { subjectCode: true, name: true, credits: true } },
        teacher: { select: { fullName: true } },
        _count: { select: { enrollments: { where: { status: { in: ['REGISTERED', 'COMPLETED'] } } } } },
      },
    });
    fullSections = sections.filter((section) => section._count.enrollments >= section.maxStudents).length;
    topSections = sections
      .map((section) => ({
        id: section.id,
        sectionCode: section.sectionCode,
        subjectCode: section.subject.subjectCode,
        subjectName: section.subject.name,
        credits: section.subject.credits,
        teacherName: section.teacher.fullName,
        maxStudents: section.maxStudents,
        enrolledCount: section._count.enrollments,
      }))
      .sort((a, b) => b.enrolledCount - a.enrolledCount)
      .slice(0, 5);
  }

  const studentsByFaculty = await prisma.faculty.findMany({
    select: { id: true, facultyCode: true, name: true, _count: { select: { students: true, classes: true } } },
    orderBy: { facultyCode: 'asc' },
  });

  return {
    totals: {
      activeStudents,
      totalStudents,
      teachers: totalTeachers,
      faculties: totalFaculties,
      classes: totalClasses,
      subjects: totalSubjects,
      lockedAccounts,
    },
    currentSemester,
    currentSemesterStats: {
      courseSections: sectionCount,
      registeredEnrollments: enrollmentCount,
      studentsRegistered,
      fullSections,
      pendingScores,
    },
    topSections,
    faculties: studentsByFaculty.map((faculty) => ({
      id: faculty.id,
      facultyCode: faculty.facultyCode,
      name: faculty.name,
      students: faculty._count.students,
      classes: faculty._count.classes,
    })),
  };
};

module.exports = { getAdminDashboard };
