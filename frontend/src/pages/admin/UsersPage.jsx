import { useState } from 'react';
import toast from 'react-hot-toast';
import { LuLock, LuLockOpen, LuPlus, LuRotateCcw } from 'react-icons/lu';
import { usersApi } from '../../api/users.api';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import useResourceList from '../../hooks/useResourceList';
import useFormState from '../../hooks/useFormState';
import RowActions, { IconAction } from '../../components/admin/RowActions';
import FilterBar from '../../components/admin/FilterBar';
import { ROLE_LABELS, toOptions } from '../../utils/constants';
import { formatDateTime } from '../../utils/format';
import { Badge, Button, Card, ConfirmDialog, Input, Modal, PageHeader, Pagination, SearchInput, Select, Table } from '../../components/ui';

const ROLE_TONES = { ADMIN: 'primary', TEACHER: 'info', STUDENT: 'neutral' };

const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Đang hoạt động' },
  { value: 'false', label: 'Đã khóa' },
];

const EMPTY = { email: '', password: '' };

const ownerName = (row) => row.student?.fullName || row.teacher?.fullName || 'Quản trị viên';

const ownerCode = (row) => row.student?.studentCode || row.teacher?.teacherCode || '';

const UsersPage = () => {
  const { user: currentUser } = useAuth();
  const list = useResourceList(usersApi.list, { initialFilters: { role: '', isActive: '' } });
  const form = useFormState(EMPTY);
  const [modalOpen, setModalOpen] = useState(false);
  const [action, setAction] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [resetResult, setResetResult] = useState(null);

  const handleCreate = async (event) => {
    event.preventDefault();
    await form.submit(usersApi.create, {
      successMessage: 'Đã tạo tài khoản quản trị',
      onSuccess: () => {
        setModalOpen(false);
        list.reload();
      },
    });
  };

  const runAction = async () => {
    setProcessing(true);
    try {
      if (action.type === 'reset') {
        const result = await usersApi.resetPassword(action.user.id);
        setResetResult(result);
      } else {
        await usersApi.setStatus(action.user.id, action.type === 'unlock');
        toast.success(action.type === 'unlock' ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản');
      }
      setAction(null);
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setProcessing(false);
    }
  };

  const columns = [
    { key: 'email', title: 'Email', className: 'font-medium text-slate-900' },
    {
      key: 'owner',
      title: 'Chủ tài khoản',
      render: (row) => (
        <div>
          <p className="text-slate-900">{ownerName(row)}</p>
          {ownerCode(row) && <p className="text-xs text-slate-500">{ownerCode(row)}</p>}
        </div>
      ),
    },
    { key: 'role', title: 'Vai trò', render: (row) => <Badge tone={ROLE_TONES[row.role]}>{ROLE_LABELS[row.role]}</Badge> },
    {
      key: 'isActive',
      title: 'Trạng thái',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.isActive ? <Badge tone="success">Hoạt động</Badge> : <Badge tone="danger">Đã khóa</Badge>}
          {row.mustChangePassword && <Badge tone="warning">Chờ đổi mật khẩu</Badge>}
        </div>
      ),
    },
    { key: 'lastLoginAt', title: 'Đăng nhập gần nhất', render: (row) => formatDateTime(row.lastLoginAt) },
    {
      key: 'actions',
      title: '',
      render: (row) => (
        <RowActions>
          <IconAction icon={LuRotateCcw} label="Đặt lại mật khẩu" tone="warning" onClick={() => setAction({ type: 'reset', user: row })} />
          {row.isActive ? (
            <IconAction
              icon={LuLock}
              label="Khóa tài khoản"
              tone="danger"
              disabled={row.id === currentUser?.id}
              onClick={() => setAction({ type: 'lock', user: row })}
            />
          ) : (
            <IconAction icon={LuLockOpen} label="Mở khóa tài khoản" tone="success" onClick={() => setAction({ type: 'unlock', user: row })} />
          )}
        </RowActions>
      ),
    },
  ];

  const actionTexts = {
    reset: {
      title: 'Đặt lại mật khẩu',
      message: (user) => `Đặt lại mật khẩu cho ${user.email}? Mật khẩu mới là mã SV/GV (Admin: Admin@123), người dùng phải đổi mật khẩu ở lần đăng nhập tiếp theo.`,
      confirm: 'Đặt lại',
      variant: 'primary',
    },
    lock: {
      title: 'Khóa tài khoản',
      message: (user) => `Khóa tài khoản ${user.email}? Người dùng sẽ không thể đăng nhập cho tới khi được mở khóa.`,
      confirm: 'Khóa',
      variant: 'danger',
    },
    unlock: {
      title: 'Mở khóa tài khoản',
      message: (user) => `Mở khóa tài khoản ${user.email}?`,
      confirm: 'Mở khóa',
      variant: 'primary',
    },
  };
  const currentAction = action ? actionTexts[action.type] : null;

  return (
    <div>
      <PageHeader
        title="Quản lý tài khoản"
        description="Tài khoản sinh viên và giảng viên được tạo tự động khi thêm hồ sơ. Tại đây có thể khóa, mở khóa và đặt lại mật khẩu."
        actions={
          <Button
            icon={LuPlus}
            onClick={() => {
              form.reset(EMPTY);
              setModalOpen(true);
            }}
          >
            Thêm quản trị viên
          </Button>
        }
      />
      <Card bodyClassName="p-0">
        <FilterBar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Tìm theo email, họ tên, mã" className="sm:w-80" />
          <Select
            className="sm:w-48"
            placeholder="Tất cả vai trò"
            options={toOptions(ROLE_LABELS)}
            value={list.filters.role}
            onChange={(event) => list.setFilter('role', event.target.value)}
            aria-label="Lọc theo vai trò"
          />
          <Select
            className="sm:w-48"
            placeholder="Tất cả trạng thái"
            options={ACTIVE_OPTIONS}
            value={list.filters.isActive}
            onChange={(event) => list.setFilter('isActive', event.target.value)}
            aria-label="Lọc theo trạng thái"
          />
        </FilterBar>
        <Table columns={columns} data={list.items} loading={list.loading} error={list.error} onRetry={list.reload} emptyTitle="Không tìm thấy tài khoản" />
        <Pagination pagination={list.pagination} onChange={list.setPage} />
      </Card>

      <Modal
        open={modalOpen}
        title="Thêm tài khoản quản trị viên"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="admin-form" loading={form.submitting}>
              Tạo tài khoản
            </Button>
          </>
        }
      >
        <form id="admin-form" className="space-y-4" onSubmit={handleCreate} noValidate>
          <Input label="Email" placeholder="VD: daotao@sams.edu.vn" type="email" required {...form.bind('email')} />
          <Input label="Mật khẩu" placeholder="Tối thiểu 6 ký tự" type="password" required hint="Tối thiểu 6 ký tự" {...form.bind('password')} />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(action)}
        title={currentAction?.title}
        message={action ? currentAction.message(action.user) : ''}
        confirmText={currentAction?.confirm}
        variant={currentAction?.variant}
        loading={processing}
        onConfirm={runAction}
        onClose={() => setAction(null)}
      />

      <Modal
        open={Boolean(resetResult)}
        title="Đã đặt lại mật khẩu"
        size="sm"
        onClose={() => setResetResult(null)}
        footer={<Button onClick={() => setResetResult(null)}>Đóng</Button>}
      >
        <p className="text-sm text-slate-600">
          Mật khẩu tạm thời của <span className="font-medium text-slate-900">{resetResult?.email}</span> là:
        </p>
        <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-center font-mono text-lg font-semibold text-slate-900">
          {resetResult?.temporaryPassword}
        </p>
        <p className="mt-3 text-xs text-slate-500">Người dùng sẽ được yêu cầu đổi mật khẩu ở lần đăng nhập tiếp theo.</p>
      </Modal>
    </div>
  );
};

export default UsersPage;
