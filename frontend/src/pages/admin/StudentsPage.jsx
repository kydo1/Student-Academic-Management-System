import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LuPlus } from 'react-icons/lu';
import { studentsApi } from '../../api/students.api';
import { facultiesApi } from '../../api/faculties.api';
import { classesApi } from '../../api/classes.api';
import useResourceList from '../../hooks/useResourceList';
import useFormState from '../../hooks/useFormState';
import useOptions from '../../hooks/useOptions';
import useDeleteAction from '../../components/admin/useDeleteAction';
import RowActions from '../../components/admin/RowActions';
import FilterBar from '../../components/admin/FilterBar';
import { GENDER_LABELS, STUDENT_STATUS, toOptions } from '../../utils/constants';
import { formatDate, toInputDate } from '../../utils/format';
import { Button, Card, ConfirmDialog, Input, Modal, PageHeader, Pagination, SearchInput, Select, StatusBadge, Table, Textarea } from '../../components/ui';

const EMPTY = {
  studentCode: '',
  fullName: '',
  email: '',
  phone: '',
  dob: '',
  gender: 'MALE',
  address: '',
  facultyId: '',
  classId: '',
  status: 'ACTIVE',
};

const StudentsPage = () => {
  const navigate = useNavigate();
  const list = useResourceList(studentsApi.list, { initialFilters: { facultyId: '', classId: '', status: '' } });
  const { options: facultyOptions } = useOptions(facultiesApi.list, (item) => ({ value: String(item.id), label: item.name }));
  const { items: classes } = useOptions(classesApi.list, (item) => ({ value: String(item.id), label: item.classCode }));
  const form = useFormState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const deletion = useDeleteAction(studentsApi.remove, { onDone: list.reload, successMessage: 'Đã xóa sinh viên' });

  const classOptionsFor = (facultyId) =>
    classes
      .filter((item) => !facultyId || String(item.facultyId) === String(facultyId))
      .map((item) => ({ value: String(item.id), label: `${item.classCode} - ${item.name}` }));

  const filterClassOptions = useMemo(() => classOptionsFor(list.filters.facultyId), [classes, list.filters.facultyId]);
  const formClassOptions = useMemo(() => classOptionsFor(form.values.facultyId), [classes, form.values.facultyId]);

  const openCreate = () => {
    setEditing(null);
    form.reset(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    form.reset({
      studentCode: item.studentCode,
      fullName: item.fullName,
      email: item.user?.email || '',
      phone: item.phone || '',
      dob: toInputDate(item.dob),
      gender: item.gender,
      address: item.address || '',
      facultyId: String(item.facultyId),
      classId: String(item.classId),
      status: item.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await form.submit((values) => (editing ? studentsApi.update(editing.id, values) : studentsApi.create(values)), {
      successMessage: editing ? 'Cập nhật sinh viên thành công' : 'Thêm sinh viên thành công. Mật khẩu mặc định là mã sinh viên',
      onSuccess: () => {
        setModalOpen(false);
        list.reload();
      },
    });
  };

  const handleFacultyFilter = (value) => {
    list.setFilter('facultyId', value);
    list.setFilter('classId', '');
  };

  const handleFormFaculty = (event) => {
    form.setField('facultyId', event.target.value);
    form.setField('classId', '');
  };

  const columns = [
    { key: 'studentCode', title: 'Mã SV', className: 'font-medium text-slate-900' },
    {
      key: 'fullName',
      title: 'Họ tên',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.fullName}</p>
          <p className="text-xs text-slate-500">{row.user?.email}</p>
        </div>
      ),
    },
    { key: 'gender', title: 'Giới tính', render: (row) => GENDER_LABELS[row.gender] },
    { key: 'dob', title: 'Ngày sinh', render: (row) => formatDate(row.dob) },
    { key: 'class', title: 'Lớp', render: (row) => row.academicClass?.classCode },
    { key: 'faculty', title: 'Khoa', render: (row) => row.faculty?.facultyCode },
    { key: 'status', title: 'Trạng thái', render: (row) => <StatusBadge map={STUDENT_STATUS} value={row.status} /> },
    {
      key: 'actions',
      title: '',
      render: (row) => (
        <RowActions onView={() => navigate(`/admin/sinh-vien/${row.id}`)} onEdit={() => openEdit(row)} onDelete={() => deletion.open(row)} />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý Sinh viên"
        description="Thêm sinh viên sẽ tự tạo tài khoản đăng nhập với mật khẩu mặc định là mã sinh viên."
        actions={
          <Button icon={LuPlus} onClick={openCreate}>
            Thêm sinh viên
          </Button>
        }
      />
      <Card bodyClassName="p-0">
        <FilterBar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Tìm theo mã, họ tên, email" className="sm:w-72" />
          <Select
            className="sm:w-56"
            placeholder="Tất cả khoa"
            options={facultyOptions}
            value={list.filters.facultyId}
            onChange={(event) => handleFacultyFilter(event.target.value)}
            aria-label="Lọc theo khoa"
          />
          <Select
            className="sm:w-56"
            placeholder="Tất cả lớp"
            options={filterClassOptions}
            value={list.filters.classId}
            onChange={(event) => list.setFilter('classId', event.target.value)}
            aria-label="Lọc theo lớp"
          />
          <Select
            className="sm:w-48"
            placeholder="Tất cả trạng thái"
            options={toOptions(STUDENT_STATUS)}
            value={list.filters.status}
            onChange={(event) => list.setFilter('status', event.target.value)}
            aria-label="Lọc theo trạng thái"
          />
        </FilterBar>
        <Table
          columns={columns}
          data={list.items}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyTitle="Không tìm thấy sinh viên"
          onRowClick={(row) => navigate(`/admin/sinh-vien/${row.id}`)}
        />
        <Pagination pagination={list.pagination} onChange={list.setPage} />
      </Card>

      <Modal
        open={modalOpen}
        size="lg"
        title={editing ? 'Sửa hồ sơ sinh viên' : 'Thêm sinh viên mới'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="student-form" loading={form.submitting}>
              Lưu
            </Button>
          </>
        }
      >
        <form id="student-form" className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
          <Input label="Mã sinh viên" required placeholder="VD: SV041" {...form.bind('studentCode')} />
          <Input label="Họ tên" required placeholder="VD: Nguyễn Văn An" {...form.bind('fullName')} />
          <Input label="Email" type="email" required placeholder="sv041@sams.edu.vn" {...form.bind('email')} />
          <Input label="Số điện thoại" placeholder="VD: 0912345678" {...form.bind('phone')} />
          <Input label="Ngày sinh" type="date" {...form.bind('dob')} />
          <Select label="Giới tính" placeholder="Chọn giới tính" options={toOptions(GENDER_LABELS)} {...form.bind('gender')} />
          <Select
            label="Khoa"
            required
            placeholder="Chọn khoa"
            options={facultyOptions}
            {...form.bind('facultyId')}
            onChange={handleFormFaculty}
          />
          <Select
            label="Lớp"
            required
            placeholder={form.values.facultyId ? 'Chọn lớp' : 'Chọn khoa trước'}
            options={formClassOptions}
            disabled={!form.values.facultyId}
            {...form.bind('classId')}
          />
          <Select label="Trạng thái" placeholder="Chọn trạng thái" options={toOptions(STUDENT_STATUS)} {...form.bind('status')} />
          <Textarea label="Địa chỉ" placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố" className="sm:col-span-2" rows={2} {...form.bind('address')} />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletion.target)}
        title="Xóa sinh viên"
        message={`Xóa sinh viên "${deletion.target?.fullName}"? Nếu sinh viên đã có dữ liệu đăng ký hoặc điểm danh, hệ thống chỉ khóa tài khoản.`}
        confirmText="Xóa"
        loading={deletion.loading}
        onConfirm={deletion.confirm}
        onClose={deletion.close}
      />
    </div>
  );
};

export default StudentsPage;
