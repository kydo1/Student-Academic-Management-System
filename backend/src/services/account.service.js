const bcrypt = require('bcryptjs');

const PASSWORD_SALT_ROUNDS = 10;

const hashPassword = (plain) => bcrypt.hash(plain, PASSWORD_SALT_ROUNDS);

const comparePassword = (plain, hash) => bcrypt.compare(plain, hash);

const facultySelect = { id: true, facultyCode: true, name: true };

const userInclude = {
  student: {
    include: {
      faculty: { select: facultySelect },
      academicClass: { select: { id: true, classCode: true, name: true, academicYear: true } },
    },
  },
  teacher: { include: { faculty: { select: facultySelect } } },
};

const pickStudentProfile = (student) => ({
  id: student.id,
  studentCode: student.studentCode,
  fullName: student.fullName,
  phone: student.phone,
  dob: student.dob,
  gender: student.gender,
  address: student.address,
  status: student.status,
  faculty: student.faculty,
  academicClass: student.academicClass,
});

const pickTeacherProfile = (teacher) => ({
  id: teacher.id,
  teacherCode: teacher.teacherCode,
  fullName: teacher.fullName,
  phone: teacher.phone,
  specialization: teacher.specialization,
  academicTitle: teacher.academicTitle,
  faculty: teacher.faculty,
});

const toAuthUser = (user) => {
  let profile = null;
  if (user.role === 'STUDENT' && user.student) profile = pickStudentProfile(user.student);
  if (user.role === 'TEACHER' && user.teacher) profile = pickTeacherProfile(user.teacher);
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    lastLoginAt: user.lastLoginAt,
    displayName: profile?.fullName || 'Quản trị viên',
    profile,
  };
};

module.exports = { hashPassword, comparePassword, userInclude, toAuthUser };
