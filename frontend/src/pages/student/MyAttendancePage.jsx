import { useEffect, useState } from 'react';
import { LuChevronDown, LuTriangleAlert } from 'react-icons/lu';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Pagination, Select, Spinner, StatusBadge } from '../../components/ui';
import usePagedItems from '../../hooks/usePagedItems';
import { attendanceApi } from '../../api/attendance.api';
import { getErrorMessage } from '../../api/client';
import useSemesters from '../../hooks/useSemesters';
import { ATTENDANCE_STATUS } from '../../utils/constants';
import { formatDate, formatPercent } from '../../utils/format';
import { WARNING_LABEL, WARNING_TONE } from '../../utils/grade';

const BAR_COLOR = { none: 'bg-green-600', warning: 'bg-amber-500', danger: 'bg-red-600' };

const RecordList = ({ records }) => {
  const { pageItems, pagination, setPage } = usePagedItems(records);
  return (
    <>
      <ul className="divide-y divide-slate-100">
        {pageItems.map((record) => (
          <li key={record.sessionId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
            <span className="text-slate-700">
              {formatDate(record.sessionDate)}
              <span className="ml-2 text-slate-400">{record.topic}</span>
            </span>
            <span className="flex items-center gap-2">
              {record.note && <span className="text-xs text-slate-500">{record.note}</span>}
              <StatusBadge map={ATTENDANCE_STATUS} value={record.status} />
            </span>
          </li>
        ))}
      </ul>
      <Pagination pagination={pagination} onChange={setPage} />
    </>
  );
};

const MyAttendancePage = () => {
  const { options, semesterId, setSemesterId, loading: semestersLoading } = useSemesters();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const pagedItems = usePagedItems(items);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await attendanceApi.mine({ semesterId: semesterId || undefined }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!semestersLoading) load();
  }, [semesterId, semestersLoading]);

  const dangerCount = items.filter((item) => item.warningLevel === 'danger').length;

  return (
    <>
      <PageHeader
        title="Lịch sử điểm danh"
        description="Theo dõi chuyên cần từng môn. Tỷ lệ vắng vượt 20% sẽ được cảnh báo đỏ."
        actions={<Select className="w-64" options={options} placeholder="Tất cả học kỳ" value={semesterId} onChange={(event) => setSemesterId(event.target.value)} aria-label="Học kỳ" />}
      />
      {dangerCount > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <LuTriangleAlert className="h-4 w-4 shrink-0" />
          Bạn có {dangerCount} môn vắng quá 20% số buổi. Hãy chú ý đi học đầy đủ.
        </div>
      )}
      {loading && (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      )}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && items.length === 0 && (
        <Card>
          <EmptyState title="Chưa có ghi nhận điểm danh" />
        </Card>
      )}
      <div className="space-y-3">
        {!loading &&
          pagedItems.pageItems.map((item) => {
            const isOpen = expanded === item.courseSection.id;
            const attendedRate = item.totalSessions ? 1 - item.absenceRate : 0;
            return (
              <div key={item.courseSection.id} className={`rounded-xl border bg-white ${item.warningLevel === 'danger' ? 'border-red-300' : 'border-slate-200'}`}>
                <button type="button" onClick={() => setExpanded(isOpen ? null : item.courseSection.id)} className="flex w-full flex-col gap-3 p-4 text-left sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">{item.courseSection.subject.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.courseSection.sectionCode} · {item.courseSection.semester.name} ({item.courseSection.semester.academicYear})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge tone="success">Có mặt {item.present}</Badge>
                    <Badge tone="danger">Vắng {item.absent}</Badge>
                    <Badge tone="warning">Muộn {item.late}</Badge>
                    <Badge tone="info">Có phép {item.excused}</Badge>
                  </div>
                  <div className="w-full sm:w-44">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Vắng {formatPercent(item.absenceRate)}</span>
                      <Badge tone={WARNING_TONE[item.warningLevel]}>{WARNING_LABEL[item.warningLevel]}</Badge>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full ${BAR_COLOR[item.warningLevel]}`} style={{ width: `${Math.round(attendedRate * 100)}%` }} />
                    </div>
                  </div>
                  <LuChevronDown className={`hidden h-5 w-5 text-slate-400 transition-transform sm:block ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-200">
                    {item.records.length === 0 ? (
                      <p className="p-4 text-sm text-slate-500">Chưa có buổi điểm danh nào.</p>
                    ) : (
                      <RecordList records={item.records} />
                    )}
                  </div>
                )}
              </div>
            );
          })}
      </div>
      {!loading && pagedItems.pagination && (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white [&>div]:border-t-0">
          <Pagination pagination={pagedItems.pagination} onChange={pagedItems.setPage} />
        </div>
      )}
    </>
  );
};

export default MyAttendancePage;
