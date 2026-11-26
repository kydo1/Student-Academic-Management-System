import { Link, useParams } from 'react-router-dom';
import { LuArrowLeft, LuAward, LuBookOpen, LuCalendarCheck, LuTrendingUp } from 'react-icons/lu';
import { studentsApi } from '../../api/students.api';
import useFetch from '../../hooks/useFetch';
import { ENROLLMENT_STATUS, GENDER_LABELS, SEMESTER_STATUS, STUDENT_STATUS } from '../../utils/constants';
import { formatDate, formatPercent, formatScore } from '../../utils/format';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Spinner, StatCard, StatusBadge, Table } from '../../components/ui';

const WARNING_TONES = { danger: 'danger', warning: 'warning', normal: 'success', ok: 'success', none: 'success' };

const scoreColumns = [
  { key: 'subjectCode', title: 'Mã môn', render: (row) => row.subject?.subjectCode, className: 'font-medium text-slate-900' },
  { key: 'subjectName', title: 'Tên môn', render: (row) => row.subject?.name },
  { key: 'credits', title: 'TC', render: (row) => row.subject?.credits },
  { key: 'attendanceScore', title: 'CC', render: (row) => formatScore(row.attendanceScore, 2) },
  { key: 'midtermScore', title: 'GK', render: (row) => formatScore(row.midtermScore, 2) },
  { key: 'finalScore', title: 'CK', render: (row) => formatScore(row.finalScore, 2) },
  { key: 'totalScore', title: 'Tổng', render: (row) => <span className="font-semibold">{formatScore(row.totalScore)}</span> },
  { key: 'letterGrade', title: 'Chữ', render: (row) => row.letterGrade || '—' },
  {
    key: 'result',
    title: 'Kết quả',
    render: (row) =>
      row.totalScore === null || row.totalScore === undefined ? (
        <Badge>Chưa có điểm</Badge>
      ) : row.isPassed ? (
        <Badge tone="success">Đạt</Badge>
      ) : (
        <Badge tone="danger">Không đạt</Badge>
      ),
  },
];

const attendanceColumns = [
  { key: 'section', title: 'Lớp học phần', render: (row) => row.courseSection?.sectionCode, className: 'font-medium text-slate-900' },
  { key: 'subject', title: 'Môn học', render: (row) => row.courseSection?.subject?.name },
  { key: 'semester', title: 'Học kỳ', render: (row) => (row.courseSection?.semester ? `${row.courseSection.semester.name} ${row.courseSection.semester.academicYear}` : '—') },
  { key: 'totalSessions', title: 'Số buổi' },
  { key: 'present', title: 'Có mặt' },
  { key: 'absent', title: 'Vắng' },
  { key: 'late', title: 'Muộn' },
  { key: 'excused', title: 'Có phép' },
  {
    key: 'absenceRate',
    title: 'Tỷ lệ vắng',
    render: (row) => <Badge tone={WARNING_TONES[row.warningLevel] || 'neutral'}>{formatPercent(row.absenceRate)}</Badge>,
  },
];

const InfoItem = ({ label, children }) => (
  <div>
    <dt className="text-slate-500">{label}</dt>
    <dd className="mt-1 font-medium text-slate-900">{children || '—'}</dd>
  </div>
);

const StudentDetailPage = () => {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => studentsApi.academicProfile(id), [id]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { student, enrollments = [], academic, attendance } = data;
  const semesters = academic?.semesters || [];
  const attendanceRows = Array.isArray(attendance) ? attendance : attendance?.items || [];
  const registeredNow = enrollments.filter((item) => item.status === 'REGISTERED');
  const averageAbsence = attendanceRows.length
    ? attendanceRows.reduce((sum, row) => sum + (Number(row.absenceRate) || 0), 0) / attendanceRows.length
    : null;

  return (
    <div>
      <Link to="/admin/sinh-vien" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary-700">
        <LuArrowLeft className="h-4 w-4" /> Quay lại danh sách sinh viên
      </Link>
      <PageHeader title={student.fullName} description={`${student.studentCode} · ${student.academicClass?.classCode || ''} · ${student.faculty?.name || ''}`} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="GPA tích lũy" value={academic?.cumulativeGpa !== undefined ? formatScore(academic.cumulativeGpa, 2) : '—'} hint={academic?.classification} icon={LuTrendingUp} />
        <StatCard label="Tín chỉ tích lũy" value={academic?.accumulatedCredits ?? '—'} icon={LuAward} tone="success" />
        <StatCard label="Môn đang học" value={registeredNow.length} icon={LuBookOpen} tone="info" />
        <StatCard
          label="Tỷ lệ vắng trung bình"
          value={averageAbsence === null ? '—' : formatPercent(averageAbsence)}
          icon={LuCalendarCheck}
          tone={averageAbsence > 0.2 ? 'danger' : averageAbsence > 0.1 ? 'warning' : 'success'}
        />
      </div>

      <Card title="Thông tin hồ sơ" className="mb-6">
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <InfoItem label="Email">{student.user?.email}</InfoItem>
          <InfoItem label="Điện thoại">{student.phone}</InfoItem>
          <InfoItem label="Ngày sinh">{formatDate(student.dob)}</InfoItem>
          <InfoItem label="Giới tính">{GENDER_LABELS[student.gender]}</InfoItem>
          <InfoItem label="Lớp">{student.academicClass ? `${student.academicClass.classCode} - ${student.academicClass.name}` : null}</InfoItem>
          <InfoItem label="Niên khóa">{student.academicClass?.academicYear}</InfoItem>
          <InfoItem label="Trạng thái">
            <StatusBadge map={STUDENT_STATUS} value={student.status} />
          </InfoItem>
          <InfoItem label="Tài khoản">{student.user?.isActive ? <Badge tone="success">Hoạt động</Badge> : <Badge tone="danger">Đã khóa</Badge>}</InfoItem>
          <InfoItem label="Địa chỉ">{student.address}</InfoItem>
        </dl>
      </Card>

      <div className="mb-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Bảng điểm theo học kỳ</h2>
        {semesters.length === 0 && (
          <Card>
            <EmptyState title="Chưa có dữ liệu điểm học tập" />
          </Card>
        )}
        {semesters.map((group) => (
          <Card
            key={group.semester?.id}
            title={`${group.semester?.name} ${group.semester?.academicYear}`}
            actions={
              <>
                <StatusBadge map={SEMESTER_STATUS} value={group.semester?.status} />
                <Badge tone="primary">GPA kỳ: {group.gpa === null || group.gpa === undefined ? '—' : formatScore(group.gpa, 2)}</Badge>
                <Badge>{group.totalCredits ?? 0} tín chỉ</Badge>
              </>
            }
            bodyClassName="p-0"
          >
            <Table columns={scoreColumns} data={group.items || group.courses || []} rowKey="enrollmentId" emptyTitle="Chưa có môn học" />
          </Card>
        ))}
      </div>

      <Card title="Đăng ký học phần" className="mb-6" bodyClassName="p-0">
        <Table
          columns={[
            { key: 'section', title: 'Lớp HP', render: (row) => row.courseSection?.sectionCode, className: 'font-medium text-slate-900' },
            { key: 'subject', title: 'Môn học', render: (row) => row.courseSection?.subject?.name },
            { key: 'credits', title: 'TC', render: (row) => row.courseSection?.subject?.credits },
            { key: 'semester', title: 'Học kỳ', render: (row) => `${row.courseSection?.semester?.name} ${row.courseSection?.semester?.academicYear}` },
            { key: 'teacher', title: 'Giảng viên', render: (row) => row.courseSection?.teacher?.fullName },
            { key: 'registeredAt', title: 'Ngày đăng ký', render: (row) => formatDate(row.registeredAt) },
            { key: 'status', title: 'Trạng thái', render: (row) => <StatusBadge map={ENROLLMENT_STATUS} value={row.status} /> },
          ]}
          data={enrollments}
          emptyTitle="Sinh viên chưa đăng ký học phần nào"
        />
      </Card>

      <Card title="Chuyên cần theo lớp học phần" bodyClassName="p-0">
        <Table
          columns={attendanceColumns}
          data={attendanceRows}
          rowKey={(row) => row.courseSection?.id}
          emptyTitle="Chưa có ghi nhận điểm danh"
        />
      </Card>
    </div>
  );
};

export default StudentDetailPage;
