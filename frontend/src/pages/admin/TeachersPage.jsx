import { useState } from 'react';
import { LuPlus } from 'react-icons/lu';
import { teachersApi } from '../../api/teachers.api';
import { facultiesApi } from '../../api/faculties.api';
import useResourceList from '../../hooks/useResourceList';
import useFormState from '../../hooks/useFormState';
import useOptions from '../../hooks/useOptions';
import useDeleteAction from '../../components/admin/useDeleteAction';
import RowActions from '../../components/admin/RowActions';
import FilterBar from '../../components/admin/FilterBar';
import { Badge, Button, Card, ConfirmDialog, Input, Modal, PageHeader, Pagination, SearchInput, Select, Table } from '../../components/ui';

const EMPTY = { teacherCode: '', fullName: '', email: '', phone: '', facultyId: '', specialization: '', academicTitle: '' };

const TITLE_OPTIONS = ['CN.', 'ThS.', 'TS.', 'PGS.TS.', 'GS.TS.'].map((value) => ({ value, label: value }));

const TeachersPage = () => {
  const list = useResourceList(teachersApi.list, { initialFilters: { facultyId: '' } });
  const { options: facultyOptions } = useOptions(facultiesApi.list, (item) => ({ value: String(item.id), label: item.name }));
  const form = useFormState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const deletion = useDeleteAction(teachersApi.remove, { onDone: list.reload, successMessage: 'Đã xóa giảng viên' });

  const openCreate = () => {
    setEditing(null);
    form.reset(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    form.reset({
      teacherCode: item.teacherCode,
      fullName: item.fullName,
      email: item.user?.email || '',
      phone: item.phone || '',
      facultyId: String(item.facultyId),
      specialization: item.specialization || '',
      academicTitle: item.academicTitle || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await form.submit((values) => (editing ? teachersApi.update(editing.id, values) : teachersApi.create(values)), {
      successMessage: editing ? 'Cập nhật giảng viên thành công' : 'Thêm giảng viên thành công. Mật khẩu mặc định là mã giảng viên',
      onSuccess: () => {
        setModalOpen(false);
        list.reload();
      },
    });
  };

  const columns = [
    { key: 'teacherCode', title: 'Mã GV', className: 'font-medium text-slate-900' },
    {
      key: 'fullName',
      title: 'Họ tên',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">
            {row.academicTitle && <span className="text-slate-500">{row.academicTitle} </span>}
            {row.fullName}
          </p>
          <p className="text-xs text-slate-500">{row.user?.email}</p>
        </div>
      ),
    },
    { key: 'faculty', title: 'Khoa', render: (row) => row.faculty?.name },
    { key: 'specialization', title: 'Chuyên môn', render: (row) => row.specialization || '—' },
    { key: 'phone', title: 'Điện thoại', render: (row) => row.phone || '—' },
    { key: 'sections', title: 'Lớp HP', render: (row) => row._count?.courseSections ?? 0 },
    {
      key: 'account',
      title: 'Tài khoản',
      render: (row) => (row.user?.isActive ? <Badge tone="success">Hoạt động</Badge> : <Badge tone="danger">Đã khóa</Badge>),
    },
    {
      key: 'actions',
      title: '',
      render: (row) => <RowActions onEdit={() => openEdit(row)} onDelete={() => deletion.open(row)} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý Giảng viên"
        description="Thêm giảng viên sẽ tự tạo tài khoản đăng nhập với mật khẩu mặc định là mã giảng viên."
        actions={
          <Button icon={LuPlus} onClick={openCreate}>
            Thêm giảng viên
          </Button>
        }
      />
      <Card bodyClassName="p-0">
        <FilterBar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Tìm theo mã, tên, email, chuyên môn" className="sm:w-80" />
          <Select
            className="sm:w-64"
            placeholder="Tất cả khoa"
            options={facultyOptions}
            value={list.filters.facultyId}
            onChange={(event) => list.setFilter('facultyId', event.target.value)}
            aria-label="Lọc theo khoa"
          />
        </FilterBar>
        <Table columns={columns} data={list.items} loading={list.loading} error={list.error} onRetry={list.reload} emptyTitle="Chưa có giảng viên nào" />
        <Pagination pagination={list.pagination} onChange={list.setPage} />
      </Card>

      <Modal
        open={modalOpen}
        size="lg"
        title={editing ? 'Sửa thông tin giảng viên' : 'Thêm giảng viên mới'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="teacher-form" loading={form.submitting}>
              Lưu
            </Button>
          </>
        }
      >
        <form id="teacher-form" className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
          <Input label="Mã giảng viên" required placeholder="VD: GV009" {...form.bind('teacherCode')} />
          <Select label="Học hàm/học vị" placeholder="Không" options={TITLE_OPTIONS} {...form.bind('academicTitle')} />
          <Input label="Họ tên" placeholder="VD: Phạm Hữu Tùng" required className="sm:col-span-2" {...form.bind('fullName')} />
          <Input label="Email" type="email" required placeholder="gv009@sams.edu.vn" {...form.bind('email')} />
          <Input label="Số điện thoại" placeholder="VD: 0912345678" {...form.bind('phone')} />
          <Select label="Khoa" required placeholder="Chọn khoa" options={facultyOptions} {...form.bind('facultyId')} />
          <Input label="Chuyên môn" placeholder="VD: Công nghệ phần mềm" {...form.bind('specialization')} />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletion.target)}
        title="Xóa giảng viên"
        message={`Xóa giảng viên "${deletion.target?.fullName}"? Nếu giảng viên đã được phân công lớp học phần, hệ thống chỉ khóa tài khoản.`}
        confirmText="Xóa"
        loading={deletion.loading}
        onConfirm={deletion.confirm}
        onClose={deletion.close}
      />
    </div>
  );
};

export default TeachersPage;
