const prisma = require('../config/prisma');
const { toNumberOrNull } = require('../utils/serialize');
const calculator = require('./grade.calculator');

const lockScoresBySemester = (tx, semesterId) =>
  tx.score.updateMany({
    where: { enrollment: { courseSection: { semesterId: Number(semesterId) } } },
    data: { isLocked: true },
  });

const getStudentAcademicSummary = async (studentId, client = prisma) => {
  const enrollments = await client.enrollment.findMany({
    where: { studentId: Number(studentId), status: { in: ['REGISTERED', 'COMPLETED'] } },
    include: {
      score: true,
      courseSection: { include: { subject: true, semester: true } },
    },
    orderBy: [{ courseSection: { semester: { startDate: 'asc' } } }, { id: 'asc' }],
  });

  const semesterMap = new Map();
  const allItems = [];

  for (const enrollment of enrollments) {
    const { courseSection, score } = enrollment;
    const { semester, subject } = courseSection;
    const item = {
      enrollmentId: enrollment.id,
      courseSection: { id: courseSection.id, sectionCode: courseSection.sectionCode },
      subject: { id: subject.id, subjectCode: subject.subjectCode, name: subject.name, credits: subject.credits },
      attendanceScore: toNumberOrNull(score?.attendanceScore),
      midtermScore: toNumberOrNull(score?.midtermScore),
      finalScore: toNumberOrNull(score?.finalScore),
      totalScore: toNumberOrNull(score?.totalScore),
      letterGrade: score?.letterGrade ?? null,
      gradePoint: toNumberOrNull(score?.gradePoint),
      isPassed: score?.isPassed ?? false,
      isLocked: score?.isLocked ?? false,
      enrollmentStatus: enrollment.status,
    };

    if (!semesterMap.has(semester.id)) {
      semesterMap.set(semester.id, {
        semester: { id: semester.id, name: semester.name, academicYear: semester.academicYear, status: semester.status },
        items: [],
      });
    }
    semesterMap.get(semester.id).items.push(item);
    allItems.push({ ...item, subjectId: subject.id, credits: subject.credits });
  }

  const semesters = [...semesterMap.values()].map((group) => {
    const flat = group.items.map((item) => ({ ...item, credits: item.subject.credits }));
    return {
      ...group,
      gpa: calculator.calculateGpa(flat),
      totalCredits: group.items.reduce((sum, item) => sum + item.subject.credits, 0),
    };
  });

  const { cumulativeGpa, accumulatedCredits } = calculator.calculateCumulative(allItems);

  return {
    semesters,
    cumulativeGpa,
    accumulatedCredits,
    classification: calculator.classify(cumulativeGpa),
  };
};

module.exports = {
  ...calculator,
  lockScoresBySemester,
  getStudentAcademicSummary,
};
