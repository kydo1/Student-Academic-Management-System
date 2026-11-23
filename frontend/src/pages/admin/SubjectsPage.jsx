import { useState } from 'react';
import { LuPlus } from 'react-icons/lu';
import { subjectsApi } from '../../api/subjects.api';
import { facultiesApi } from '../../api/faculties.api';
import useResourceList from '../../hooks/useResourceList';
import useFormState from '../../hooks/useFormState';
import useOptions from '../../hooks/useOptions';
import useDeleteAction from '../../components/admin/useDeleteAction';
import RowActions from '../../components/admin/RowActions';
import FilterBar from '../../components/admin/FilterBar';
import { Badge, Button, Card, ConfirmDialog, Input, Modal, PageHeader, Pagination, SearchInput, Select, Table, Textarea } from '../../components/ui';

const EMPTY = { subjectCode: '', name: '', credits: '3', facultyId: '', description: '' };

const SubjectsPage = () => {
  const list = useResourceList(subjectsApi.list, { initialFilters: { facultyId: '' } });
  const { options: facultyOptions } = useOptions(facultiesApi.list, (item) => ({ value: String(item.id), label: item.name }));
  const form = useFormState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const deletion = useDeleteAction(subjectsApi.remove, { onDone: list.reload, successMessage: 'Đã xóa môn học' });

  const openCreate = () => {
    setEditing(null);
    form.reset(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (subject) => {
    setEditing(subject);
    form.reset({
      subjectCode: subject.subjectCode,
      name: subject.name,
      credits: String(subject.credits),
      facultyId: String(subject.facultyId),
      description: subject.description || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await form.submit((values) => (editing ? subjectsApi.update(editing.id, values) : subjectsApi.create(values)), {
      successMessage: editing ? 'Cập nhật môn học thành công' : 'Thêm môn học thành công',
      onSuccess: () => {
        setModalOpen(false);
        list.reload();
      },
    });
  };

  const columns = [
    { key: 'subjectCode', title: 'Mã môn', className: 'font-medium text-slate-900' },
    { key: 'name', title: 'Tên môn học' },
    { key: 'credits', title: 'Tín chỉ', render: (row) => <Badge tone="primary">{row.credits} TC</Badge> },
    { key: 'faculty', title: 'Khoa phụ trách', render: (row) => row.faculty?.name },
    { key: 'sections', title: 'Lớp HP đã mở', render: (row) => row._count?.courseSections ?? 0 },
    {
      key: 'actions',
      title: '',
      render: (row) => <RowActions onEdit={() => openEdit(row)} onDelete={() => deletion.open(row)} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý Môn học"
        description="Danh mục môn học, số tín chỉ và khoa phụ trách."
        actions={
          <Button icon={LuPlus} onClick={openCreate}>
            Thêm môn học
          </Button>
        }
      />
      <Card bodyClassName="p-0">
        <FilterBar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Tìm theo mã hoặc tên môn" className="sm:w-80" />
          <Select
            className="sm:w-64"
            placeholder="Tất cả khoa"
            options={facultyOptions}
            value={list.filters.facultyId}
            onChange={(event) => list.setFilter('facultyId', event.target.value)}
            aria-label="Lọc theo khoa"
          />
        </FilterBar>
        <Table columns={columns} data={list.items} loading={list.loading} error={list.error} onRetry={list.reload} emptyTitle="Chưa có môn học nào" />
        <Pagination pagination={list.pagination} onChange={list.setPage} />
      </Card>

      <Modal
        open={modalOpen}
        title={editing ? 'Sửa môn học' : 'Thêm môn học mới'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="subject-form" loading={form.submitting}>
              Lưu
            </Button>
          </>
        }
      >
        <form id="subject-form" className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
          <Input label="Mã môn" required placeholder="VD: IT2001" {...form.bind('subjectCode')} />
          <Input label="Số tín chỉ" placeholder="Từ 1 đến 10" type="number" min={1} max={10} required {...form.bind('credits')} />
          <Input label="Tên môn học" placeholder="VD: Cơ sở dữ liệu" required className="sm:col-span-2" {...form.bind('name')} />
          <Select label="Khoa phụ trách" required placeholder="Chọn khoa" options={facultyOptions} className="sm:col-span-2" {...form.bind('facultyId')} />
          <Textarea label="Mô tả" placeholder="Nội dung chính, điều kiện học trước nếu có" className="sm:col-span-2" {...form.bind('description')} />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletion.target)}
        title="Xóa môn học"
        message={`Bạn có chắc muốn xóa môn "${deletion.target?.name}"? Môn đã mở lớp học phần sẽ không thể xóa.`}
        confirmText="Xóa"
        loading={deletion.loading}
        onConfirm={deletion.confirm}
        onClose={deletion.close}
      />
    </div>
  );
};

export default SubjectsPage;
