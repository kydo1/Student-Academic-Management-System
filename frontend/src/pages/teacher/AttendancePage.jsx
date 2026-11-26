import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { LuCheckCheck, LuPlus, LuSave, LuTrash2 } from 'react-icons/lu';
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Modal, Pagination, Spinner } from '../../components/ui';
import usePagedItems from '../../hooks/usePagedItems';
import SectionHeader from '../../components/academic/SectionHeader';
import { attendanceApi } from '../../api/attendance.api';
import { getErrorMessage, getFieldErrors } from '../../api/client';
import { ATTENDANCE_STATUS } from '../../utils/constants';
import { formatDate } from '../../utils/format';

const STATUS_STYLES = {
  PRESENT: 'bg-green-600 text-white border-green-600',
  ABSENT: 'bg-red-600 text-white border-red-600',
  LATE: 'bg-amber-500 text-white border-amber-500',
  EXCUSED: 'bg-cyan-600 text-white border-cyan-600',
};

const STATUS_KEYS = Object.keys(ATTENDANCE_STATUS);

const AttendancePage = () => {
  const { id } = useParams();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [records, setRecords] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(null);
  const [createErrors, setCreateErrors] = useState({});
  const [deleting, setDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadOverview = async (selectId) => {
    setLoading(true);
    setError(null);
    try {
      const result = await attendanceApi.sessions(id);
      setOverview(result);
      const nextId = selectId ?? (result.sessions.some((item) => item.id === sessionId) ? sessionId : result.sessions[0]?.id ?? null);
      setSessionId(nextId);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [id]);

  useEffect(() => {
    if (!sessionId) {
      setDetail(null);
      setRecords([]);
      return;
    }
    setDetailLoading(true);
    attendanceApi
      .session(sessionId)
      .then((result) => {
        setDetail(result);
        setRecords(result.records.map((record) => ({ ...record })));
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setDetailLoading(false));
  }, [sessionId]);

  const editable = overview && overview.courseSection.semester.status !== 'CLOSED';

  const setStatus = (studentId, status) =>
    setRecords((prev) => prev.map((record) => (record.student.id === studentId ? { ...record, status } : record)));
  const setNote = (studentId, note) =>
    setRecords((prev) => prev.map((record) => (record.student.id === studentId ? { ...record, note } : record)));

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await attendanceApi.saveRecords(
        sessionId,
        records.map((record) => ({ studentId: record.student.id, status: record.status, note: record.note })),
      );
      setDetail(result);
      toast.success('Điểm danh hoàn tất');
      loadOverview(sessionId);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setCreateErrors({});
    try {
      const session = await attendanceApi.createSession(id, creating);
      toast.success('Đã tạo buổi điểm danh');
      setCreating(null);
      loadOverview(session.id);
    } catch (err) {
      setCreateErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await attendanceApi.removeSession(sessionId);
      toast.success('Đã xóa buổi điểm danh');
      setDeleteOpen(false);
      setSessionId(null);
      loadOverview(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const pagedSessions = usePagedItems(overview?.sessions || []);
  const pagedRecords = usePagedItems(records);

  if (loading && !overview) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={() => loadOverview()} />;

  const counts = STATUS_KEYS.reduce((acc, key) => ({ ...acc, [key]: records.filter((record) => record.status === key).length }), {});

  return (
    <>
      <SectionHeader section={overview.courseSection} enrolledCount={overview.enrolledCount} />
      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card
          title="Buổi học"
          actions={
            editable && (
              <Button size="sm" icon={LuPlus} onClick={() => setCreating({ sessionDate: dayjs().format('YYYY-MM-DD'), topic: '' })}>
                Tạo buổi
              </Button>
            )
          }
          bodyClassName="max-h-[560px] divide-y divide-slate-100 overflow-y-auto"
        >
          {overview.sessions.length === 0 && <EmptyState title="Chưa có buổi điểm danh" description="Tạo buổi học để bắt đầu điểm danh" />}
          {pagedSessions.pageItems.map((session) => (
            <button
              key={session.id}
              type="button"
              onClick={() => setSessionId(session.id)}
              className={`block w-full px-4 py-3 text-left transition-colors ${session.id === sessionId ? 'bg-primary-50' : 'hover:bg-slate-50'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-medium ${session.id === sessionId ? 'text-primary-700' : 'text-slate-900'}`}>
                  {formatDate(session.sessionDate)}
                  {session.sessionNo > 1 && ` (ca ${session.sessionNo})`}
                </span>
                {session.absent > 0 && <Badge tone="danger">{session.absent} vắng</Badge>}
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-500">{session.topic || 'Không có nội dung'}</p>
            </button>
          ))}
          <Pagination pagination={pagedSessions.pagination} onChange={pagedSessions.setPage} />
        </Card>

        <Card
          title={detail ? `Điểm danh ngày ${formatDate(detail.session.sessionDate)}` : 'Chi tiết buổi học'}
          description={
            detail &&
            `Có mặt ${counts.PRESENT} · Vắng ${counts.ABSENT} · Đi muộn ${counts.LATE} · Có phép ${counts.EXCUSED}`
          }
          actions={
            detail &&
            editable && (
              <>
                <Button variant="ghost" size="sm" icon={LuTrash2} onClick={() => setDeleteOpen(true)} className="hover:text-red-600">
                  Xóa buổi
                </Button>
                <Button variant="secondary" size="sm" icon={LuCheckCheck} onClick={() => setRecords((prev) => prev.map((record) => ({ ...record, status: 'PRESENT' })))}>
                  Tất cả có mặt
                </Button>
                <Button size="sm" icon={LuSave} loading={saving} onClick={handleSave}>
                  Lưu điểm danh
                </Button>
              </>
            )
          }
          bodyClassName="p-0"
        >
          {detailLoading && (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          )}
          {!detailLoading && !detail && <EmptyState title="Chọn một buổi học để điểm danh" />}
          {!detailLoading && detail && records.length === 0 && <EmptyState title="Lớp chưa có sinh viên" />}
          {!detailLoading && detail && records.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {pagedRecords.pageItems.map((record, index) => (
                <li key={record.student.id} className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="w-6 text-sm text-slate-400">{pagedRecords.offset + index + 1}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{record.student.fullName}</p>
                      <p className="text-xs text-slate-500">{record.student.studentCode}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUS_KEYS.map((key) => (
                      <button
                        key={key}
                        type="button"
                        disabled={!editable}
                        onClick={() => setStatus(record.student.id, key)}
                        className={`h-8 rounded-lg border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                          record.status === key ? STATUS_STYLES[key] : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {ATTENDANCE_STATUS[key].label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={record.note}
                    disabled={!editable}
                    onChange={(event) => setNote(record.student.id, event.target.value)}
                    placeholder="Ghi chú"
                    aria-label={`Ghi chú cho ${record.student.fullName}`}
                    className="h-8 w-full rounded-lg border border-slate-300 px-2 text-sm focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:bg-slate-50 md:w-44"
                  />
                </li>
              ))}
            </ul>
          )}
          {!detailLoading && detail && <Pagination pagination={pagedRecords.pagination} onChange={pagedRecords.setPage} />}
        </Card>
      </div>

      <Modal
        open={Boolean(creating)}
        title="Tạo buổi điểm danh"
        onClose={() => setCreating(null)}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(null)}>Hủy</Button>
            <Button type="submit" form="create-session-form">Tạo buổi</Button>
          </>
        }
      >
        {creating && (
          <form id="create-session-form" onSubmit={handleCreate} className="space-y-4">
            <Input
              label="Ngày học"
              type="date"
              required
              value={creating.sessionDate}
              onChange={(event) => setCreating((prev) => ({ ...prev, sessionDate: event.target.value }))}
              error={createErrors.sessionDate}
            />
            <Input
              label="Nội dung buổi học"
              value={creating.topic}
              onChange={(event) => setCreating((prev) => ({ ...prev, topic: event.target.value }))}
              placeholder="VD: Chương 3 - Chuẩn hóa dữ liệu"
              error={createErrors.topic}
            />
            <p className="text-xs text-slate-500">Hệ thống tạo sẵn trạng thái Có mặt cho toàn bộ sinh viên của lớp.</p>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        title="Xóa buổi điểm danh"
        message="Toàn bộ dữ liệu điểm danh của buổi này sẽ bị xóa. Bạn có chắc chắn?"
        confirmText="Xóa"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </>
  );
};

export default AttendancePage;
