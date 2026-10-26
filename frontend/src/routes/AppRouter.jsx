import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AppLayout from '../layouts/AppLayout';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME } from '../utils/constants';
import Spinner from '../components/ui/Spinner';

import LoginPage from '../pages/auth/LoginPage';
import ChangePasswordPage from '../pages/auth/ChangePasswordPage';
import ProfilePage from '../pages/common/ProfilePage';
import ForbiddenPage from '../pages/common/ForbiddenPage';
import NotFoundPage from '../pages/common/NotFoundPage';

import AdminDashboard from '../pages/admin/AdminDashboard';
import UsersPage from '../pages/admin/UsersPage';
import FacultiesPage from '../pages/admin/FacultiesPage';
import ClassesPage from '../pages/admin/ClassesPage';
import ClassDetailPage from '../pages/admin/ClassDetailPage';
import SubjectsPage from '../pages/admin/SubjectsPage';
import SemestersPage from '../pages/admin/SemestersPage';
import StudentsPage from '../pages/admin/StudentsPage';
import StudentDetailPage from '../pages/admin/StudentDetailPage';
import TeachersPage from '../pages/admin/TeachersPage';
import CourseSectionsPage from '../pages/admin/CourseSectionsPage';
import EnrollmentsPage from '../pages/admin/EnrollmentsPage';
import ScoresPage from '../pages/admin/ScoresPage';

import TeacherDashboard from '../pages/teacher/TeacherDashboard';
import MyCourseSectionsPage from '../pages/teacher/MyCourseSectionsPage';
import CourseSectionDetailPage from '../pages/teacher/CourseSectionDetailPage';
import GradeEntryPage from '../pages/teacher/GradeEntryPage';
import AttendancePage from '../pages/teacher/AttendancePage';
import AttendanceSummaryPage from '../pages/teacher/AttendanceSummaryPage';

import StudentDashboard from '../pages/student/StudentDashboard';
import RegisterCoursesPage from '../pages/student/RegisterCoursesPage';
import MyEnrollmentsPage from '../pages/student/MyEnrollmentsPage';
import TimetablePage from '../pages/student/TimetablePage';
import TranscriptPage from '../pages/student/TranscriptPage';
import MyAttendancePage from '../pages/student/MyAttendancePage';

const HomeRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }
  return <Navigate to={user ? ROLE_HOME[user.role] : '/login'} replace />;
};

const AppRouter = () => (
  <Routes>
    <Route path="/" element={<HomeRedirect />} />
    <Route element={<AuthLayout />}>
      <Route path="/login" element={<LoginPage />} />
    </Route>
    <Route path="/403" element={<ForbiddenPage />} />

    <Route element={<ProtectedRoute />}>
      <Route element={<AppLayout />}>
        <Route path="/doi-mat-khau" element={<ChangePasswordPage />} />
        <Route path="/ho-so" element={<ProfilePage />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute roles={['ADMIN']} />}>
      <Route element={<AppLayout />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/tai-khoan" element={<UsersPage />} />
        <Route path="/admin/khoa" element={<FacultiesPage />} />
        <Route path="/admin/lop" element={<ClassesPage />} />
        <Route path="/admin/lop/:id" element={<ClassDetailPage />} />
        <Route path="/admin/mon-hoc" element={<SubjectsPage />} />
        <Route path="/admin/hoc-ky" element={<SemestersPage />} />
        <Route path="/admin/sinh-vien" element={<StudentsPage />} />
        <Route path="/admin/sinh-vien/:id" element={<StudentDetailPage />} />
        <Route path="/admin/giang-vien" element={<TeachersPage />} />
        <Route path="/admin/lop-hoc-phan" element={<CourseSectionsPage />} />
        <Route path="/admin/dang-ky" element={<EnrollmentsPage />} />
        <Route path="/admin/diem" element={<ScoresPage />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute roles={['TEACHER']} />}>
      <Route element={<AppLayout />}>
        <Route path="/giang-vien" element={<TeacherDashboard />} />
        <Route path="/giang-vien/lop-hoc-phan" element={<MyCourseSectionsPage />} />
        <Route path="/giang-vien/lop-hoc-phan/:id" element={<CourseSectionDetailPage />} />
        <Route path="/giang-vien/lop-hoc-phan/:id/nhap-diem" element={<GradeEntryPage />} />
        <Route path="/giang-vien/lop-hoc-phan/:id/diem-danh" element={<AttendancePage />} />
        <Route path="/giang-vien/lop-hoc-phan/:id/chuyen-can" element={<AttendanceSummaryPage />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute roles={['STUDENT']} />}>
      <Route element={<AppLayout />}>
        <Route path="/sinh-vien" element={<StudentDashboard />} />
        <Route path="/sinh-vien/dang-ky" element={<RegisterCoursesPage />} />
        <Route path="/sinh-vien/mon-da-dang-ky" element={<MyEnrollmentsPage />} />
        <Route path="/sinh-vien/thoi-khoa-bieu" element={<TimetablePage />} />
        <Route path="/sinh-vien/bang-diem" element={<TranscriptPage />} />
        <Route path="/sinh-vien/diem-danh" element={<MyAttendancePage />} />
      </Route>
    </Route>

    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);

export default AppRouter;
