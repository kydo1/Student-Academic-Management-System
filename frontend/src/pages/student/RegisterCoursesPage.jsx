import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { LuCirclePlus, LuUndo2 } from 'react-icons/lu';
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, PageHeader, SearchInput, Spinner, Table } from '../../components/ui';
import { courseSectionsApi } from '../../api/courseSections.api';
import { enrollmentsApi } from '../../api/enrollments.api';
import { getErrorMessage } from '../../api/client';
import useDebounce from '../../hooks/useDebounce';
import { formatSchedule } from '../../utils/format';

const RegisterCoursesPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [pendingId, setPendingId] = useState(null);
  const [dropping, setDropping] = useState(null);

  const load = async () => {
    setError(null);
    try {
      setData(await courseSectionsApi.listOpen());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const items = useMemo(() => {
    const keyword = debouncedSearch.trim().toLowerCase();
    const list = data?.items || [];
    if (!keyword) return list;
    return list.filter(
      (item) =>
        item.sectionCode.toLowerCase().includes(keyword) ||
        item.subject.name.toLowerCase().includes(keyword) ||
        item.subject.subjectCode.toLowerCase().includes(keyword),
    );
  }, [data, debouncedSearch]);

  const handleRegister = async (section) => {
    setPendingId(section.id);
    try {
      await enrollmentsApi.register(section.id);
      toast.success(`Đăng ký môn ${section.subject.name} thành công`);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPendingId(null);
    }
  };

  const handleDrop = async () => {
    setPendingId(dropping.id);
    try {
      await enrollmentsApi.drop(dropping.myEnrollmentId);
      toast.success('Hủy môn học thành công');
      setDropping(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPendingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={load} />;

  if (!data.semester) {
    return (
      <>
        <PageHeader title="Đăng ký học phần" />
        <Card>
          <EmptyState title="Hiện tại không phải đợt đăng ký môn học" description="Chưa có học kỳ nào đang hoạt động. Vui lòng quay lại sau." />
        </Card>
      </>
    );
  }

  const maxCredits = data.semester.maxCredits;
  const ratio = Math.min(100, Math.round((data.registeredCredits / maxCredits) * 100));

  const columns = [
    {
      key: 'subject',
      title: 'Môn học',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.subject.name}</p>
          <p className="text-xs text-slate-500">
            {row.sectionCode} · {row.subject.subjectCode}
          </p>
        </div>
      ),
    },
    { key: 'credits', title: 'Tín chỉ', className: 'text-center', render: (row) => row.subject.credits },
    { key: 'teacher', title: 'Giảng viên', render: (row) => row.teacher.fullName },
    {
      key: 'schedule',
      title: 'Lịch học',
      render: (row) => (
        <div>
          <p>{formatSchedule(row)}</p>
          <p className="text-xs text-slate-500">Phòng {row.room || '—'}</p>
        </div>
      ),
    },
    {
      key: 'capacity',
      title: 'Sĩ số',
      className: 'text-center',
      render: (row) => (
        <span className={row.enrolledCount >= row.maxStudents ? 'font-medium text-red-600' : ''}>
          {row.enrolledCount}/{row.maxStudents}
        </span>
      ),
    },
    {
      key: 'note',
      title: 'Ghi chú',
      render: (row) => {
        if (row.isRegistered) return <Badge tone="success">Đã đăng ký</Badge>;
        if (row.isSubjectPassed) return <Badge tone="info">Đã hoàn thành môn</Badge>;
        if (row.isSubjectRegistered) return <Badge tone="neutral">Đã đăng ký lớp khác</Badge>;
        if (row.enrolledCount >= row.maxStudents) return <Badge tone="danger">Hết chỗ</Badge>;
        if (row.hasConflict) return <Badge tone="warning">Trùng lịch</Badge>;
        return null;
      },
    },
    {
      key: 'actions',
      title: '',
      className: 'text-right',
      render: (row) =>
        row.isRegistered ? (
          <Button size="sm" variant="secondary" icon={LuUndo2} loading={pendingId === row.id} onClick={() => setDropping(row)}>
            Hủy
          </Button>
        ) : (
          <Button size="sm" icon={LuCirclePlus} loading={pendingId === row.id} disabled={pendingId !== null} onClick={() => handleRegister(row)}>
            Đăng ký
          </Button>
        ),
    },
  ];

  return (
    <>
      <PageHeader title="Đăng ký học phần" description={`${data.semester.name} (${data.semester.academicYear})`} />
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm text-slate-500">Tín chỉ đã đăng ký</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">
              {data.registeredCredits}
              <span className="text-base font-normal text-slate-500"> / {maxCredits} tín chỉ</span>
            </p>
          </div>
          <p className="text-sm text-slate-500">Còn có thể đăng ký {Math.max(0, maxCredits - data.registeredCredits)} tín chỉ</p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${ratio >= 100 ? 'bg-red-600' : ratio >= 80 ? 'bg-amber-500' : 'bg-primary-700'}`} style={{ width: `${ratio}%` }} />
        </div>
      </div>
      <Card title="Lớp học phần đang mở" actions={<SearchInput className="w-72" value={search} onChange={setSearch} placeholder="Tìm mã lớp, mã môn, tên môn" />} bodyClassName="p-0">
        <Table columns={columns} data={items} emptyTitle="Không có lớp học phần nào phù hợp" />
      </Card>
      <ConfirmDialog
        open={Boolean(dropping)}
        title="Hủy đăng ký môn học"
        message={`Bạn có chắc muốn hủy đăng ký lớp ${dropping?.sectionCode} - ${dropping?.subject.name}?`}
        confirmText="Hủy môn"
        loading={pendingId !== null}
        onConfirm={handleDrop}
        onClose={() => setDropping(null)}
      />
    </>
  );
};

export default RegisterCoursesPage;
