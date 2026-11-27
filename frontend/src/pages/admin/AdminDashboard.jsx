import { Link } from 'react-router-dom';
import { LuBookOpen, LuBuilding2, LuCalendarRange, LuGraduationCap, LuLayers, LuSchool, LuUsers } from 'react-icons/lu';
import { adminDashboardApi } from '../../api/adminDashboard.api';
import useFetch from '../../hooks/useFetch';
import { Card, ErrorState, PageHeader, Spinner, StatCard, Table } from '../../components/ui';
import SemesterBand from '../../components/admin/SemesterBand';

const FillBar = ({ value, max }) => {
  const ratio = max ? Math.min(1, value / max) : 0;
  const tone = ratio >= 0.9 ? 'bg-red-600' : ratio >= 0.7 ? 'bg-amber-500' : 'bg-primary-700';
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${ratio * 100}%` }} />
      </div>
      <span className="whitespace-nowrap text-xs text-slate-600">
        {value}/{max}
      </span>
    </div>
  );
};

const AdminDashboard = () => {
  const { data, loading, error, reload } = useFetch(() => adminDashboardApi.get(), []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) return <ErrorState message={error || 'Không thể tải dữ liệu thống kê'} onRetry={reload} />;

  const { totals, currentSemester, currentSemesterStats, topSections, faculties } = data;

  const sectionColumns = [
    { key: 'sectionCode', title: 'Lớp HP', className: 'font-medium text-slate-900' },
    { key: 'subjectName', title: 'Môn học' },
    { key: 'credits', title: 'TC' },
    { key: 'teacherName', title: 'Giảng viên' },
    { key: 'fill', title: 'Sĩ số', render: (row) => <FillBar value={row.enrolledCount} max={row.maxStudents} /> },
  ];

  const facultyColumns = [
    { key: 'facultyCode', title: 'Mã', className: 'font-medium text-slate-900' },
    { key: 'name', title: 'Khoa' },
    { key: 'classes', title: 'Lớp' },
    { key: 'students', title: 'Sinh viên' },
  ];

  return (
    <div>
      <PageHeader title="Tổng quan hệ thống" description="Tình hình học kỳ hiện tại và quy mô đào tạo toàn trường." />

      <SemesterBand semester={currentSemester} stats={currentSemesterStats} activeStudents={totals.activeStudents} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Sinh viên đang học" value={totals.activeStudents} hint={`Tổng ${totals.totalStudents} hồ sơ`} icon={LuGraduationCap} />
        <StatCard label="Giảng viên" value={totals.teachers} icon={LuUsers} tone="info" />
        <StatCard label="Khoa / Lớp hành chính" value={`${totals.faculties} / ${totals.classes}`} icon={LuBuilding2} tone="neutral" />
        <StatCard label="Môn học" value={totals.subjects} icon={LuBookOpen} tone="success" />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card
          title="Lớp học phần đông nhất"
          description="5 lớp có nhiều sinh viên đăng ký nhất trong học kỳ hiện tại"
          className="lg:col-span-2"
          bodyClassName="p-0"
        >
          <Table columns={sectionColumns} data={topSections} emptyTitle="Chưa có lớp học phần" />
        </Card>
        <Card title="Lối tắt">
          <div className="grid gap-2">
            {[
              { to: '/admin/sinh-vien', label: 'Quản lý sinh viên', icon: LuGraduationCap },
              { to: '/admin/lop-hoc-phan', label: 'Mở lớp học phần', icon: LuLayers },
              { to: '/admin/lop', label: 'Lớp hành chính', icon: LuSchool },
              { to: '/admin/hoc-ky', label: 'Học kỳ', icon: LuCalendarRange },
            ].map((item) => (
              <Link key={item.to} to={item.to} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:border-primary-600 hover:text-primary-700">
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </div>
          {totals.lockedAccounts > 0 && (
            <p className="mt-4 text-xs text-slate-500">
              Có {totals.lockedAccounts} tài khoản đang bị khóa.{' '}
              <Link to="/admin/tai-khoan" className="text-primary-700 hover:underline">
                Xem
              </Link>
            </p>
          )}
        </Card>
      </div>

      <Card title="Phân bố theo khoa" bodyClassName="p-0">
        <Table columns={facultyColumns} data={faculties} emptyTitle="Chưa có khoa" />
      </Card>
    </div>
  );
};

export default AdminDashboard;
