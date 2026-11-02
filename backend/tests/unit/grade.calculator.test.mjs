import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  calculateScore,
  calculateGpa,
  calculateCumulative,
  classify,
  toLetterGrade,
  suggestAttendanceScore,
} = require('../../src/services/grade.calculator');

const QUARTERS = Array.from({ length: 41 }, (_, index) => index);

const expectedTotal = (cc4, gk4, ck4) => {
  const numerator = cc4 + 3 * gk4 + 6 * ck4;
  const tenths = Math.floor((numerator * 10 + 20) / 40);
  return tenths / 10;
};

describe('calculateScore', () => {
  it('tính đúng ví dụ chuẩn 9 / 7.5 / 8', () => {
    expect(calculateScore({ attendanceScore: 9, midtermScore: 7.5, finalScore: 8 })).toEqual({
      totalScore: 8,
      letterGrade: 'B+',
      gradePoint: 3.5,
      isPassed: true,
    });
  });

  it('làm tròn nửa lên đúng với mọi tổ hợp điểm bước 0.25', () => {
    const mismatches = [];
    for (const cc4 of QUARTERS) {
      for (const gk4 of QUARTERS) {
        for (const ck4 of QUARTERS) {
          const actual = calculateScore({ attendanceScore: cc4 / 4, midtermScore: gk4 / 4, finalScore: ck4 / 4 }).totalScore;
          const expected = expectedTotal(cc4, gk4, ck4);
          if (actual !== expected && mismatches.length < 10) mismatches.push({ cc: cc4 / 4, gk: gk4 / 4, ck: ck4 / 4, actual, expected });
        }
      }
    }
    expect(mismatches).toEqual([]);
  });

  it('nhận chuỗi số từ form như số', () => {
    expect(calculateScore({ attendanceScore: '10', midtermScore: '10', finalScore: '10' }).totalScore).toBe(10);
  });

  it('chưa đủ 3 cột thì chưa tổng kết', () => {
    expect(calculateScore({ attendanceScore: 9, midtermScore: '', finalScore: 8 })).toEqual({
      totalScore: null,
      letterGrade: null,
      gradePoint: null,
      isPassed: false,
    });
  });

  it('điểm 0 là điểm hợp lệ, không bị coi là chưa nhập', () => {
    const result = calculateScore({ attendanceScore: 0, midtermScore: 0, finalScore: 0 });
    expect(result.totalScore).toBe(0);
    expect(result.letterGrade).toBe('F');
  });
});

describe('toLetterGrade', () => {
  it.each([
    [10, 'A', 4],
    [8.5, 'A', 4],
    [8.4, 'B+', 3.5],
    [8, 'B+', 3.5],
    [7.9, 'B', 3],
    [7, 'B', 3],
    [6.9, 'C+', 2.5],
    [6.5, 'C+', 2.5],
    [6.4, 'C', 2],
    [5.5, 'C', 2],
    [5.4, 'D+', 1.5],
    [5, 'D+', 1.5],
    [4.9, 'D', 1],
    [4, 'D', 1],
    [3.9, 'F', 0],
    [0, 'F', 0],
  ])('%s điểm quy đổi %s (%s)', (total, letter, point) => {
    expect(toLetterGrade(total)).toEqual({ letterGrade: letter, gradePoint: point });
  });
});

describe('GPA và xếp loại', () => {
  it('GPA có trọng số tín chỉ, làm tròn 2 chữ số', () => {
    expect(calculateGpa([
      { gradePoint: 4, credits: 3 },
      { gradePoint: 3, credits: 2 },
      { gradePoint: 2.5, credits: 4 },
    ])).toBe(3.11);
  });

  it('bỏ qua môn chưa có điểm, không có môn nào thì null', () => {
    expect(calculateGpa([{ gradePoint: null, credits: 3 }])).toBeNull();
    expect(calculateGpa([])).toBeNull();
  });

  it('GPA tích lũy lấy lần học cao nhất, chỉ tính môn đạt', () => {
    const result = calculateCumulative([
      { subjectId: 1, credits: 3, totalScore: 3.5, gradePoint: 0, isPassed: false },
      { subjectId: 1, credits: 3, totalScore: 7.2, gradePoint: 3, isPassed: true },
      { subjectId: 2, credits: 2, totalScore: 9, gradePoint: 4, isPassed: true },
      { subjectId: 3, credits: 4, totalScore: 2, gradePoint: 0, isPassed: false },
    ]);
    expect(result).toEqual({ cumulativeGpa: 3.4, accumulatedCredits: 5 });
  });

  it.each([
    [4, 'Xuất sắc'],
    [3.6, 'Xuất sắc'],
    [3.59, 'Giỏi'],
    [3.2, 'Giỏi'],
    [2.5, 'Khá'],
    [2, 'Trung bình'],
    [1.99, 'Yếu'],
    [0, 'Yếu'],
  ])('GPA %s xếp loại %s', (gpa, label) => {
    expect(classify(gpa)).toBe(label);
  });

  it('gợi ý điểm chuyên cần làm tròn 0.5', () => {
    expect(suggestAttendanceScore(0)).toBe(10);
    expect(suggestAttendanceScore(0.25)).toBe(7.5);
    expect(suggestAttendanceScore(0.13)).toBe(8.5);
    expect(suggestAttendanceScore(1.5)).toBe(0);
  });
});
