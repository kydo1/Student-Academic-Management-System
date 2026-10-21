const express = require('express');
const rateLimit = require('express-rate-limit');
const auth = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const controller = require('../controllers/auth.controller');
const { loginSchema, changePasswordSchema, updateProfileSchema } = require('../validators/auth.schema');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.LOGIN_RATE_LIMIT) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (req, res) =>
    res.status(429).json({
      success: false,
      error: { code: 'TOO_MANY_REQUESTS', message: 'Bạn đăng nhập sai quá nhiều lần, vui lòng thử lại sau 15 phút' },
    }),
});

router.post('/login', loginLimiter, validate(loginSchema), controller.login);
router.get('/me', auth, controller.me);
router.patch('/change-password', auth, validate(changePasswordSchema), controller.changePassword);
router.patch('/profile', auth, validate(updateProfileSchema), controller.updateProfile);

module.exports = router;
