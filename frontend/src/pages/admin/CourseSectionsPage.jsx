import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { LuPencil, LuPlus, LuTrash2 } from 'react-icons/lu';
import { Button, Card, ConfirmDialog, Input, Modal, PageHeader, Pagination, SearchInput, Select, StatusBadge, Table } from '../../components/ui';
import { courseSectionsApi } from '../../api/courseSections.api';
import { subjectsApi } from '../../api/subjects.api';
import { teachersApi } from '../../api/teachers.api';
import { getErrorMessage, getFieldErrors } from '../../api/client';
import useSemesters from '../../hooks/useSemesters';
import useDebounce from '../../hooks/useDebounce';
import { DAY_OF_WEEK_LABELS, SECTION_STATUS, toOptions } from '../../utils/constants';
import { formatSchedule } from '../../utils/format';

const EMPTY_FORM = {
  sectionCode: '',
  subjectId: '',
  semesterId: '',
  teacherId: '',
  maxStudents: 60,
  dayOfWeek: '2',
  startPeriod: 1,
  endPeriod: 3,
  room: '',
  status: 'OPEN',
};

const PERIOD_OPTIONS = Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1), label: `Tiết ${index + 1}` }));
const DAY_OPTIONS = toOptions(DAY_OF_WEEK_LABELS);

const CourseSectionsPage = () => {
  const { options: semesterOptions, semesterId, setSemesterId, semesters } = useSemesters();
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ items: [], pagination: null, loading: true, error: null });
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    subjectsApi.list({ limit: 100 }).then(({ items }) => setSubjects(items)).catch(() => {});
    teachersApi.list({ limit: 100 }).then(({ items }) => setTeachers(items)).catch(() => {});
  }, []);

  const load = async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await courseSectionsApi.list({ page, limit: 10, semesterId: semesterId || undefined, search: debouncedSearch || undefined });
      setState({ ...result, loading: false, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: getErrorMessage(error) }));
    }
  };

  useEffect(() => {
    load();
  }, [page, semesterId, debouncedSearch]);

  useEffect(() => setPage(1), [semesterId, debouncedSearch]);

  const openCreate = () => {
    setErrors({});
    setForm({ ...EMPTY_FORM, semesterId: semesterId || '' });
  };

  const openEdit = (section) => {
    setErrors({});
    setForm({
      id: section.id,
      sectionCode: section.sectionCode,
      subjectId: String(section.subject.id),
      semesterId: String(section.semester.id),
      teacherId: String(section.teacher.id),
      maxStudents: section.maxStudents,
      dayOfWeek: String(section.dayOfWeek),
      startPeriod: String(section.startPeriod),
      endPeriod: String(section.endPeriod),
      room: section.room,
      status: section.status,
      enrolledCount: section.enrolledCount,
    });
  };

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    const payload = {
      sectionCode: form.sectionCode,
      subjectId: Number(form.subjectId),
      semesterId: Number(form.semesterId),
      teacherId: Number(form.teacherId),
      maxStudents: Number(form.maxStudents),
      dayOfWeek: Number(form.dayOfWeek),
      startPeriod: Number(form.startPeriod),
      endPeriod: Number(form.endPeriod),
      room: form.room,
      status: form.status,
    };
    try {
      if (form.id) {
        await courseSectionsApi.update(form.id, payload);
        toast.success('Cập nhật lớp học phần thành công');
      } else {
        await courseSectionsApi.create(payload);
        toast.success('Tạo lớp học phần thành công');
      }
      setForm(null);
      load();
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await courseSectionsApi.remove(deleting.id);
      toast.success('Đã xóa lớp học phần');
      setDeleting(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns = [
    { key: 'sectionCode', title: 'Mã lớp HP', render: (row) => <span className="font-medium text-slate-900">{row.sectionCode}</span> },
    {
      key: 'subject',
      title: 'Môn học',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.subject.name}</p>
          <p className="text-xs text-slate-500">
            {row.subject.subjectCode} · {row.subject.credits} tín chỉ
          </p>
        </div>
      ),
    },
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
      render: (row) => (
        <span className={row.enrolledCount >= row.maxStudents ? 'font-medium text-red-600' : ''}>
          {row.enrolledCount}/{row.maxStudents}
        </span>
      ),
    },
    { key: 'status', title: 'Trạng thái', render: (row) => <StatusBadge map={SECTION_STATUS} value={row.status} /> },
    {
      key: 'actions',
      title: '',
      className: 'text-right',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button size="icon" variant="ghost" aria-label="Sửa" title="Sửa" icon={LuPencil} onClick={() => openEdit(row)} disabled={row.semester.status === 'CLOSED'} />
          <Button size="icon" variant="ghost" aria-label="Xóa" title="Xóa" icon={LuTrash2} onClick={() => setDeleting(row)} className="hover:text-red-600" />
        </div>
      ),
    },
  ];

  const editableSemesters = semesters
    .filter((item) => item.status !== 'CLOSED' || (form && String(item.id) === form.semesterId))
    .map((item) => ({ value: String(item.id), label: `${item.name} (${item.academicYear})` }));
  const hasEnrollments = form?.enrolledCount > 0;

  return (
    <>
      <PageHeader
        title="Lớp học phần"
        description="Mở lớp học phần theo học kỳ, phân công giảng viên, lịch học và sĩ số"
        actions={<Button icon={LuPlus} onClick={openCreate}>Thêm lớp học phần</Button>}
      />
      <Card bodyClassName="p-0">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row">
          <Select className="sm:w-64" options={semesterOptions} placeholder="Tất cả học kỳ" value={semesterId} onChange={(event) => setSemesterId(event.target.value)} aria-label="Lọc theo học kỳ" />
          <SearchInput className="flex-1" value={search} onChange={setSearch} placeholder="Tìm theo mã lớp, mã hoặc tên môn" />
        </div>
        <Table columns={columns} data={state.items} loading={state.loading} error={state.error} onRetry={load} emptyTitle="Chưa có lớp học phần nào" />
        <Pagination pagination={state.pagination} onChange={setPage} />
      </Card>

      <Modal
        open={Boolean(form)}
        title={form?.id ? 'Cập nhật lớp học phần' : 'Thêm lớp học phần'}
        onClose={() => setForm(null)}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setForm(null)}>Hủy</Button>
            <Button type="submit" form="section-form" loading={saving}>Lưu</Button>
          </>
        }
      >
        {form && (
          <form id="section-form" onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <Input label="Mã lớp học phần" required value={form.sectionCode} onChange={update('sectionCode')} error={errors.sectionCode} placeholder="VD: IT3010.01" />
            <Select label="Học kỳ" required placeholder="Chọn học kỳ" options={editableSemesters} value={form.semesterId} onChange={update('semesterId')} error={errors.semesterId} disabled={hasEnrollments} />
            <Select
              label="Môn học"
              required
              placeholder="Chọn môn học"
              options={subjects.map((item) => ({ value: String(item.id), label: `${item.subjectCode} - ${item.name} (${item.credits} TC)` }))}
              value={form.subjectId}
              onChange={update('subjectId')}
              error={errors.subjectId}
              disabled={hasEnrollments}
            />
            <Select
              label="Giảng viên"
              required
              placeholder="Chọn giảng viên"
              options={teachers.map((item) => ({ value: String(item.id), label: `${item.teacherCode} - ${item.fullName}` }))}
              value={form.teacherId}
              onChange={update('teacherId')}
              error={errors.teacherId}
            />
            <Select label="Thứ" required placeholder="Chọn thứ" options={DAY_OPTIONS} value={form.dayOfWeek} onChange={update('dayOfWeek')} error={errors.dayOfWeek} />
            <Input label="Phòng học" value={form.room} onChange={update('room')} error={errors.room} placeholder="VD: A1-201" />
            <Select label="Tiết bắt đầu" required placeholder="Chọn tiết" options={PERIOD_OPTIONS} value={String(form.startPeriod)} onChange={update('startPeriod')} error={errors.startPeriod} />
            <Select label="Tiết kết thúc" required placeholder="Chọn tiết" options={PERIOD_OPTIONS} value={String(form.endPeriod)} onChange={update('endPeriod')} error={errors.endPeriod} />
            <Input label="Sĩ số tối đa" required placeholder="VD: 60" type="number" min={1} max={300} value={form.maxStudents} onChange={update('maxStudents')} error={errors.maxStudents} />
            <Select label="Trạng thái" placeholder="Chọn trạng thái" options={toOptions(SECTION_STATUS)} value={form.status} onChange={update('status')} error={errors.status} />
            {hasEnrollments && <p className="text-xs text-amber-700 sm:col-span-2">Lớp đã có {form.enrolledCount} sinh viên đăng ký nên không đổi được học kỳ và môn học.</p>}
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xóa lớp học phần"
        message={`Bạn có chắc muốn xóa lớp học phần ${deleting?.sectionCode}? Chỉ xóa được khi chưa có sinh viên đăng ký.`}
        confirmText="Xóa"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
};

export default CourseSectionsPage;
