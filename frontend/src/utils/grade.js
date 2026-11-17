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

const isMissing = (value) => value === null || value === undefined || value === '';

const toHundredths = (value) => Math.round(Number(value) * 100);

export const weightedTotal = (attendanceScore, midtermScore, finalScore) => {
  const weightedThousandths = toHundredths(attendanceScore) * 1 + toHundredths(midtermScore) * 3 + toHundredths(finalScore) * 6;
  return Math.floor((weightedThousandths + 50) / 100) / 10;
};

export const isValidScore = (value) => {
  if (isMissing(value)) return true;
  const number = Number(value);
  return !Number.isNaN(number) && number >= 0 && number <= 10 && Math.round(number * 4) === number * 4;
};

export const calculateScore = ({ attendanceScore, midtermScore, finalScore }) => {
  const values = [attendanceScore, midtermScore, finalScore];
  if (values.some(isMissing) || values.some((value) => !isValidScore(value))) {
    return { totalScore: null, letterGrade: null, isPassed: false };
  }
  const totalScore = weightedTotal(attendanceScore, midtermScore, finalScore);
  const grade = GRADE_SCALE.find((item) => totalScore >= item.min);
  return { totalScore, letterGrade: grade.letter, gradePoint: grade.point, isPassed: totalScore >= 4 };
};

export const letterTone = (letter) => {
  if (!letter) return 'neutral';
  if (letter === 'F') return 'danger';
  if (letter.startsWith('A') || letter.startsWith('B')) return 'success';
  if (letter.startsWith('C')) return 'primary';
  return 'warning';
};

export const WARNING_TONE = { none: 'success', warning: 'warning', danger: 'danger' };

export const WARNING_LABEL = { none: 'Bình thường', warning: 'Cần chú ý', danger: 'Vắng quá 20%' };
