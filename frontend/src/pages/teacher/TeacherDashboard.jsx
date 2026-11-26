import { Link } from 'react-router-dom';
import { LuBookOpen, LuCalendarCheck, LuLayers, LuNotebookPen, LuUsers } from 'react-icons/lu';
import { Badge, Card, ErrorState, PageHeader, Spinner, StatCard } from '../../components/ui';
import WeeklySchedule from '../../components/academic/WeeklySchedule';
import { userDashboardApi } from '../../api/userDashboard.api';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { formatSchedule } from '../../utils/format';

const TeacherDashboard = () => {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => userDashboardApi.teacher(), []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { stats, schedule, semester } = data;

  return (
    <>
      <PageHeader
        title={`Xin chào, ${user?.displayName || 'giảng viên'}`}
        description={semester ? `Tổng quan giảng dạy ${semester.name} (${semester.academicYear})` : 'Chưa có học kỳ nào'}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Lớp học phần" value={stats.sectionCount} icon={LuLayers} />
        <StatCard label="Sinh viên đang dạy" value={stats.studentCount} icon={LuUsers} tone="success" />
        <StatCard label="Môn học đảm nhận" value={stats.subjectCount} icon={LuBookOpen} tone="info" />
        <StatCard label="Buổi đã điểm danh" value={stats.sessionCount} icon={LuCalendarCheck} tone="neutral" />
        <StatCard
          label="Bảng điểm chưa đủ"
          value={stats.incompleteGradeSections}
          icon={LuNotebookPen}
          tone={stats.incompleteGradeSections ? 'warning' : 'success'}
          hint="Số lớp còn sinh viên chưa có điểm tổng kết"
        />
      </div>

      <div className="mt-6 grid gap-6">
        <Card title="Lịch dạy trong tuần" bodyClassName="p-0 sm:p-4">
          <WeeklySchedule
            entries={schedule.map((section) => ({ ...section, key: section.id }))}
            subtitle={(entry) => `${entry.enrolledCount} sinh viên`}
            emptyTitle="Bạn chưa được phân công lớp học phần nào trong kỳ này"
          />
        </Card>
        <Card title="Lớp học phần của tôi" bodyClassName="divide-y divide-slate-100">
          {schedule.length === 0 && <p className="p-5 text-sm text-slate-500">Bạn chưa có lớp học phần nào trong kỳ này.</p>}
          {schedule.map((section) => (
            <Link key={section.id} to={`/giang-vien/lop-hoc-phan/${section.id}`} className="block px-5 py-3 hover:bg-slate-50">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-slate-900">{section.subject.name}</p>
                {section.hasIncompleteGrades && <Badge tone="warning">Chưa đủ điểm</Badge>}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {section.sectionCode} · {formatSchedule(section)} · {section.enrolledCount}/{section.maxStudents} SV
              </p>
            </Link>
          ))}
        </Card>
      </div>
    </>
  );
};

export default TeacherDashboard;
