import { Link } from 'react-router-dom';
import { LuAward, LuBookOpen, LuCalendarCheck, LuGraduationCap, LuLayers, LuTriangleAlert } from 'react-icons/lu';
import { Badge, Card, ErrorState, PageHeader, Spinner, StatCard } from '../../components/ui';
import WeeklySchedule from '../../components/academic/WeeklySchedule';
import { userDashboardApi } from '../../api/userDashboard.api';
import useFetch from '../../hooks/useFetch';
import { formatPercent } from '../../utils/format';
import { WARNING_TONE } from '../../utils/grade';

const StudentDashboard = () => {
  const { data, loading, error, reload } = useFetch(() => userDashboardApi.student(), []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { student, semester, stats, warnings, schedule } = data;

  return (
    <>
      <PageHeader
        title={`Xin chào, ${student?.fullName || 'bạn'}`}
        description={`${student?.studentCode} · Lớp ${student?.academicClass?.classCode} · ${student?.faculty?.name}${semester ? ` · ${semester.name} (${semester.academicYear})` : ''}`}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Môn đang học kỳ này" value={stats.currentSubjectCount} hint={`${stats.currentCredits}/${stats.maxCredits ?? '—'} tín chỉ`} icon={LuBookOpen} />
        <StatCard label="Tín chỉ tích lũy" value={stats.accumulatedCredits} icon={LuLayers} tone="info" />
        <StatCard
          label="GPA tích lũy (hệ 4)"
          value={stats.cumulativeGpa !== null ? stats.cumulativeGpa.toFixed(2) : '—'}
          hint={stats.classification ? `Xếp loại: ${stats.classification}` : 'Chưa có dữ liệu'}
          icon={LuAward}
          tone="success"
        />
        <StatCard
          label="Tỷ lệ chuyên cần"
          value={stats.attendanceRate !== null ? formatPercent(stats.attendanceRate) : '—'}
          hint="Trung bình các môn kỳ này"
          icon={LuCalendarCheck}
          tone={stats.attendanceRate !== null && stats.attendanceRate < 0.8 ? 'danger' : 'primary'}
        />
      </div>

      {warnings.length > 0 && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-red-700">
            <LuTriangleAlert className="h-4 w-4" />
            Cảnh báo chuyên cần
          </p>
          <ul className="mt-2 space-y-1.5">
            {warnings.map((item) => (
              <li key={item.courseSection.id} className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
                <Badge tone={WARNING_TONE[item.warningLevel]}>{formatPercent(item.absenceRate)} vắng</Badge>
                {item.courseSection.subject.name} ({item.courseSection.sectionCode})
              </li>
            ))}
          </ul>
          <Link to="/sinh-vien/diem-danh" className="mt-3 inline-block text-sm font-medium text-red-700 hover:underline">
            Xem lịch sử điểm danh
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-6">
        <Card title="Thời khóa biểu tuần" bodyClassName="p-0 sm:p-4">
          <WeeklySchedule entries={schedule.map((section) => ({ ...section, key: section.id }))} emptyTitle="Bạn chưa đăng ký môn học nào trong kỳ này" />
        </Card>
        <Card title="Truy cập nhanh" bodyClassName="grid gap-2 p-4 sm:grid-cols-3">
          {[
            { to: '/sinh-vien/dang-ky', label: 'Đăng ký học phần', icon: LuBookOpen },
            { to: '/sinh-vien/bang-diem', label: 'Bảng điểm & GPA', icon: LuGraduationCap },
            { to: '/sinh-vien/diem-danh', label: 'Lịch sử điểm danh', icon: LuCalendarCheck },
          ].map((item) => (
            <Link key={item.to} to={item.to} className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:border-primary-600 hover:text-primary-700">
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </Card>
      </div>
    </>
  );
};

export default StudentDashboard;
