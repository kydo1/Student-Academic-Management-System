import { useState } from 'react';
import { LuPlus } from 'react-icons/lu';
import { facultiesApi } from '../../api/faculties.api';
import useResourceList from '../../hooks/useResourceList';
import useFormState from '../../hooks/useFormState';
import useDeleteAction from '../../components/admin/useDeleteAction';
import RowActions from '../../components/admin/RowActions';
import FilterBar from '../../components/admin/FilterBar';
import { Button, Card, ConfirmDialog, Input, Modal, PageHeader, Pagination, SearchInput, Table, Textarea } from '../../components/ui';

const EMPTY = { facultyCode: '', name: '', description: '' };

const FacultiesPage = () => {
  const list = useResourceList(facultiesApi.list);
  const form = useFormState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const deletion = useDeleteAction(facultiesApi.remove, { onDone: list.reload, successMessage: 'Đã xóa khoa' });

  const openCreate = () => {
    setEditing(null);
    form.reset(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (faculty) => {
    setEditing(faculty);
    form.reset({ facultyCode: faculty.facultyCode, name: faculty.name, description: faculty.description || '' });
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await form.submit((values) => (editing ? facultiesApi.update(editing.id, values) : facultiesApi.create(values)), {
      successMessage: editing ? 'Cập nhật khoa thành công' : 'Thêm khoa thành công',
      onSuccess: () => {
        setModalOpen(false);
        list.reload();
      },
    });
  };

  const columns = [
    { key: 'facultyCode', title: 'Mã khoa', className: 'font-medium text-slate-900' },
    { key: 'name', title: 'Tên khoa' },
    { key: 'classes', title: 'Số lớp', render: (row) => row._count?.classes ?? 0 },
    { key: 'subjects', title: 'Số môn', render: (row) => row._count?.subjects ?? 0 },
    { key: 'students', title: 'Sinh viên', render: (row) => row._count?.students ?? 0 },
    { key: 'teachers', title: 'Giảng viên', render: (row) => row._count?.teachers ?? 0 },
    {
      key: 'actions',
      title: '',
      headerClassName: 'text-right',
      render: (row) => <RowActions onEdit={() => openEdit(row)} onDelete={() => deletion.open(row)} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý Khoa"
        description="Danh mục khoa đào tạo trong trường."
        actions={
          <Button icon={LuPlus} onClick={openCreate}>
            Thêm khoa
          </Button>
        }
      />
      <Card bodyClassName="p-0">
        <FilterBar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Tìm theo mã hoặc tên khoa" className="sm:w-80" />
        </FilterBar>
        <Table columns={columns} data={list.items} loading={list.loading} error={list.error} onRetry={list.reload} emptyTitle="Chưa có khoa nào" />
        <Pagination pagination={list.pagination} onChange={list.setPage} />
      </Card>

      <Modal
        open={modalOpen}
        title={editing ? 'Sửa thông tin khoa' : 'Thêm khoa mới'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="faculty-form" loading={form.submitting}>
              Lưu
            </Button>
          </>
        }
      >
        <form id="faculty-form" className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Input label="Mã khoa" required placeholder="VD: CNTT" {...form.bind('facultyCode')} />
          <Input label="Tên khoa" required placeholder="VD: Khoa Công nghệ thông tin" {...form.bind('name')} />
          <Textarea label="Mô tả" placeholder="Giới thiệu ngắn về khoa, ngành đào tạo" {...form.bind('description')} />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletion.target)}
        title="Xóa khoa"
        message={`Bạn có chắc muốn xóa khoa "${deletion.target?.name}"? Khoa đang có lớp, môn học, sinh viên hoặc giảng viên sẽ không thể xóa.`}
        confirmText="Xóa"
        loading={deletion.loading}
        onConfirm={deletion.confirm}
        onClose={deletion.close}
      />
    </div>
  );
};

export default FacultiesPage;
