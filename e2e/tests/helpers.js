const path = require('path');
const { expect } = require('@playwright/test');

const SCREENSHOT_DIR = path.resolve(__dirname, '..', '..', 'screenshots');

const ACCOUNTS = {
  ADMIN: { email: 'admin@sams.edu.vn', password: 'Admin@123', home: '/admin' },
  TEACHER: { email: 'gv001@sams.edu.vn', password: 'GV001', home: '/giang-vien' },
  STUDENT: { email: 'sv001@sams.edu.vn', password: 'SV001', home: '/sinh-vien' },
};

const login = async (page, role) => {
  const account = ACCOUNTS[role];
  await page.goto('/login');
  await page.getByLabel(/email/i).fill(account.email);
  await page.getByLabel(/mật khẩu/i).first().fill(account.password);
  await page.getByRole('button', { name: /đăng nhập/i }).click();
  await page.waitForURL(`**${account.home}`);
};

const capture = async (page, fileName) => {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, fileName), fullPage: true });
};

const visit = async (page, url, heading, fileName) => {
  await page.goto(url);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(heading);
  await capture(page, fileName);
};

const API = process.env.E2E_API_URL || 'http://localhost:5000/api/v1';

const apiToken = async (request, role) => {
  const response = await request.post(`${API}/auth/login`, {
    data: { email: ACCOUNTS[role].email, password: ACCOUNTS[role].password },
  });
  return (await response.json()).data.token;
};

const apiGet = async (request, token, url) => {
  const response = await request.get(`${API}${url}`, { headers: { Authorization: `Bearer ${token}` } });
  return (await response.json()).data;
};

const checkPage = async (page, url, fileName) => {
  await page.goto(url);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('Không thể tải dữ liệu')).toHaveCount(0);
  await expect(page.getByText('Đã xảy ra lỗi hệ thống')).toHaveCount(0);
  await capture(page, fileName);
};

module.exports = { ACCOUNTS, login, capture, visit, apiToken, apiGet, checkPage };
