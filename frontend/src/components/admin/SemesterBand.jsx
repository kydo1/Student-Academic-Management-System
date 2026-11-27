import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { LuArrowUpRight, LuCalendarRange } from 'react-icons/lu';
import { formatDate } from '../../utils/format';

const STATUS_TEXT = { ACTIVE: 'Đang hoạt động', UPCOMING: 'Sắp diễn ra', CLOSED: 'Đã kết thúc' };

const progressOf = (semester) => {
  const start = dayjs(semester.startDate);
  const end = dayjs(semester.endDate);
  const total = Math.max(1, end.diff(start, 'day'));
  const passed = Math.min(total, Math.max(0, dayjs().diff(start, 'day')));
  return {
    ratio: passed / total,
    week: Math.min(Math.ceil(total / 7), Math.ceil((passed + 1) / 7)),
    totalWeeks: Math.ceil(total / 7),
    daysLeft: Math.max(0, end.diff(dayjs(), 'day')),
  };
};

const Metric = ({ label, value, note }) => (
  <div className="px-0 py-4 sm:px-5 sm:py-0">
    <p className="whitespace-nowrap text-sm text-slate-300">{label}</p>
    <p className="mt-1 text-3xl font-semibold text-white">{value}</p>
    {note && <p className="mt-1 whitespace-nowrap text-xs text-slate-400">{note}</p>}
  </div>
);

const SemesterBand = ({ semester, stats, activeStudents }) => {
  if (!semester) {
    return (
      <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-xl bg-navy-900 p-6 text-white sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <LuCalendarRange className="h-8 w-8 text-slate-400" />
          <div>
            <p className="text-lg font-semibold">Chưa có học kỳ nào đang hoạt động</p>
            <p className="text-sm text-slate-300">Tạo học kỳ và chuyển sang Đang hoạt động để sinh viên đăng ký học phần.</p>
          </div>
        </div>
        <Link to="/admin/hoc-ky" className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-navy-900 hover:bg-slate-100">
          Quản lý học kỳ
        </Link>
      </div>
    );
  }

  const progress = progressOf(semester);
  const coverage = activeStudents ? Math.round((stats.studentsRegistered / activeStudents) * 100) : 0;
  const isActive = semester.status === 'ACTIVE';

  return (
    <section className="mb-6 overflow-hidden rounded-xl bg-navy-900 text-white">
      <div className="grid gap-6 p-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:p-8">
        <div>
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-slate-300">
              <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {STATUS_TEXT[semester.status]}
            </p>
            <Link to="/admin/hoc-ky" className="flex items-center gap-1 text-sm text-slate-300 hover:text-white">
              Quản lý <LuArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <h2 className="mt-3 text-2xl font-semibold">
            {semester.name}, năm học {semester.academicYear}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            {formatDate(semester.startDate)} đến {formatDate(semester.endDate)}, tối đa {semester.maxCredits} tín chỉ/SV
          </p>

          {isActive && (
            <div className="mt-6">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">
                  Tuần {progress.week}/{progress.totalWeeks}
                </span>
                <span className="text-slate-300">Còn {progress.daysLeft} ngày</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-primary-400" style={{ width: `${progress.ratio * 100}%` }} />
              </div>
            </div>
          )}
        </div>

        <div className="grid divide-y divide-white/10 border-t border-white/10 pt-2 sm:grid-cols-2 sm:divide-y-0 sm:border-t-0 sm:pt-0 xl:grid-cols-4 xl:divide-x sm:[&>*]:py-3 xl:[&>*]:py-0">
          <Metric label="Lớp học phần" value={stats.courseSections} note={stats.fullSections ? `${stats.fullSections} lớp đã đầy` : 'Chưa có lớp nào đầy'} />
          <Metric label="Lượt đăng ký" value={stats.registeredEnrollments} note="Trong học kỳ này" />
          <Metric label="SV đã đăng ký" value={`${coverage}%`} note={`${stats.studentsRegistered}/${activeStudents} SV đang học`} />
          <Metric label="Chưa có điểm" value={stats.pendingScores} note="Chờ giảng viên nhập" />
        </div>
      </div>
    </section>
  );
};

export default SemesterBand;
