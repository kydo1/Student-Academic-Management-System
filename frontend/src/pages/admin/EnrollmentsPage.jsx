import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { LuPlus, LuUndo2 } from 'react-icons/lu';
import { Button, Card, ConfirmDialog, Modal, PageHeader, Pagination, SearchInput, Select, StatusBadge, Table } from '../../components/ui';
import { enrollmentsApi } from '../../api/enrollments.api';
import { courseSectionsApi } from '../../api/courseSections.api';
import { studentsApi } from '../../api/students.api';
import { getErrorMessage } from '../../api/client';
import useSemesters from '../../hooks/useSemesters';
import useDebounce from '../../hooks/useDebounce';
import { ENROLLMENT_STATUS, toOptions } from '../../utils/constants';
import { formatDateTime, formatSchedule } from '../../utils/format';

const EnrollmentsPage = () => {
  const { options: semesterOptions, semesterId, setSemesterId, selected } = useSemesters();
  const [sections, setSections] = useState([]);
  const [sectionId, setSectionId] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ items: [], pagination: null, loading: true, error: null });
  const [dropping, setDropping] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [creating, setCreating] = useState(null);
  const [studentOptions, setStudentOptions] = useState([]);
  const [studentSearch, setStudentSearch] = useState('');
  const debouncedStudentSearch = useDebounce(studentSearch);

  useEffect(() => {
    setSectionId('');
    if (!semesterId) return setSections([]);
    courseSectionsApi.list({ semesterId, limit: 100 }).then(({ items }) => setSections(items)).catch(() => setSections([]));
  }, [semesterId]);

  useEffect(() => {
    if (!creating) return;
    studentsApi
      .list({ limit: 10, status: 'ACTIVE', search: debouncedStudentSearch || undefined })
      .then(({ items }) => setStudentOptions(items))
      .catch(() => setStudentOptions([]));
  }, [creating, debouncedStudentSearch]);

  const load = async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await enrollmentsApi.list({
        page,
        limit: 10,
        semesterId: semesterId || undefined,
        courseSectionId: sectionId || undefined,
        status: status || undefined,
        search: debouncedSearch || undefined,
      });
      setState({ ...result, loading: false, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: getErrorMessage(error) }));
    }
  };

  useEffect(() => {
    load();
  }, [page, semesterId, sectionId, status, debouncedSearch]);

  useEffect(() => setPage(1), [semesterId, sectionId, status, debouncedSearch]);

  const handleDrop = async () => {
    setActionLoading(true);
    try {
      await enrollmentsApi.drop(dropping.id);
      toast.success('Hủy đăng ký thành công');
      setDropping(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!creating.studentId || !creating.courseSectionId) return toast.error('Vui lòng chọn sinh viên và lớp học phần');
    setActionLoading(true);
    try {
      await enrollmentsApi.create({ studentId: Number(creating.studentId), courseSectionId: Number(creating.courseSectionId) });
      toast.success('Đăng ký môn học thành công');
      setCreating(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'student',
      title: 'Sinh viên',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.student.fullName}</p>
          <p className="text-xs text-slate-500">
            {row.student.studentCode} · {row.student.academicClass?.classCode}
          </p>
        </div>
      ),
    },
    {
      key: 'section',
      title: 'Lớp học phần',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.courseSection.subject.name}</p>
          <p className="text-xs text-slate-500">
            {row.courseSection.sectionCode} · {row.courseSection.subject.credits} TC · {formatSchedule(row.courseSection)}
          </p>
        </div>
      ),
    },
    { key: 'semester', title: 'Học kỳ', render: (row) => `${row.courseSection.semester.name} (${row.courseSection.semester.academicYear})` },
    { key: 'registeredAt', title: 'Thời điểm đăng ký', render: (row) => formatDateTime(row.registeredAt) },
    { key: 'status', title: 'Trạng thái', render: (row) => <StatusBadge map={ENROLLMENT_STATUS} value={row.status} /> },
    {
      key: 'actions',
      title: '',
      className: 'text-right',
      render: (row) =>
        row.status === 'REGISTERED' && row.courseSection.semester.status === 'ACTIVE' ? (
          <Button size="sm" variant="secondary" icon={LuUndo2} onClick={() => setDropping(row)}>
            Hủy
          </Button>
        ) : null,
    },
  ];

  const canRegister = selected?.status === 'ACTIVE';

  return (
    <>
      <PageHeader
        title="Quản lý đăng ký môn học"
        description="Theo dõi đăng ký học phần theo học kỳ, lớp học phần hoặc sinh viên"
        actions={
          <Button icon={LuPlus} disabled={!canRegister} onClick={() => setCreating({ studentId: '', courseSectionId: '' })} title={canRegister ? '' : 'Chỉ đăng ký hộ trong học kỳ đang hoạt động'}>
            Đăng ký hộ
          </Button>
        }
      />
      <Card bodyClassName="p-0">
        <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-4">
          <Select options={semesterOptions} placeholder="Tất cả học kỳ" value={semesterId} onChange={(event) => setSemesterId(event.target.value)} aria-label="Học kỳ" />
          <Select
            options={sections.map((item) => ({ value: String(item.id), label: `${item.sectionCode} - ${item.subject.name}` }))}
            placeholder="Tất cả lớp học phần"
            value={sectionId}
            onChange={(event) => setSectionId(event.target.value)}
            aria-label="Lớp học phần"
          />
          <Select options={toOptions(ENROLLMENT_STATUS)} placeholder="Tất cả trạng thái" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Trạng thái" />
          <SearchInput value={search} onChange={setSearch} placeholder="Tìm mã SV, họ tên" />
        </div>
        <Table columns={columns} data={state.items} loading={state.loading} error={state.error} onRetry={load} emptyTitle="Chưa có đăng ký nào" />
        <Pagination pagination={state.pagination} onChange={setPage} />
      </Card>

      <ConfirmDialog
        open={Boolean(dropping)}
        title="Hủy đăng ký môn học"
        message={`Hủy đăng ký lớp ${dropping?.courseSection.sectionCode} của sinh viên ${dropping?.student.fullName}?`}
        confirmText="Hủy đăng ký"
        loading={actionLoading}
        onConfirm={handleDrop}
        onClose={() => setDropping(null)}
      />

      <Modal
        open={Boolean(creating)}
        title="Đăng ký môn học cho sinh viên"
        onClose={() => setCreating(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(null)}>Hủy</Button>
            <Button type="submit" form="admin-enroll-form" loading={actionLoading}>Đăng ký</Button>
          </>
        }
      >
        {creating && (
          <form id="admin-enroll-form" onSubmit={handleCreate} className="space-y-4">
            <SearchInput value={studentSearch} onChange={setStudentSearch} placeholder="Tìm sinh viên theo mã hoặc tên" />
            <Select
              label="Sinh viên"
              required
              placeholder="Chọn sinh viên"
              options={studentOptions.map((item) => ({ value: String(item.id), label: `${item.studentCode} - ${item.fullName}` }))}
              value={creating.studentId}
              onChange={(event) => setCreating((prev) => ({ ...prev, studentId: event.target.value }))}
            />
            <Select
              label="Lớp học phần"
              required
              placeholder="Chọn lớp học phần"
              options={sections
                .filter((item) => item.status === 'OPEN')
                .map((item) => ({ value: String(item.id), label: `${item.sectionCode} - ${item.subject.name} (${item.enrolledCount}/${item.maxStudents})` }))}
              value={creating.courseSectionId}
              onChange={(event) => setCreating((prev) => ({ ...prev, courseSectionId: event.target.value }))}
            />
            <p className="text-xs text-slate-500">Hệ thống vẫn kiểm tra trùng môn, giới hạn tín chỉ và trùng lịch. Admin được phép đăng ký vượt sĩ số.</p>
          </form>
        )}
      </Modal>
    </>
  );
};

export default EnrollmentsPage;
