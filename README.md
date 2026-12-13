# 🎓 SAMS - Student Academic Management System

> **Hệ thống quản lý và theo dõi học tập sinh viên** - Đồ án nhóm 16

![Node.js](https://img.shields.io/badge/Node.js-22_LTS-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

---

## 📑 Mục lục

1. [Giới thiệu](#-giới-thiệu)
2. [Thành viên nhóm](#-thành-viên-nhóm)
3. [Tính năng chính](#-tính-năng-chính)
4. [Công nghệ sử dụng](#-công-nghệ-sử-dụng)
5. [Kiến trúc hệ thống](#-kiến-trúc-hệ-thống)
6. [Cấu trúc thư mục](#-cấu-trúc-thư-mục)
7. [Thiết kế cơ sở dữ liệu](#-thiết-kế-cơ-sở-dữ-liệu)
8. [Quy tắc nghiệp vụ](#-quy-tắc-nghiệp-vụ)
9. [Yêu cầu môi trường](#-yêu-cầu-môi-trường)
10. [Hướng dẫn cài đặt và chạy](#-hướng-dẫn-cài-đặt-và-chạy)
11. [Chạy bằng Docker](#-chạy-bằng-docker)
12. [Tài khoản mẫu](#-tài-khoản-mẫu)
13. [Danh sách API](#-danh-sách-api)
14. [Kiểm thử](#-kiểm-thử)
15. [Xử lý lỗi thường gặp](#-xử-lý-lỗi-thường-gặp)
16. [Quy trình làm việc với Git](#-quy-trình-làm-việc-với-git)

---

## 📖 Giới thiệu

**SAMS** là website quản lý và theo dõi học tập tập trung dành cho trường đại học/cao đẳng, phục vụ 3 vai trò: **Quản trị viên (ADMIN)**, **Giảng viên (TEACHER)** và **Sinh viên (STUDENT)**.

Hệ thống giải quyết các bài toán:

- Quản lý tập trung danh mục đào tạo: **Khoa, Lớp hành chính, Môn học, Học kỳ, Lớp học phần**.
- Quản lý hồ sơ **Sinh viên, Giảng viên** và tự động cấp tài khoản đăng nhập.
- Sinh viên **tự đăng ký / hủy học phần** với 7 điều kiện kiểm tra tự động (trạng thái, đợt đăng ký, trùng môn, đã học đạt, giới hạn tín chỉ, trùng lịch, sĩ số).
- Giảng viên **nhập điểm** và **điểm danh theo từng buổi**.
- Hệ thống **tự tính điểm tổng kết, điểm chữ, điểm hệ 4, GPA học kỳ và GPA tích lũy**, xếp loại học lực.
- Mỗi vai trò có **Dashboard** riêng với các chỉ số thống kê trực quan.

---

## 👥 Thành viên nhóm

| Thành viên | MSSV | Vai trò | Phụ trách |
|---|---|---|---|
| **Đỗ Hoàng Kỳ** | 027921 | Backend lead | Nền tảng backend, xác thực, danh mục đào tạo, quản lý sinh viên/giảng viên/tài khoản, Dashboard Admin, Docker backend |
| **Lê Đăng Vượng** | 028421 | Frontend lead | Nền tảng frontend, UI kit, lớp học phần, đăng ký học phần, điểm & GPA, điểm danh, Dashboard Giảng viên/Sinh viên, Docker frontend |

**Giảng viên hướng dẫn:** Phạm Hữu Tùng

---

## ✨ Tính năng chính

### 🛡️ Quản trị viên (ADMIN)

| Chức năng | Mô tả |
|---|---|
| Đăng nhập / đổi mật khẩu | Xác thực JWT, khóa đăng nhập sai quá nhiều lần (rate limit) |
| Quản lý Khoa | Thêm, sửa, xóa; chặn xóa khi còn dữ liệu liên kết |
| Quản lý Lớp hành chính | CRUD, gán giảng viên cố vấn, xem danh sách sinh viên của lớp |
| Quản lý Môn học | CRUD, số tín chỉ, khoa phụ trách |
| Quản lý Học kỳ | CRUD, giới hạn tín chỉ, chuyển trạng thái `UPCOMING → ACTIVE → CLOSED`, đóng kỳ tự khóa điểm |
| Quản lý Lớp học phần | Phân công giảng viên, lịch học (thứ, tiết, phòng), sĩ số; kiểm tra giảng viên trùng lịch dạy |
| Quản lý Sinh viên | CRUD, tự tạo tài khoản, tìm kiếm, lọc theo khoa/lớp/trạng thái, phân trang |
| Quản lý Giảng viên | CRUD, tự tạo tài khoản |
| Quản lý tài khoản | Khóa / mở khóa, reset mật khẩu |
| Quản lý đăng ký học phần | Xem theo kỳ / lớp học phần / sinh viên, đăng ký và hủy hộ |
| Quản lý điểm | Xem điểm theo kỳ / lớp học phần, khóa / mở khóa bảng điểm |
| Hồ sơ học tập sinh viên | Tổng hợp đăng ký, điểm, GPA, chuyên cần của từng sinh viên |
| Dashboard | Tổng sinh viên, giảng viên, khoa, lớp, môn, học kỳ hiện tại, top 5 lớp học phần đông nhất |

### 👨‍🏫 Giảng viên (TEACHER)

| Chức năng | Mô tả |
|---|---|
| Đăng nhập / đổi mật khẩu / hồ sơ | Bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên |
| Lớp học phần được phân công | Lọc theo học kỳ, xem sĩ số và lịch học |
| Danh sách sinh viên của lớp | Mã SV, họ tên, lớp, trạng thái |
| Nhập / sửa điểm | Bảng nhập nhiều sinh viên cùng lúc, tự tính tổng điểm và điểm chữ |
| Tạo buổi điểm danh | Chọn ngày, nhập nội dung buổi học |
| Điểm danh | 4 trạng thái: Có mặt, Vắng, Đi muộn, Có phép; nút "Tất cả có mặt" |
| Thống kê chuyên cần | Tỷ lệ vắng từng sinh viên, gợi ý điểm chuyên cần, cảnh báo màu |
| Dashboard | Số lớp, tổng SV đang dạy, số buổi đã điểm danh, bảng điểm chưa nhập đủ, lịch dạy theo thứ |

### 🎒 Sinh viên (STUDENT)

| Chức năng | Mô tả |
|---|---|
| Đăng nhập / đổi mật khẩu / hồ sơ | Sửa số điện thoại, địa chỉ, ngày sinh |
| Xem lớp học phần đang mở | Số tín chỉ, giảng viên, lịch học, sĩ số còn lại |
| Đăng ký / hủy học phần | Kiểm tra đủ 7 điều kiện, báo lỗi rõ ràng bằng tiếng Việt |
| Môn đã đăng ký | Tổng tín chỉ đang đăng ký / giới hạn của kỳ |
| Bảng điểm & GPA | Theo từng kỳ, GPA kỳ, GPA tích lũy, tín chỉ tích lũy, xếp loại |
| Lịch sử điểm danh | Theo môn, tỷ lệ vắng, cảnh báo vắng quá 20% |
| Thời khóa biểu tuần | Lưới Thứ × Tiết dựng từ các lớp học phần đã đăng ký |
| Dashboard | Số môn, tín chỉ kỳ này, GPA, tỷ lệ chuyên cần, các môn bị cảnh báo |

---

## 🛠️ Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| **Frontend** | React 18, Vite 6, React Router v6, Axios, Tailwind CSS 4, react-hot-toast, react-icons (Lucide), dayjs |
| **Backend** | Node.js 22 LTS, Express 4, Prisma ORM 6, zod, jsonwebtoken, bcryptjs |
| **Cơ sở dữ liệu** | MySQL 8 |
| **Bảo mật** | helmet, cors, express-rate-limit, morgan |
| **Kiểm thử** | Vitest + Supertest (backend, CSDL riêng `sams_test`), Vitest (frontend), Playwright E2E + screenshot |
| **Triển khai** | Docker Compose (mysql + backend + frontend Nginx) |
| **Font chữ** | Be Vietnam Pro (Google Fonts) |

---

## 🏗️ Kiến trúc hệ thống

```
┌────────────────────────┐        HTTP/JSON         ┌──────────────────────────────┐        Prisma        ┌───────────┐
│   Frontend (React)     │  ─────────────────────▶  │   Backend (Express REST API) │  ─────────────────▶  │  MySQL 8  │
│  Vite · Tailwind · JWT │  ◀─────────────────────  │        /api/v1/...           │  ◀─────────────────  │   sams    │
└────────────────────────┘   Authorization: Bearer  └──────────────────────────────┘                      └───────────┘
```

Backend được tổ chức theo kiến trúc phân lớp:

```
routes  →  middlewares (auth, authorize, validate)  →  controllers  →  services  →  Prisma  →  MySQL
```

- **routes**: khai báo endpoint và gắn middleware.
- **middlewares**: xác thực JWT (`auth`), phân quyền theo vai trò (`authorize`), kiểm tra dữ liệu bằng zod (`validate`), xử lý lỗi tập trung (`errorHandler`).
- **controllers**: nhận request, gọi service, trả response; không chứa nghiệp vụ.
- **services**: toàn bộ quy tắc nghiệp vụ (đăng ký học phần, tính điểm, đóng học kỳ...), dùng `prisma.$transaction` cho thao tác ghi nhiều bảng.

### Định dạng response thống nhất

```json
{ "success": true, "data": { }, "pagination": { "page": 1, "limit": 20, "totalItems": 40, "totalPages": 2 } }
```

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Dữ liệu không hợp lệ", "details": [] } }
```

### Quy ước mã lỗi HTTP

| Mã | Ý nghĩa |
|---|---|
| `400` | Vi phạm quy tắc nghiệp vụ |
| `401` | Chưa đăng nhập hoặc sai mật khẩu |
| `403` | Sai quyền hoặc tài khoản bị khóa |
| `404` | Không tìm thấy dữ liệu |
| `409` | Trùng dữ liệu hoặc còn dữ liệu liên kết |
| `422` | Dữ liệu gửi lên sai định dạng |

---

## 📁 Cấu trúc thư mục

```
Student-Academic-Management-System/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Định nghĩa 12 bảng
│   │   ├── migrations/            # Lịch sử migration
│   │   ├── seeds/                 # Dữ liệu mẫu theo phần
│   │   ├── seed.js                # Nạp dữ liệu mẫu
│   │   └── seed-if-empty.js       # Chỉ nạp khi CSDL trống (dùng cho Docker)
│   ├── src/
│   │   ├── config/                # env.js, prisma.js
│   │   ├── middlewares/           # auth, authorize, validate, errorHandler
│   │   ├── routes/                # Khai báo endpoint theo module
│   │   ├── controllers/           # Xử lý request/response
│   │   ├── services/              # Nghiệp vụ, grade.service.js
│   │   ├── validators/            # Schema zod
│   │   ├── utils/                 # AppError, pagination, asyncHandler
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── unit/                  # Test công thức điểm, GPA
│   │   ├── integration/           # Test API với CSDL sams_test
│   │   └── setup/
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/                   # Axios client + các module API
│   │   ├── components/ui/         # Button, Input, Select, Table, Modal, Badge, StatCard...
│   │   ├── layouts/               # AppLayout (Sidebar + Topbar), AuthLayout
│   │   ├── context/               # AuthContext
│   │   ├── routes/                # AppRouter, ProtectedRoute
│   │   ├── pages/
│   │   │   ├── auth/              # Đăng nhập, đổi mật khẩu
│   │   │   ├── admin/             # 13 trang quản trị
│   │   │   ├── teacher/           # 6 trang giảng viên
│   │   │   ├── student/           # 6 trang sinh viên
│   │   │   └── common/            # Hồ sơ, 403, 404
│   │   ├── hooks/                 # useFetch, useDebounce
│   │   └── utils/                 # format, constants
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
├── e2e/                           # Playwright E2E
├── docker-compose.yml
├── taikhoan.txt                   # Danh sách tài khoản mẫu
└── README.md
```

---

## 🗄️ Thiết kế cơ sở dữ liệu

Hệ thống gồm **12 bảng**, mọi bảng có `id INT AUTO_INCREMENT`, `created_at`, `updated_at`.

| Bảng | Mô tả | Ràng buộc chính |
|---|---|---|
| `users` | Tài khoản đăng nhập (email, mật khẩu băm, vai trò, trạng thái) | `email` UNIQUE |
| `faculties` | Khoa | `faculty_code` UNIQUE |
| `teachers` | Hồ sơ giảng viên | `user_id`, `teacher_code` UNIQUE |
| `classes` | Lớp hành chính, có giảng viên cố vấn | `class_code` UNIQUE |
| `students` | Hồ sơ sinh viên, trạng thái học tập | `user_id`, `student_code` UNIQUE |
| `subjects` | Môn học, số tín chỉ | `subject_code` UNIQUE |
| `semesters` | Học kỳ, giới hạn tín chỉ, trạng thái | UNIQUE(`name`, `academic_year`) |
| `course_sections` | Lớp học phần: môn + kỳ + giảng viên + lịch học + sĩ số | `section_code` UNIQUE |
| `enrollments` | Đăng ký học phần | UNIQUE(`student_id`, `course_section_id`) |
| `scores` | Điểm thành phần, tổng điểm, điểm chữ, hệ 4, khóa điểm | `enrollment_id` UNIQUE |
| `attendance_sessions` | Buổi điểm danh của lớp học phần | UNIQUE(`course_section_id`, `session_date`, `session_no`) |
| `attendance_records` | Kết quả điểm danh từng sinh viên | UNIQUE(`session_id`, `student_id`) |

### Quan hệ giữa các bảng

```
users 1──1 students / teachers
faculties 1──N classes, subjects, students, teachers
classes 1──N students
subjects 1──N course_sections
semesters 1──N course_sections
teachers 1──N course_sections
course_sections 1──N enrollments 1──1 scores
course_sections 1──N attendance_sessions 1──N attendance_records
```

---

## 📐 Quy tắc nghiệp vụ

### Đăng ký học phần (7 điều kiện, kiểm tra theo thứ tự)

1. Sinh viên đang ở trạng thái `ACTIVE`.
2. Lớp học phần đang mở và thuộc học kỳ `ACTIVE`.
3. Chưa đăng ký lớp khác của **cùng môn** trong cùng học kỳ.
4. Chưa từng học đạt môn này ở các kỳ trước.
5. Tổng tín chỉ sau khi đăng ký không vượt `max_credits` của học kỳ (mặc định 24).
6. Không trùng lịch (cùng thứ, khoảng tiết giao nhau) với lớp đã đăng ký.
7. Lớp học phần còn chỗ (sĩ số hiện tại < sĩ số tối đa).

Đăng ký chạy trong transaction để tránh vượt sĩ số khi nhiều sinh viên đăng ký cùng lúc.

### Công thức tính điểm

```
Tổng điểm = Chuyên cần × 0.1 + Giữa kỳ × 0.3 + Cuối kỳ × 0.6   (làm tròn 1 chữ số)
```

| Thang 10 | Điểm chữ | Hệ 4 |
|---|---|---|
| 8.5 – 10 | A | 4.0 |
| 8.0 – 8.4 | B+ | 3.5 |
| 7.0 – 7.9 | B | 3.0 |
| 6.5 – 6.9 | C+ | 2.5 |
| 5.5 – 6.4 | C | 2.0 |
| 5.0 – 5.4 | D+ | 1.5 |
| 4.0 – 4.9 | D | 1.0 |
| < 4.0 | F | 0.0 |

- **GPA học kỳ** = Σ(điểm hệ 4 × tín chỉ) / Σ tín chỉ.
- **GPA tích lũy**: mỗi môn lấy lần học có điểm cao nhất, chỉ tính môn đã đạt.
- **Xếp loại**: ≥ 3.6 Xuất sắc · ≥ 3.2 Giỏi · ≥ 2.5 Khá · ≥ 2.0 Trung bình · < 2.0 Yếu.

### Điểm danh

- Tỷ lệ vắng = (Vắng + 0.5 × Đi muộn) / Tổng số buổi. Vắng có phép không tính.
- Gợi ý điểm chuyên cần = `10 × (1 − tỷ lệ vắng)`, làm tròn 0.5.
- Cảnh báo **vàng** khi vắng 10–20%, **đỏ** khi vắng trên 20%.

### Học kỳ

- Tại một thời điểm chỉ có tối đa **1 học kỳ ACTIVE**.
- Khi đóng học kỳ (`CLOSED`): đăng ký chuyển `COMPLETED`, toàn bộ điểm bị khóa, lớp học phần đóng.

---

## 💻 Yêu cầu môi trường

| Phần mềm | Phiên bản | Ghi chú |
|---|---|---|
| Node.js | 20 trở lên (khuyến nghị 22 LTS) | Kèm npm |
| MySQL | 8.0 | Hoặc XAMPP / Docker |
| Git | Bản mới | Để clone repo |
| Docker Desktop | Tùy chọn | Nếu muốn chạy bằng Docker |

---

## 🚀 Hướng dẫn cài đặt và chạy

### Bước 1: Clone dự án

```bash
git clone https://github.com/kydo1/Student-Academic-Management-System.git
cd Student-Academic-Management-System
```

### Bước 2: Cài đặt và chạy Backend

```bash
cd backend
npm install
```

Tạo file `.env` từ file mẫu:

```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

Mở `.env` và sửa `DATABASE_URL` theo tài khoản MySQL trên máy:

```env
PORT=5000
DATABASE_URL="mysql://root:MAT_KHAU_MYSQL@localhost:3306/sams"
JWT_SECRET=doi_chuoi_bi_mat_nay
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

> Nếu MySQL không đặt mật khẩu (XAMPP mặc định) thì dùng `mysql://root:@localhost:3306/sams`.

Sinh Prisma Client, tạo bảng và nạp dữ liệu mẫu:

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

Chạy backend:

```bash
npm run dev
```

Backend chạy tại: **http://localhost:5000** (API: `http://localhost:5000/api/v1`)

### Bước 3: Cài đặt và chạy Frontend

Mở terminal mới:

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

File `.env` của frontend:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Frontend chạy tại: **http://localhost:5173**

### Các lệnh hữu ích

| Thư mục | Lệnh | Tác dụng |
|---|---|---|
| backend | `npm run dev` | Chạy server, tự khởi động lại khi sửa code |
| backend | `npm start` | Chạy server chế độ thường |
| backend | `npm run migrate` | Tạo migration mới khi đổi schema |
| backend | `npm run seed` | Nạp lại dữ liệu mẫu |
| backend | `npm run reset` | Xóa sạch CSDL, migrate và seed lại từ đầu |
| backend | `npx prisma studio` | Mở giao diện xem dữ liệu trên trình duyệt |
| backend | `npm test` | Chạy unit test và integration test |
| frontend | `npm run dev` | Chạy giao diện ở chế độ phát triển |
| frontend | `npm run build` | Build bản production vào `dist/` |
| frontend | `npm test` | Chạy test frontend |
| e2e | `npm test` | Chạy kiểm thử E2E bằng Playwright |

---

## 🐳 Chạy bằng Docker

Chỉ cần cài Docker Desktop, không cần cài Node.js hay MySQL:

```bash
docker compose up -d --build
```

| Dịch vụ | Địa chỉ |
|---|---|
| Giao diện web | http://localhost:8080 |
| Backend API | http://localhost:5000/api/v1 |
| MySQL | `localhost:3307` (user `root`, mật khẩu `root`) |

Lần chạy đầu backend tự migrate và nạp dữ liệu mẫu nếu CSDL trống.

```bash
docker compose logs -f backend   # Xem log backend
docker compose down              # Dừng hệ thống
docker compose down -v           # Dừng và xóa luôn dữ liệu MySQL
```

---

## 🔑 Tài khoản mẫu

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị viên | `admin@sams.edu.vn` | `Admin@123` |
| Giảng viên | `gv001@sams.edu.vn` → `gv008@sams.edu.vn` | Mã giảng viên viết hoa, ví dụ `GV001` |
| Sinh viên | `sv001@sams.edu.vn` → `sv040@sams.edu.vn` | Mã sinh viên viết hoa, ví dụ `SV001` |

Một số tài khoản đặc biệt để thử nghiệp vụ:

| Tài khoản | Trạng thái |
|---|---|
| `sv010@sams.edu.vn` | Bảo lưu (không được đăng ký học phần) |
| `sv018@sams.edu.vn` | Đình chỉ |
| `sv029@sams.edu.vn` | Đã tốt nghiệp |
| `sv040@sams.edu.vn` | Thôi học, tài khoản bị khóa |

Danh sách đầy đủ xem trong file [`taikhoan.txt`](taikhoan.txt).

> Tài khoản tạo mới hoặc vừa reset mật khẩu sẽ có mật khẩu mặc định là mã SV/GV và bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên.

---

## 📡 Danh sách API

Base URL: `http://localhost:5000/api/v1`

Ký hiệu quyền: **P** = Public · **U** = mọi người đã đăng nhập · **A** = Admin · **T** = Giảng viên · **S** = Sinh viên

Các API danh sách hỗ trợ tham số `page` (mặc định 1), `limit` (mặc định 20, tối đa 100) và `search`.

<details>
<summary><b>🔐 Xác thực & tài khoản</b></summary>

| Method | Endpoint | Chức năng | Quyền |
|---|---|---|---|
| POST | `/auth/login` | Đăng nhập | P |
| GET | `/auth/me` | Thông tin tài khoản + hồ sơ | U |
| PATCH | `/auth/change-password` | Đổi mật khẩu | U |
| PATCH | `/auth/profile` | Cập nhật thông tin cá nhân | U |
| GET | `/users` | Danh sách tài khoản | A |
| POST | `/users` | Tạo tài khoản Admin | A |
| PATCH | `/users/:id/status` | Khóa / mở khóa | A |
| POST | `/users/:id/reset-password` | Reset mật khẩu | A |

</details>

<details>
<summary><b>🏫 Danh mục đào tạo</b></summary>

| Method | Endpoint | Chức năng | Quyền |
|---|---|---|---|
| GET | `/faculties`, `/faculties/:id` | Danh sách / chi tiết khoa | U |
| POST · PATCH · DELETE | `/faculties[/:id]` | Quản lý khoa | A |
| GET | `/classes`, `/classes/:id` | Danh sách / chi tiết lớp | U |
| GET | `/classes/:id/students` | Sinh viên của lớp | A, T |
| PATCH | `/classes/:id/advisor` | Gán cố vấn | A |
| GET | `/subjects`, `/subjects/:id` | Danh sách / chi tiết môn | U |
| GET | `/semesters`, `/semesters/current` | Danh sách / học kỳ hiện tại | U |
| PATCH | `/semesters/:id/status` | Chuyển trạng thái học kỳ | A |
| GET | `/course-sections` | Danh sách lớp học phần | U |
| GET | `/course-sections/open` | Lớp học phần đang mở đăng ký | S |
| GET | `/course-sections/:id/students` | Sinh viên của lớp học phần | A, T |

</details>

<details>
<summary><b>👤 Sinh viên & giảng viên</b></summary>

| Method | Endpoint | Chức năng | Quyền |
|---|---|---|---|
| GET | `/students` | Danh sách sinh viên (lọc, phân trang) | A |
| POST | `/students` | Tạo hồ sơ + tài khoản | A |
| GET · PATCH · DELETE | `/students/:id` | Chi tiết / sửa / xóa hoặc khóa | A |
| GET | `/students/:id/academic-profile` | Hồ sơ học tập tổng hợp | A, T |
| GET | `/teachers` | Danh sách giảng viên | A |
| POST | `/teachers` | Tạo hồ sơ + tài khoản | A |
| GET | `/teachers/me/course-sections` | Lớp học phần được phân công | T |

</details>

<details>
<summary><b>📝 Đăng ký, điểm, điểm danh</b></summary>

| Method | Endpoint | Chức năng | Quyền |
|---|---|---|---|
| GET | `/enrollments` | Danh sách đăng ký | A |
| POST | `/enrollments` | Đăng ký hộ sinh viên | A |
| GET | `/enrollments/me` | Môn đã đăng ký | S |
| POST | `/enrollments/register` | Sinh viên tự đăng ký | S |
| POST | `/enrollments/:id/drop` | Hủy đăng ký | A, S |
| GET | `/enrollments/me/timetable` | Thời khóa biểu tuần | S |
| GET · PUT | `/course-sections/:id/scores` | Xem / lưu bảng điểm | A, T |
| PATCH | `/scores/:id/lock` | Khóa / mở khóa điểm | A |
| GET | `/scores/me` | Bảng điểm + GPA | S |
| GET · POST | `/course-sections/:id/attendance-sessions` | Danh sách / tạo buổi điểm danh | A, T |
| PUT | `/attendance-sessions/:id/records` | Lưu điểm danh | T |
| GET | `/course-sections/:id/attendance-summary` | Thống kê chuyên cần | A, T |
| GET | `/attendance/me` | Lịch sử điểm danh | S |

</details>

<details>
<summary><b>📊 Dashboard</b></summary>

| Method | Endpoint | Quyền |
|---|---|---|
| GET | `/dashboard/admin` | A |
| GET | `/dashboard/teacher` | T |
| GET | `/dashboard/student` | S |

</details>

### Ví dụ gọi API đăng nhập

```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@sams.edu.vn","password":"Admin@123"}'
```

Dùng `token` nhận được cho các request tiếp theo:

```bash
curl http://localhost:5000/api/v1/auth/me -H "Authorization: Bearer <token>"
```

---

## 🧪 Kiểm thử

### Backend (Vitest + Supertest)

Integration test chạy trên CSDL riêng `sams_test` nên không ảnh hưởng dữ liệu thật.

```bash
cd backend
npm test
```

| Nhóm test | Nội dung |
|---|---|
| `unit/grade.calculator` | Công thức tổng điểm, quy đổi điểm chữ, GPA |
| `integration/auth` | Đăng nhập, khóa tài khoản, đổi mật khẩu |
| `integration/admin-catalog` | CRUD danh mục, chặn xóa dữ liệu liên kết |
| `integration/enrollment` | 7 điều kiện đăng ký học phần |
| `integration/scores-attendance` | Nhập điểm, khóa điểm, điểm danh |
| `integration/academic-access` | Phân quyền giảng viên / sinh viên |

### E2E (Playwright)

Cần chạy backend và frontend trước:

```bash
cd e2e
npm install
npx playwright install chromium
npm test
```

Ảnh chụp màn hình được lưu trong thư mục `screenshots/`.

---

## 🩺 Xử lý lỗi thường gặp

| Lỗi | Nguyên nhân | Cách khắc phục |
|---|---|---|
| `@prisma/client did not initialize yet. Please run "prisma generate"` | Chưa sinh Prisma Client sau khi `npm install` | Chạy `npx prisma generate` trong thư mục `backend` |
| `P1001: Can't reach database server` | MySQL chưa chạy hoặc sai host/port | Bật MySQL (XAMPP / dịch vụ MySQL80), kiểm tra `DATABASE_URL` |
| `P1000: Authentication failed` | Sai user/mật khẩu MySQL | Sửa lại `DATABASE_URL` trong `backend/.env` |
| `Unknown database 'sams'` | Chưa tạo CSDL | Chạy `npx prisma migrate deploy` (tự tạo CSDL) |
| `EADDRINUSE: address already in use :::5000` | Cổng 5000 đang bị chiếm | Tắt tiến trình đang dùng cổng hoặc đổi `PORT` trong `.env` |
| Đăng nhập báo lỗi mạng / CORS | Frontend gọi sai địa chỉ API | Kiểm tra `VITE_API_URL` (frontend) và `CLIENT_URL` (backend), rồi chạy lại |
| Đăng nhập đúng nhưng báo sai mật khẩu | Chưa seed dữ liệu | Chạy `npx prisma db seed` |
| Dữ liệu bị lỗi, muốn làm lại từ đầu | — | Chạy `npm run reset` trong `backend` |

---

## 🌿 Quy trình làm việc với Git

- Mỗi chức năng làm trên nhánh riêng: `feature/<ten-chuc-nang>`.
- Commit message viết **tiếng Việt có dấu**, ngắn gọn, mô tả đúng thay đổi.
- Merge vào `main` qua **Pull Request**, thành viên còn lại review.
- Không commit file `.env`, `node_modules/`, `dist/`.

```bash
git checkout main
git pull
git checkout -b feature/ten-chuc-nang
git add .
git commit -m "Thêm chức năng ..."
git push -u origin feature/ten-chuc-nang
```

---

<p align="center">
  <b>SAMS - Nhóm 16</b><br>
  Đỗ Hoàng Kỳ · Lê Đăng Vượng<br>
  GVHD: Phạm Hữu Tùng
</p>
