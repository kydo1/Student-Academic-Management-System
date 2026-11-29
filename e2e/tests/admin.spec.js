const { test, expect } = require('@playwright/test');
const { login, capture, apiToken, apiGet, checkPage } = require('./helpers');

const expectPagedTen = async (scope) => {
  await expect(scope.getByText(/Hiển thị 1–10 trên tổng \d+/).first()).toBeVisible();
  await expect(scope.getByRole('button', { name: 'Trang sau' }).first()).toBeEnabled();
};

test.describe('Đăng nhập', () => {
  test('trang đăng nhập hiển thị và báo lỗi sai mật khẩu', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /đăng nhập/i })).toBeVisible();
    await capture(page, '01-dang-nhap.png');
    await page.getByLabel(/email/i).fill('admin@sams.edu.vn');
    await page.getByLabel(/mật khẩu/i).first().fill('sai-mat-khau');
    await page.getByRole('button', { name: /đăng nhập/i }).click();
    await expect(page.getByText(/không chính xác/i).first()).toBeVisible();
  });

  test('chưa đăng nhập bị chuyển về trang đăng nhập', async ({ page }) => {
    await page.goto('/admin/sinh-vien');
    await page.waitForURL('**/login');
  });

  test('sinh viên vào trang admin bị chặn 403', async ({ page }) => {
    await login(page, 'STUDENT');
    await page.goto('/admin');
    await expect(page.getByText('403')).toBeVisible();
  });
});

test.describe('Quản trị viên', () => {
  test('các trang quản trị', async ({ page, request }) => {
    const token = await apiToken(request, 'ADMIN');
    const classes = await apiGet(request, token, '/classes?limit=1');
    const students = await apiGet(request, token, '/students?limit=1');
    await login(page, 'ADMIN');
    const pages = [
      ['/admin', '02-admin-tong-quan.png'],
      ['/admin/khoa', '03-admin-khoa.png'],
      ['/admin/lop', '04-admin-lop.png'],
      [`/admin/lop/${classes[0].id}`, '05-admin-chi-tiet-lop.png'],
      ['/admin/mon-hoc', '06-admin-mon-hoc.png'],
      ['/admin/hoc-ky', '07-admin-hoc-ky.png'],
      ['/admin/lop-hoc-phan', '08-admin-lop-hoc-phan.png'],
      ['/admin/sinh-vien', '09-admin-sinh-vien.png'],
      [`/admin/sinh-vien/${students[0].id}`, '10-admin-ho-so-hoc-tap.png'],
      ['/admin/giang-vien', '11-admin-giang-vien.png'],
      ['/admin/tai-khoan', '12-admin-tai-khoan.png'],
      ['/admin/dang-ky', '13-admin-dang-ky.png'],
      ['/admin/diem', '14-admin-diem.png'],
    ];
    for (const [url, fileName] of pages) await checkPage(page, url, fileName);
  });

  test('mở modal thêm khoa', async ({ page }) => {
    await login(page, 'ADMIN');
    await page.goto('/admin/khoa');
    await page.getByRole('button', { name: /thêm/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await capture(page, '15-admin-modal-them-khoa.png');
  });

  test('form thêm sinh viên, giảng viên, lớp học phần có đủ placeholder', async ({ page }) => {
    await login(page, 'ADMIN');
    const forms = [
      ['/admin/sinh-vien', /thêm sinh viên/i, '15b-admin-form-sinh-vien.png'],
      ['/admin/giang-vien', /thêm giảng viên/i, '15c-admin-form-giang-vien.png'],
      ['/admin/lop-hoc-phan', /thêm lớp học phần/i, '15d-admin-form-lop-hoc-phan.png'],
      ['/admin/mon-hoc', /thêm/i, '15e-admin-form-mon-hoc.png'],
      ['/admin/hoc-ky', /thêm/i, '15f-admin-form-hoc-ky.png'],
    ];
    for (const [url, buttonName, fileName] of forms) {
      await page.goto(url);
      await page.getByRole('button', { name: buttonName }).first().click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      const missing = await dialog.locator('input:not([type=checkbox]):not([type=radio]):not([type=date]):not([type=hidden]), textarea').evaluateAll((elements) =>
        elements.filter((element) => !element.getAttribute('placeholder')).map((element) => element.id || element.name),
      );
      expect(missing, `${url} thiếu placeholder`).toEqual([]);
      await page.screenshot({ path: require('path').resolve(__dirname, '..', '..', 'screenshots', fileName) });
      await page.keyboard.press('Escape');
    }
  });
});

test.describe('Phân trang 10 bản ghi phía quản trị', () => {
  test('danh sách quản trị phân trang phía máy chủ', async ({ page }) => {
    await login(page, 'ADMIN');
    for (const url of ['/admin/sinh-vien', '/admin/tai-khoan', '/admin/dang-ky', '/admin/diem']) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      const rows = page.locator('tbody tr');
      expect(await rows.count()).toBeLessThanOrEqual(10);
    }
    await page.goto('/admin/sinh-vien');
    await expectPagedTen(page);
    await expect(page.locator('tbody tr')).toHaveCount(10);
    await page.getByRole('button', { name: 'Trang sau' }).click();
    await expect(page.getByText(/Hiển thị 11–/)).toBeVisible();
    await capture(page, '40-phan-trang-sinh-vien.png');
  });
});
