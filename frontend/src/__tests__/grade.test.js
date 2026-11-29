import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { calculateScore, isValidScore, letterTone } from '../utils/grade';

const require = createRequire(import.meta.url);
const backendCalculator = require('../../../backend/src/services/grade.calculator.js');

const QUARTERS = Array.from({ length: 41 }, (_, index) => index / 4);

describe('Tính điểm phía giao diện', () => {
  it('khớp hoàn toàn với backend cho mọi tổ hợp điểm bước 0.25', () => {
    const mismatches = [];
    for (const cc of QUARTERS) {
      for (const gk of QUARTERS) {
        for (const ck of QUARTERS) {
          const client = calculateScore({ attendanceScore: cc, midtermScore: gk, finalScore: ck });
          const server = backendCalculator.calculateScore({ attendanceScore: cc, midtermScore: gk, finalScore: ck });
          if (
            (client.totalScore !== server.totalScore || client.letterGrade !== server.letterGrade || client.isPassed !== server.isPassed) &&
            mismatches.length < 5
          ) {
            mismatches.push({ cc, gk, ck, client, server });
          }
        }
      }
    }
    expect(mismatches).toEqual([]);
  });

  it('ranh giới qua môn 3.95 làm tròn thành 4.0 và đạt', () => {
    const result = calculateScore({ attendanceScore: 5, midtermScore: 4.5, finalScore: 3.5 });
    expect(result.totalScore).toBe(4);
    expect(result.isPassed).toBe(true);
  });

  it('nhận giá trị chuỗi từ ô nhập', () => {
    expect(calculateScore({ attendanceScore: '9', midtermScore: '7.5', finalScore: '8' }).totalScore).toBe(8);
  });

  it('thiếu cột hoặc sai định dạng thì chưa tổng kết', () => {
    expect(calculateScore({ attendanceScore: '', midtermScore: 7, finalScore: 8 }).totalScore).toBeNull();
    expect(calculateScore({ attendanceScore: 11, midtermScore: 7, finalScore: 8 }).totalScore).toBeNull();
  });
});

describe('Kiểm tra ô điểm', () => {
  it.each([
    ['', true],
    [null, true],
    [0, true],
    [10, true],
    [7.25, true],
    ['8.5', true],
    [7.3, false],
    [-0.25, false],
    [10.25, false],
    ['abc', false],
  ])('%s hợp lệ = %s', (value, expected) => {
    expect(isValidScore(value)).toBe(expected);
  });

  it('màu điểm chữ', () => {
    expect(letterTone('F')).toBe('danger');
    expect(letterTone('A')).toBe('success');
    expect(letterTone(null)).toBe('neutral');
  });
});
