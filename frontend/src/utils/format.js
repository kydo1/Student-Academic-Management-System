import dayjs from 'dayjs';
import { DAY_OF_WEEK_LABELS } from './constants';

export const formatDate = (value) => (value ? dayjs(value).format('DD/MM/YYYY') : '—');

export const formatDateTime = (value) => (value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '—');

export const toInputDate = (value) => (value ? dayjs(value).format('YYYY-MM-DD') : '');

export const formatScore = (value, digits = 1) =>
  value === null || value === undefined || value === '' ? '—' : Number(value).toFixed(digits);

export const formatPercent = (value, digits = 0) =>
  value === null || value === undefined ? '—' : `${(Number(value) * 100).toFixed(digits)}%`;

export const formatSchedule = (section) =>
  section ? `${DAY_OF_WEEK_LABELS[section.dayOfWeek] || ''}, tiết ${section.startPeriod}-${section.endPeriod}` : '—';
