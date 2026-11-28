import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const supertest = require('supertest');
const app = require('../../src/app');
const prisma = require('../../src/config/prisma');
const seedBase = require('../../prisma/seeds/base');
const optionalRequire = require('../../src/utils/optionalRequire');
const seedAcademic = optionalRequire(fileURLToPath(new URL('../../prisma/seeds/academic', import.meta.url)));

export const ACCOUNTS = {
  admin: { email: 'admin@sams.edu.vn', password: 'Admin@123' },
  teacher: { email: 'gv001@sams.edu.vn', password: 'GV001' },
  teacher2: { email: 'gv002@sams.edu.vn', password: 'GV002' },
  student: { email: 'sv001@sams.edu.vn', password: 'SV001' },
  student2: { email: 'sv002@sams.edu.vn', password: 'SV002' },
};

export { prisma, app };

export const api = () => supertest(app);

export const resetDatabase = async () => {
  const base = await seedBase(prisma);
  if (seedAcademic) await seedAcademic(prisma, base);
  return base;
};

export const loginAs = async (key) => {
  const response = await api().post('/api/v1/auth/login').send(ACCOUNTS[key]);
  if (response.status !== 200) throw new Error(`Đăng nhập ${key} thất bại: ${response.status} ${JSON.stringify(response.body)}`);
  return response.body.data.token;
};

export const as = (token) => ({
  get: (url) => api().get(`/api/v1${url}`).set('Authorization', `Bearer ${token}`),
  post: (url, body) => api().post(`/api/v1${url}`).set('Authorization', `Bearer ${token}`).send(body),
  put: (url, body) => api().put(`/api/v1${url}`).set('Authorization', `Bearer ${token}`).send(body),
  patch: (url, body) => api().patch(`/api/v1${url}`).set('Authorization', `Bearer ${token}`).send(body),
  delete: (url) => api().delete(`/api/v1${url}`).set('Authorization', `Bearer ${token}`),
});

export const findSection = (code) => prisma.courseSection.findUnique({ where: { sectionCode: code }, include: { subject: true, semester: true } });

export const activeSemester = () => prisma.semester.findFirst({ where: { status: 'ACTIVE' } });
