import { useState } from 'react';
import toast from 'react-hot-toast';
import { LuCirclePlay, LuPlus, LuSquare } from 'react-icons/lu';
import { semestersApi } from '../../api/semesters.api';
import { getErrorMessage } from '../../api/client';
import useResourceList from '../../hooks/useResourceList';
import useFormState from '../../hooks/useFormState';
import useDeleteAction from '../../components/admin/useDeleteAction';
import RowActions, { IconAction } from '../../components/admin/RowActions';
import FilterBar from '../../components/admin/FilterBar';
import { SEMESTER_STATUS, toOptions } from '../../utils/constants';
import { formatDate, toInputDate } from '../../utils/format';
import { Button, Card, ConfirmDialog, Input, Modal, PageHeader, Pagination, SearchInput, Select, StatusBadge, Table } from '../../components/ui';

const EMPTY = { name: '', academicYear: '', startDate: '', endDate: '', maxCredits: '24' };

const TRANSITIONS = {
  UPCOMING: {
    next: 'ACTIVE',
    label: 'Mở học kỳ',
    icon: LuCirclePlay,
    tone: 'success',
    message: (item) => `Chuyển "${item.name} ${item.academicYear}" sang Đang hoạt động? Sinh viên sẽ có thể đăng ký học phần của học kỳ này.`,
    variant: 'primary',
  },
  ACTIVE: {
    next: 'CLOSED',
    label: 'Kết thúc học kỳ',
    icon: LuSquare,
    tone: 'danger',
    message: (item) =>
      `Kết thúc "${item.name} ${item.academicYear}"? Toàn bộ đăng ký sẽ chuyển sang Hoàn thành, lớp học phần bị đóng và bảng điểm bị khóa. Thao tác này không thể hoàn tác.`,
    variant: 'danger',
  },
};

const SemestersPage = () => {
  const list = useResourceList(semestersApi.list, { initialFilters: { status: '' } });
  const form = useFormState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [transitionTarget, setTransitionTarget] = useState(null);
  const [transitioning, setTransitioning] = useState(false);
  const deletion = useDeleteAction(semestersApi.remove, { onDone: list.reload, successMessage: 'Đã xóa học kỳ' });

  const openCreate = () => {
    setEditing(null);
    form.reset(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    form.reset({
      name: item.name,
      academicYear: item.academicYear,
      startDate: toInputDate(item.startDate),
      endDate: toInputDate(item.endDate),
      maxCredits: String(item.maxCredits),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await form.submit((values) => (editing ? semestersApi.update(editing.id, values) : semestersApi.create(values)), {
      successMessage: editing ? 'Cập nhật học kỳ thành công' : 'Thêm học kỳ thành công',
      onSuccess: () => {
        setModalOpen(false);
        list.reload();
      },
    });
  };

  const confirmTransition = async () => {
    const transition = TRANSITIONS[transitionTarget.status];
    setTransitioning(true);
    try {
      await semestersApi.changeStatus(transitionTarget.id, transition.next);
      toast.success(transition.next === 'ACTIVE' ? 'Học kỳ đã được mở' : 'Học kỳ đã kết thúc, bảng điểm đã được khóa');
      setTransitionTarget(null);
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setTransitioning(false);
    }
  };

  const columns = [
    { key: 'name', title: 'Học kỳ', className: 'font-medium text-slate-900' },
    { key: 'academicYear', title: 'Năm học' },
    { key: 'time', title: 'Thời gian', render: (row) => `${formatDate(row.startDate)} - ${formatDate(row.endDate)}` },
    { key: 'maxCredits', title: 'Tín chỉ tối đa', render: (row) => `${row.maxCredits} TC` },
    { key: 'sections', title: 'Lớp HP', render: (row) => row._count?.courseSections ?? 0 },
    { key: 'status', title: 'Trạng thái', render: (row) => <StatusBadge map={SEMESTER_STATUS} value={row.status} /> },
    {
      key: 'actions',
      title: '',
      render: (row) => {
        const transition = TRANSITIONS[row.status];
        return (
          <RowActions
            onEdit={row.status !== 'CLOSED' ? () => openEdit(row) : undefined}
            onDelete={row.status === 'UPCOMING' ? () => deletion.open(row) : undefined}
          >
            {transition && <IconAction icon={transition.icon} label={transition.label} tone={transition.tone} onClick={() => setTransitionTarget(row)} />}
          </RowActions>
        );
      },
    },
  ];

  const transition = transitionTarget ? TRANSITIONS[transitionTarget.status] : null;

  return (
    <div>
      <PageHeader
        title="Quản lý Học kỳ"
        description="Trạng thái chuyển theo thứ tự: Sắp diễn ra → Đang hoạt động → Đã kết thúc. Chỉ có tối đa một học kỳ đang hoạt động."
        actions={
          <Button icon={LuPlus} onClick={openCreate}>
            Thêm học kỳ
          </Button>
        }
      />
      <Card bodyClassName="p-0">
        <FilterBar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Tìm theo tên hoặc năm học" className="sm:w-80" />
          <Select
            className="sm:w-56"
            placeholder="Tất cả trạng thái"
            options={toOptions(SEMESTER_STATUS)}
            value={list.filters.status}
            onChange={(event) => list.setFilter('status', event.target.value)}
            aria-label="Lọc theo trạng thái"
          />
        </FilterBar>
        <Table columns={columns} data={list.items} loading={list.loading} error={list.error} onRetry={list.reload} emptyTitle="Chưa có học kỳ nào" />
        <Pagination pagination={list.pagination} onChange={list.setPage} />
      </Card>

      <Modal
        open={modalOpen}
        title={editing ? 'Sửa học kỳ' : 'Thêm học kỳ mới'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="semester-form" loading={form.submitting}>
              Lưu
            </Button>
          </>
        }
      >
        <form id="semester-form" className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
          <Input label="Tên học kỳ" required placeholder="VD: Học kỳ 1" {...form.bind('name')} />
          <Input label="Năm học" required placeholder="VD: 2026-2027" {...form.bind('academicYear')} />
          <Input label="Ngày bắt đầu" type="date" required {...form.bind('startDate')} />
          <Input label="Ngày kết thúc" type="date" required {...form.bind('endDate')} />
          <Input
            label="Số tín chỉ tối đa"
            placeholder="VD: 24"
            type="number"
            min={1}
            max={40}
            hint="Giới hạn tín chỉ mỗi sinh viên được đăng ký trong kỳ"
            {...form.bind('maxCredits')}
          />
          {!editing && <p className="self-end text-xs text-slate-500">Học kỳ mới luôn ở trạng thái Sắp diễn ra.</p>}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(transitionTarget)}
        title={transition?.label}
        message={transitionTarget ? transition.message(transitionTarget) : ''}
        confirmText={transition?.label}
        variant={transition?.variant}
        loading={transitioning}
        onConfirm={confirmTransition}
        onClose={() => setTransitionTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deletion.target)}
        title="Xóa học kỳ"
        message={`Bạn có chắc muốn xóa "${deletion.target?.name} ${deletion.target?.academicYear}"?`}
        confirmText="Xóa"
        loading={deletion.loading}
        onConfirm={deletion.confirm}
        onClose={deletion.close}
      />
    </div>
  );
};

export default SemestersPage;
