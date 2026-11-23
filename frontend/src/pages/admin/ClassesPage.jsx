import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LuPlus } from 'react-icons/lu';
import { classesApi } from '../../api/classes.api';
import { facultiesApi } from '../../api/faculties.api';
import { teachersApi } from '../../api/teachers.api';
import useResourceList from '../../hooks/useResourceList';
import useFormState from '../../hooks/useFormState';
import useOptions from '../../hooks/useOptions';
import useDeleteAction from '../../components/admin/useDeleteAction';
import RowActions from '../../components/admin/RowActions';
import FilterBar from '../../components/admin/FilterBar';
import { Button, Card, ConfirmDialog, Input, Modal, PageHeader, Pagination, SearchInput, Select, Table } from '../../components/ui';

const EMPTY = { classCode: '', name: '', facultyId: '', academicYear: '', advisorId: '' };

const ClassesPage = () => {
  const navigate = useNavigate();
  const list = useResourceList(classesApi.list, { initialFilters: { facultyId: '' } });
  const { options: facultyOptions } = useOptions(facultiesApi.list, (item) => ({ value: String(item.id), label: item.name }));
  const { options: teacherOptions } = useOptions(teachersApi.list, (item) => ({
    value: String(item.id),
    label: `${item.teacherCode} - ${item.fullName}`,
  }));
  const form = useFormState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const deletion = useDeleteAction(classesApi.remove, { onDone: list.reload, successMessage: 'Đã xóa lớp' });

  const openCreate = () => {
    setEditing(null);
    form.reset(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    form.reset({
      classCode: item.classCode,
      name: item.name,
      facultyId: String(item.facultyId),
      academicYear: item.academicYear,
      advisorId: item.advisorId ? String(item.advisorId) : '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const toPayload = (values) => ({ ...values, advisorId: values.advisorId ? Number(values.advisorId) : null });
    await form.submit(
      (values) => (editing ? classesApi.update(editing.id, toPayload(values)) : classesApi.create(toPayload(values))),
      {
        successMessage: editing ? 'Cập nhật lớp thành công' : 'Thêm lớp thành công',
        onSuccess: () => {
          setModalOpen(false);
          list.reload();
        },
      },
    );
  };

  const columns = [
    { key: 'classCode', title: 'Mã lớp', className: 'font-medium text-slate-900' },
    { key: 'name', title: 'Tên lớp' },
    { key: 'faculty', title: 'Khoa', render: (row) => row.faculty?.name },
    { key: 'academicYear', title: 'Niên khóa' },
    { key: 'advisor', title: 'Cố vấn học tập', render: (row) => row.advisor?.fullName || <span className="text-slate-400">Chưa phân công</span> },
    { key: 'students', title: 'Sĩ số', render: (row) => row._count?.students ?? 0 },
    {
      key: 'actions',
      title: '',
      render: (row) => (
        <RowActions onView={() => navigate(`/admin/lop/${row.id}`)} onEdit={() => openEdit(row)} onDelete={() => deletion.open(row)} />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý Lớp hành chính"
        description="Lớp sinh hoạt của sinh viên theo khoa và niên khóa."
        actions={
          <Button icon={LuPlus} onClick={openCreate}>
            Thêm lớp
          </Button>
        }
      />
      <Card bodyClassName="p-0">
        <FilterBar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Tìm theo mã hoặc tên lớp" className="sm:w-80" />
          <Select
            className="sm:w-64"
            placeholder="Tất cả khoa"
            options={facultyOptions}
            value={list.filters.facultyId}
            onChange={(event) => list.setFilter('facultyId', event.target.value)}
            aria-label="Lọc theo khoa"
          />
        </FilterBar>
        <Table
          columns={columns}
          data={list.items}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          emptyTitle="Chưa có lớp nào"
          onRowClick={(row) => navigate(`/admin/lop/${row.id}`)}
        />
        <Pagination pagination={list.pagination} onChange={list.setPage} />
      </Card>

      <Modal
        open={modalOpen}
        title={editing ? 'Sửa lớp' : 'Thêm lớp mới'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="class-form" loading={form.submitting}>
              Lưu
            </Button>
          </>
        }
      >
        <form id="class-form" className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
          <Input label="Mã lớp" required placeholder="VD: 68CNTT1" {...form.bind('classCode')} />
          <Input label="Niên khóa" required placeholder="VD: 2023-2027" {...form.bind('academicYear')} />
          <Input label="Tên lớp" required placeholder="VD: Công nghệ thông tin 1 - K68" className="sm:col-span-2" {...form.bind('name')} />
          <Select label="Khoa" required placeholder="Chọn khoa" options={facultyOptions} {...form.bind('facultyId')} />
          <Select label="Giảng viên cố vấn" placeholder="Chưa phân công" options={teacherOptions} {...form.bind('advisorId')} />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletion.target)}
        title="Xóa lớp"
        message={`Bạn có chắc muốn xóa lớp "${deletion.target?.classCode}"? Lớp đang có sinh viên sẽ không thể xóa.`}
        confirmText="Xóa"
        loading={deletion.loading}
        onConfirm={deletion.confirm}
        onClose={deletion.close}
      />
    </div>
  );
};

export default ClassesPage;
