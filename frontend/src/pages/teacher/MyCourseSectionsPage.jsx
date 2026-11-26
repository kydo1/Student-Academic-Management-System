import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuCalendarCheck, LuClock, LuMapPin, LuNotebookPen, LuUsers } from 'react-icons/lu';
import { Card, EmptyState, ErrorState, PageHeader, Pagination, Select, Spinner, StatusBadge } from '../../components/ui';
import usePagedItems from '../../hooks/usePagedItems';
import { courseSectionsApi } from '../../api/courseSections.api';
import { getErrorMessage } from '../../api/client';
import useSemesters from '../../hooks/useSemesters';
import { SEMESTER_STATUS } from '../../utils/constants';
import { formatSchedule } from '../../utils/format';

const MyCourseSectionsPage = () => {
  const { options, semesterId, setSemesterId, loading: semestersLoading } = useSemesters();
  const [state, setState] = useState({ items: [], loading: true, error: null });
  const pagedSections = usePagedItems(state.items);

  const load = async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const items = await courseSectionsApi.listMine({ semesterId: semesterId || undefined });
      setState({ items, loading: false, error: null });
    } catch (error) {
      setState({ items: [], loading: false, error: getErrorMessage(error) });
    }
  };

  useEffect(() => {
    if (!semestersLoading) load();
  }, [semesterId, semestersLoading]);

  return (
    <>
      <PageHeader
        title="Lớp học phần được phân công"
        description="Chọn lớp để xem danh sách sinh viên, nhập điểm và điểm danh"
        actions={<Select className="w-64" options={options} placeholder="Tất cả học kỳ" value={semesterId} onChange={(event) => setSemesterId(event.target.value)} aria-label="Học kỳ" />}
      />
      {state.loading && (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      )}
      {!state.loading && state.error && <ErrorState message={state.error} onRetry={load} />}
      {!state.loading && !state.error && state.items.length === 0 && (
        <Card>
          <EmptyState title="Bạn chưa có lớp học phần nào trong kỳ này" />
        </Card>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {!state.loading &&
          pagedSections.pageItems.map((section) => (
            <div key={section.id} className="flex flex-col rounded-xl border border-slate-200 bg-white">
              <Link to={`/giang-vien/lop-hoc-phan/${section.id}`} className="flex-1 p-5 hover:bg-slate-50">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-primary-700">{section.sectionCode}</p>
                    <h3 className="mt-1 font-semibold text-slate-900">{section.subject.name}</h3>
                  </div>
                  <StatusBadge map={SEMESTER_STATUS} value={section.semester.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {section.subject.subjectCode} · {section.subject.credits} tín chỉ · {section.semester.name} ({section.semester.academicYear})
                </p>
                <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                  <p className="flex items-center gap-2">
                    <LuClock className="h-4 w-4 text-slate-400" />
                    {formatSchedule(section)}
                  </p>
                  <p className="flex items-center gap-2">
                    <LuMapPin className="h-4 w-4 text-slate-400" />
                    Phòng {section.room || '—'}
                  </p>
                  <p className="flex items-center gap-2">
                    <LuUsers className="h-4 w-4 text-slate-400" />
                    {section.enrolledCount}/{section.maxStudents} sinh viên
                  </p>
                </div>
              </Link>
              <div className="grid grid-cols-2 border-t border-slate-200 text-sm font-medium">
                <Link to={`/giang-vien/lop-hoc-phan/${section.id}/nhap-diem`} className="flex items-center justify-center gap-2 py-3 text-slate-600 hover:bg-primary-50 hover:text-primary-700">
                  <LuNotebookPen className="h-4 w-4" />
                  Nhập điểm
                </Link>
                <Link to={`/giang-vien/lop-hoc-phan/${section.id}/diem-danh`} className="flex items-center justify-center gap-2 border-l border-slate-200 py-3 text-slate-600 hover:bg-primary-50 hover:text-primary-700">
                  <LuCalendarCheck className="h-4 w-4" />
                  Điểm danh
                </Link>
              </div>
            </div>
          ))}
      </div>
      {!state.loading && pagedSections.pagination && (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white [&>div]:border-t-0">
          <Pagination pagination={pagedSections.pagination} onChange={pagedSections.setPage} />
        </div>
      )}
    </>
  );
};

export default MyCourseSectionsPage;
