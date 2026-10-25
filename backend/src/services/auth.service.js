const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { toDateOnly } = require('../utils/date');
const { hashPassword, comparePassword, userInclude, toAuthUser } = require('./account.service');

const findUserWithProfile = (id) => prisma.user.findUnique({ where: { id }, include: userInclude });

const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() }, include: userInclude });
  if (!user || !(await comparePassword(password, user.passwordHash))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác');
  }
  if (!user.isActive) throw new AppError(403, 'ACCOUNT_LOCKED', 'Tài khoản của bạn đã bị khóa');

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    include: userInclude,
  });
  const token = jwt.sign({ sub: String(user.id), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  return { token, user: toAuthUser(updated) };
};

const getMe = async (userId) => {
  const user = await findUserWithProfile(userId);
  if (!user) throw AppError.unauthorized();
  return toAuthUser(user);
};

const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw AppError.unauthorized();
  if (!(await comparePassword(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'WRONG_PASSWORD', 'Mật khẩu hiện tại không đúng');
  }
  if (currentPassword === newPassword) {
    throw new AppError(400, 'SAME_PASSWORD', 'Mật khẩu mới phải khác mật khẩu hiện tại');
  }
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(newPassword), mustChangePassword: false },
  });
  return getMe(userId);
};

const updateProfile = async (authUser, data) => {
  if (authUser.role === 'STUDENT') {
    const payload = {};
    if (data.phone !== undefined) payload.phone = data.phone;
    if (data.address !== undefined) payload.address = data.address;
    if (data.dob !== undefined) payload.dob = data.dob ? toDateOnly(data.dob) : null;
    await prisma.student.update({ where: { userId: authUser.id }, data: payload });
  } else if (authUser.role === 'TEACHER') {
    const payload = {};
    if (data.phone !== undefined) payload.phone = data.phone;
    if (data.specialization !== undefined) payload.specialization = data.specialization;
    await prisma.teacher.update({ where: { userId: authUser.id }, data: payload });
  } else {
    throw AppError.badRequest('Tài khoản quản trị không có hồ sơ cá nhân để cập nhật');
  }
  return getMe(authUser.id);
};

module.exports = { login, getMe, changePassword, updateProfile };
