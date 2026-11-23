import { useParams } from 'react-router-dom';
import { Badge, Card, ErrorState, Spinner, StatCard, Table } from '../../components/ui';
import { LuCalendarCheck, LuTriangleAlert, LuUsers } from 'react-icons/lu';
import SectionHeader from '../../components/academic/SectionHeader';
import { attendanceApi } from '../../api/attendance.api';
import useFetch from '../../hooks/useFetch';
import { formatPercent, formatScore } from '../../utils/format';
import { WARNING_LABEL, WARNING_TONE } from '../../utils/grade';

const AttendanceSummaryPage = () => {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => attendanceApi.summary(id), [id]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const columns = [
    { key: 'index', title: 'STT', width: 60, render: (_, index) => index + 1 },
    {
      key: 'student',
      title: 'Sinh viên',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.student.fullName}</p>
          <p className="text-xs text-slate-500">{row.student.studentCode}</p>
        </div>
      ),
    },
    { key: 'present', title: 'Có mặt', className: 'text-center' },
    { key: 'absent', title: 'Vắng', className: 'text-center' },
    { key: 'late', title: 'Đi muộn', className: 'text-center' },
    { key: 'excused', title: 'Có phép', className: 'text-center' },
    {
      key: 'absenceRate',
      title: 'Tỷ lệ vắng',
      className: 'text-center',
      render: (row) => <span className={row.warningLevel === 'danger' ? 'font-semibold text-red-600' : ''}>{formatPercent(row.absenceRate)}</span>,
    },
    { key: 'warning', title: 'Tình trạng', render: (row) => <Badge tone={WARNING_TONE[row.warningLevel]}>{WARNING_LABEL[row.warningLevel]}</Badge> },
    { key: 'suggested', title: 'Điểm CC gợi ý', className: 'text-center font-medium', render: (row) => formatScore(row.suggestedAttendanceScore) },
  ];

  return (
    <>
      <SectionHeader section={data.courseSection} enrolledCount={data.students.length} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Tổng số buổi" value={data.totalSessions} icon={LuCalendarCheck} />
        <StatCard label="Sinh viên" value={data.students.length} icon={LuUsers} tone="info" />
        <StatCard label="Vắng quá 20%" value={data.warningCount} icon={LuTriangleAlert} tone={data.warningCount ? 'danger' : 'success'} />
      </div>
      <Card title="Thống kê chuyên cần" description="Tỷ lệ vắng = (Vắng + 0.5 × Đi muộn) / Tổng số buổi. Vắng có phép không tính." bodyClassName="p-0">
        <Table columns={columns} data={data.students} rowKey="enrollmentId" emptyTitle="Lớp chưa có sinh viên" />
      </Card>
    </>
  );
};

export default AttendanceSummaryPage;
