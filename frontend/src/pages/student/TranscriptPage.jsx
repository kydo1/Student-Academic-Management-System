import { LuAward, LuGraduationCap, LuLayers } from 'react-icons/lu';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Spinner, StatCard, StatusBadge, Table } from '../../components/ui';
import { scoresApi } from '../../api/scores.api';
import useFetch from '../../hooks/useFetch';
import { SEMESTER_STATUS } from '../../utils/constants';
import { formatScore } from '../../utils/format';
import { letterTone } from '../../utils/grade';

const columns = [
  { key: 'index', title: 'STT', width: 56, render: (_, index) => index + 1 },
  {
    key: 'subject',
    title: 'Môn học',
    render: (row) => (
      <div>
        <p className="font-medium text-slate-900">{row.subject.name}</p>
        <p className="text-xs text-slate-500">
          {row.subject.subjectCode} · {row.courseSection.sectionCode}
        </p>
      </div>
    ),
  },
  { key: 'credits', title: 'TC', className: 'text-center', render: (row) => row.subject.credits },
  { key: 'attendanceScore', title: 'CC', className: 'text-center', render: (row) => formatScore(row.attendanceScore, 2) },
  { key: 'midtermScore', title: 'GK', className: 'text-center', render: (row) => formatScore(row.midtermScore, 2) },
  { key: 'finalScore', title: 'CK', className: 'text-center', render: (row) => formatScore(row.finalScore, 2) },
  { key: 'totalScore', title: 'Tổng kết', className: 'text-center font-semibold text-slate-900', render: (row) => formatScore(row.totalScore) },
  { key: 'letterGrade', title: 'Chữ', className: 'text-center', render: (row) => (row.letterGrade ? <Badge tone={letterTone(row.letterGrade)}>{row.letterGrade}</Badge> : '—') },
  { key: 'gradePoint', title: 'Hệ 4', className: 'text-center', render: (row) => formatScore(row.gradePoint) },
  {
    key: 'result',
    title: 'Kết quả',
    render: (row) =>
      row.totalScore === null ? <Badge>Chưa có</Badge> : row.isPassed ? <Badge tone="success">Đạt</Badge> : <Badge tone="danger">Không đạt</Badge>,
  },
];

const TranscriptPage = () => {
  const { data, loading, error, reload } = useFetch(() => scoresApi.mine(), []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const semesters = [...data.semesters].reverse();

  return (
    <>
      <PageHeader title="Bảng điểm & GPA" description="Điểm thành phần, điểm tổng kết và GPA theo từng học kỳ" />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="GPA tích lũy (hệ 4)" value={data.cumulativeGpa !== null ? data.cumulativeGpa.toFixed(2) : '—'} icon={LuAward} tone="success" />
        <StatCard label="Tín chỉ tích lũy" value={data.accumulatedCredits} icon={LuLayers} />
        <StatCard label="Xếp loại học lực" value={data.classification || '—'} icon={LuGraduationCap} tone="info" />
      </div>
      {semesters.length === 0 && (
        <Card>
          <EmptyState title="Chưa có dữ liệu điểm học tập" />
        </Card>
      )}
      <div className="space-y-6">
        {semesters.map((group) => (
          <Card
            key={group.semester.id}
            title={`${group.semester.name} (${group.semester.academicYear})`}
            description={`${group.items.length} môn · ${group.totalCredits} tín chỉ`}
            actions={
              <>
                <StatusBadge map={SEMESTER_STATUS} value={group.semester.status} />
                <span className="rounded-lg bg-primary-50 px-3 py-1 text-sm font-semibold text-primary-700">
                  GPA học kỳ: {group.gpa !== null ? group.gpa.toFixed(2) : '—'}
                </span>
              </>
            }
            bodyClassName="p-0"
          >
            <Table columns={columns} data={group.items} rowKey="enrollmentId" />
          </Card>
        ))}
      </div>
    </>
  );
};

export default TranscriptPage;
