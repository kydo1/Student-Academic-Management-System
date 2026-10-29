const ATTENDANCE_WEIGHT = 0.1;
const MIDTERM_WEIGHT = 0.3;
const FINAL_WEIGHT = 0.6;
const PASS_THRESHOLD = 4.0;

const GRADE_SCALE = [
  { min: 8.5, letter: 'A', point: 4.0 },
  { min: 8.0, letter: 'B+', point: 3.5 },
  { min: 7.0, letter: 'B', point: 3.0 },
  { min: 6.5, letter: 'C+', point: 2.5 },
  { min: 5.5, letter: 'C', point: 2.0 },
  { min: 5.0, letter: 'D+', point: 1.5 },
  { min: 4.0, letter: 'D', point: 1.0 },
  { min: 0, letter: 'F', point: 0.0 },
];

const CLASSIFICATIONS = [
  { min: 3.6, label: 'Xuất sắc' },
  { min: 3.2, label: 'Giỏi' },
  { min: 2.5, label: 'Khá' },
  { min: 2.0, label: 'Trung bình' },
  { min: 0, label: 'Yếu' },
];

const roundTo = (value, digits) => {
  const factor = 10 ** digits;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
};

const round1 = (value) => roundTo(value, 1);
const round2 = (value) => roundTo(value, 2);

const isMissing = (value) => value === null || value === undefined || value === '';

const toHundredths = (value) => Math.round(Number(value) * 100);

const weightedTotal = (attendanceScore, midtermScore, finalScore) => {
  const weightedThousandths =
    toHundredths(attendanceScore) * ATTENDANCE_WEIGHT * 10 +
    toHundredths(midtermScore) * MIDTERM_WEIGHT * 10 +
    toHundredths(finalScore) * FINAL_WEIGHT * 10;
  return Math.floor((Math.round(weightedThousandths) + 50) / 100) / 10;
};

const toLetterGrade = (totalScore) => {
  const grade = GRADE_SCALE.find((item) => totalScore >= item.min) || GRADE_SCALE[GRADE_SCALE.length - 1];
  return { letterGrade: grade.letter, gradePoint: grade.point };
};

const calculateScore = ({ attendanceScore, midtermScore, finalScore } = {}) => {
  if ([attendanceScore, midtermScore, finalScore].some(isMissing)) {
    return { totalScore: null, letterGrade: null, gradePoint: null, isPassed: false };
  }
  const totalScore = weightedTotal(attendanceScore, midtermScore, finalScore);
  const { letterGrade, gradePoint } = toLetterGrade(totalScore);
  return { totalScore, letterGrade, gradePoint, isPassed: totalScore >= PASS_THRESHOLD };
};

const calculateGpa = (items) => {
  const graded = items.filter((item) => item.gradePoint !== null && item.gradePoint !== undefined);
  const totalCredits = graded.reduce((sum, item) => sum + item.credits, 0);
  if (totalCredits === 0) return null;
  const weighted = graded.reduce((sum, item) => sum + Number(item.gradePoint) * item.credits, 0);
  return round2(weighted / totalCredits);
};

const calculateCumulative = (items) => {
  const bestBySubject = new Map();
  for (const item of items) {
    if (item.totalScore === null || item.totalScore === undefined) continue;
    const current = bestBySubject.get(item.subjectId);
    if (!current || Number(item.totalScore) > Number(current.totalScore)) bestBySubject.set(item.subjectId, item);
  }
  const passed = [...bestBySubject.values()].filter((item) => item.isPassed);
  const accumulatedCredits = passed.reduce((sum, item) => sum + item.credits, 0);
  return { cumulativeGpa: calculateGpa(passed), accumulatedCredits };
};

const classify = (gpa) => {
  if (gpa === null || gpa === undefined) return null;
  return CLASSIFICATIONS.find((item) => gpa >= item.min).label;
};

const suggestAttendanceScore = (absenceRate) => {
  const raw = 10 * (1 - Math.min(1, Math.max(0, absenceRate)));
  return Math.round(raw * 2) / 2;
};

module.exports = {
  GRADE_SCALE,
  PASS_THRESHOLD,
  round1,
  round2,
  toLetterGrade,
  calculateScore,
  calculateGpa,
  calculateCumulative,
  classify,
  suggestAttendanceScore,
};
