const { test, expect } = require('@playwright/test');
const { login, capture, apiToken, apiGet, checkPage } = require('./helpers');

const expectPagedTen = async (scope) => {
  await expect(scope.getByText(/Hiển thị 1–10 trên tổng \d+/).first()).toBeVisible();
  await expect(scope.getByRole('button', { name: 'Trang sau' }).first()).toBeEnabled();
};

test.describe('Giảng viên', () => {
  test('các trang giảng viên', async ({ page, request }) => {
    const token = await apiToken(request, 'TEACHER');
    const sections = await apiGet(request, token, '/teachers/me/course-sections');
    const list = Array.isArray(sections) ? sections : sections.items || [];
    const active = list.find((section) => section.semester?.status === 'ACTIVE') || list[0];
    await login(page, 'TEACHER');
    const pages = [
      ['/giang-vien', '16-gv-tong-quan.png'],
      ['/giang-vien/lop-hoc-phan', '17-gv-lop-hoc-phan.png'],
      [`/giang-vien/lop-hoc-phan/${active.id}`, '18-gv-chi-tiet-lop-hp.png'],
      [`/giang-vien/lop-hoc-phan/${active.id}/nhap-diem`, '19-gv-nhap-diem.png'],
      [`/giang-vien/lop-hoc-phan/${active.id}/diem-danh`, '20-gv-diem-danh.png'],
      [`/giang-vien/lop-hoc-phan/${active.id}/chuyen-can`, '21-gv-chuyen-can.png'],
      ['/ho-so', '22-gv-ho-so.png'],
    ];
    for (const [url, fileName] of pages) await checkPage(page, url, fileName);
  });
});

test.describe('Sinh viên', () => {
  test('các trang sinh viên', async ({ page }) => {
    await login(page, 'STUDENT');
    const pages = [
      ['/sinh-vien', '23-sv-tong-quan.png'],
      ['/sinh-vien/dang-ky', '24-sv-dang-ky-hoc-phan.png'],
      ['/sinh-vien/mon-da-dang-ky', '25-sv-mon-da-dang-ky.png'],
      ['/sinh-vien/thoi-khoa-bieu', '26-sv-thoi-khoa-bieu.png'],
      ['/sinh-vien/bang-diem', '27-sv-bang-diem.png'],
      ['/sinh-vien/diem-danh', '28-sv-diem-danh.png'],
      ['/ho-so', '29-sv-ho-so.png'],
      ['/doi-mat-khau', '30-sv-doi-mat-khau.png'],
    ];
    for (const [url, fileName] of pages) await checkPage(page, url, fileName);
  });

  test('giao diện mobile', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: 'http://localhost:5174' });
    const page = await context.newPage();
    await login(page, 'STUDENT');
    await checkPage(page, '/sinh-vien', '31-mobile-sv-tong-quan.png');
    await checkPage(page, '/sinh-vien/thoi-khoa-bieu', '32-mobile-sv-thoi-khoa-bieu.png');
    await context.close();
  });
});

test.describe('Phân trang 10 bản ghi phía giảng viên', () => {
  test('bảng nhập điểm và điểm danh phân trang phía trình duyệt', async ({ page }) => {
    await login(page, 'TEACHER');
    await page.goto('/giang-vien/lop-hoc-phan');
    const card = page.locator('div.rounded-xl', { hasText: 'IT3002.04' }).first();
    await card.getByRole('link', { name: 'Nhập điểm' }).click();
    await expect(page.locator('tbody tr')).toHaveCount(10);
    await expectPagedTen(page);
    await page.getByRole('button', { name: 'Trang sau' }).click();
    await expect(page.locator('tbody tr').first().locator('td').first()).toHaveText('11');
    await capture(page, '41-phan-trang-nhap-diem.png');

    await page.goto('/giang-vien/lop-hoc-phan');
    await page.locator('div.rounded-xl', { hasText: 'IT3002.04' }).first().getByRole('link', { name: 'Điểm danh' }).click();
    await page.waitForLoadState('networkidle');
    const firstSession = page.locator('button', { hasText: /\d{2}\/\d{2}\/\d{4}/ }).first();
    if (await firstSession.isVisible()) await firstSession.click();
    await expect(page.getByLabel(/Ghi chú cho/)).toHaveCount(10);
    await capture(page, '42-phan-trang-diem-danh.png');
  });
});
