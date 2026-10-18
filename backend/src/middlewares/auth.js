const jwt = require('jsonwebtoken');
const env = require('../config/env');
const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');

const auth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw AppError.unauthorized();

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw AppError.unauthorized();
    }

    const user = await prisma.user.findUnique({
      where: { id: Number(payload.sub) },
      include: {
        student: { select: { id: true } },
        teacher: { select: { id: true } },
      },
    });
    if (!user) throw AppError.unauthorized();
    if (!user.isActive) throw new AppError(403, 'ACCOUNT_LOCKED', 'Tài khoản của bạn đã bị khóa');

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      studentId: user.student?.id ?? null,
      teacherId: user.teacher?.id ?? null,
      mustChangePassword: user.mustChangePassword,
    };
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = auth;
