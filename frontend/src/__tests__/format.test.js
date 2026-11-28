import { describe, expect, it } from 'vitest';
import { formatDate, formatPercent, formatSchedule, formatScore, toInputDate } from '../utils/format';

describe('Định dạng hiển thị', () => {
  it('ngày theo kiểu Việt Nam', () => {
    expect(formatDate('2026-02-01')).toBe('01/02/2026');
    expect(formatDate(null)).toBe('—');
  });

  it('ngày cho ô input date', () => {
    expect(toInputDate('2026-02-01T00:00:00.000Z')).toBe('2026-02-01');
    expect(toInputDate('')).toBe('');
  });

  it('điểm có số chữ số cố định, 0 vẫn hiển thị', () => {
    expect(formatScore(8)).toBe('8.0');
    expect(formatScore(0)).toBe('0.0');
    expect(formatScore(7.25, 2)).toBe('7.25');
    expect(formatScore(null)).toBe('—');
    expect(formatScore('')).toBe('—');
  });

  it('phần trăm', () => {
    expect(formatPercent(0.125)).toBe('13%');
    expect(formatPercent(0)).toBe('0%');
  });

  it('lịch học', () => {
    expect(formatSchedule({ dayOfWeek: 8, startPeriod: 1, endPeriod: 3 })).toBe('Chủ nhật, tiết 1-3');
    expect(formatSchedule(null)).toBe('—');
  });
});
