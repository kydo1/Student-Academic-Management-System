import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { LuUndo2 } from 'react-icons/lu';
import { Button, Card, ConfirmDialog, ErrorState, PageHeader, Select, StatusBadge, Table } from '../../components/ui';
import { enrollmentsApi } from '../../api/enrollments.api';
import { getErrorMessage } from '../../api/client';
import useSemesters from '../../hooks/useSemesters';
import { ENROLLMENT_STATUS } from '../../utils/constants';
import { formatDateTime, formatSchedule } from '../../utils/format';

const MyEnrollmentsPage = () => {
  const { options, semesterId, setSemesterId, loading: semestersLoading } = useSemesters();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dropping, setDropping] = useState(null);
  const [dropLoading, setDropLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await enrollmentsApi.mine({ semesterId: semesterId || undefined, includeDropped: true }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!semestersLoading) load();
  }, [semesterId, semestersLoading]);

  const handleDrop = async () => {
    setDropLoading(true);
    try {
      await enrollmentsApi.drop(dropping.id);
      toast.success('Hủy môn học thành công');
      setDropping(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDropLoading(false);
    }
  };

  const canDrop = data?.semester?.status === 'ACTIVE';

  const columns = [
    { key: 'index', title: 'STT', width: 60, render: (_, index) => index + 1 },
    {
      key: 'subject',
      title: 'Môn học',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.courseSection.subject.name}</p>
          <p className="text-xs text-slate-500">
            {row.courseSection.sectionCode} · {row.courseSection.subject.subjectCode}
          </p>
        </div>
      ),
    },
    { key: 'credits', title: 'Tín chỉ', className: 'text-center', render: (row) => row.courseSection.subject.credits },
    { key: 'teacher', title: 'Giảng viên', render: (row) => row.courseSection.teacher.fullName },
    { key: 'schedule', title: 'Lịch học', render: (row) => `${formatSchedule(row.courseSection)} · ${row.courseSection.room || '—'}` },
    { key: 'registeredAt', title: 'Đăng ký lúc', render: (row) => formatDateTime(row.registeredAt) },
    { key: 'status', title: 'Trạng thái', render: (row) => <StatusBadge map={ENROLLMENT_STATUS} value={row.status} /> },
    {
      key: 'actions',
      title: '',
      className: 'text-right',
      render: (row) =>
        canDrop && row.status === 'REGISTERED' ? (
          <Button size="sm" variant="secondary" icon={LuUndo2} onClick={() => setDropping(row)}>
            Hủy môn
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title="Môn học đã đăng ký"
        description={data?.semester ? `Tổng ${data.totalCredits}/${data.maxCredits} tín chỉ trong ${data.semester.name} (${data.semester.academicYear})` : undefined}
        actions={<Select className="w-64" options={options} value={semesterId} onChange={(event) => setSemesterId(event.target.value)} aria-label="Học kỳ" />}
      />
      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <Card bodyClassName="p-0">
          <Table columns={columns} data={data?.items || []} loading={loading} emptyTitle="Bạn chưa đăng ký môn học nào trong kỳ này" />
          {data?.items?.length > 0 && (
            <div className="flex justify-end border-t border-slate-200 px-4 py-3 text-sm">
              <span className="text-slate-500">Tổng số tín chỉ:</span>
              <span className="ml-2 font-semibold text-slate-900">{data.totalCredits}</span>
            </div>
          )}
        </Card>
      )}
      <ConfirmDialog
        open={Boolean(dropping)}
        title="Hủy đăng ký môn học"
        message={`Bạn có chắc muốn hủy lớp ${dropping?.courseSection.sectionCode} - ${dropping?.courseSection.subject.name}?`}
        confirmText="Hủy môn"
        loading={dropLoading}
        onConfirm={handleDrop}
        onClose={() => setDropping(null)}
      />
    </>
  );
};

export default MyEnrollmentsPage;
