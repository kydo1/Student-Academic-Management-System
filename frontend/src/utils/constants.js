export const ROLE_LABELS = {
  ADMIN: 'Quản trị viên',
  TEACHER: 'Giảng viên',
  STUDENT: 'Sinh viên',
};

export const ROLE_HOME = {
  ADMIN: '/admin',
  TEACHER: '/giang-vien',
  STUDENT: '/sinh-vien',
};

export const GENDER_LABELS = { MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác' };

export const STUDENT_STATUS = {
  ACTIVE: { label: 'Đang học', tone: 'success' },
  SUSPENDED: { label: 'Đình chỉ', tone: 'danger' },
  RESERVED: { label: 'Bảo lưu', tone: 'warning' },
  GRADUATED: { label: 'Đã tốt nghiệp', tone: 'info' },
  DROPPED_OUT: { label: 'Thôi học', tone: 'neutral' },
};

export const SEMESTER_STATUS = {
  UPCOMING: { label: 'Sắp diễn ra', tone: 'warning' },
  ACTIVE: { label: 'Đang hoạt động', tone: 'success' },
  CLOSED: { label: 'Đã kết thúc', tone: 'neutral' },
};

export const SECTION_STATUS = {
  OPEN: { label: 'Đang mở', tone: 'success' },
  CLOSED: { label: 'Đã đóng', tone: 'neutral' },
};

export const ENROLLMENT_STATUS = {
  REGISTERED: { label: 'Đã đăng ký', tone: 'success' },
  DROPPED: { label: 'Đã hủy', tone: 'danger' },
  COMPLETED: { label: 'Hoàn thành', tone: 'info' },
};

export const ATTENDANCE_STATUS = {
  PRESENT: { label: 'Có mặt', tone: 'success' },
  ABSENT: { label: 'Vắng', tone: 'danger' },
  LATE: { label: 'Đi muộn', tone: 'warning' },
  EXCUSED: { label: 'Có phép', tone: 'info' },
};

export const DAY_OF_WEEK_LABELS = {
  2: 'Thứ 2',
  3: 'Thứ 3',
  4: 'Thứ 4',
  5: 'Thứ 5',
  6: 'Thứ 6',
  7: 'Thứ 7',
  8: 'Chủ nhật',
};

export const toOptions = (map) => Object.entries(map).map(([value, item]) => ({ value, label: typeof item === 'string' ? item : item.label }));
