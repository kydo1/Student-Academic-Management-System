import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import dayjs from 'dayjs';
import { LuGraduationCap } from 'react-icons/lu';
import { publicApi } from '../api/public.api';
import { formatDate } from '../utils/format';

const semesterProgress = (semester) => {
  const start = dayjs(semester.startDate);
  const end = dayjs(semester.endDate);
  const total = Math.max(1, end.diff(start, 'day'));
  const passed = Math.min(total, Math.max(0, dayjs().diff(start, 'day')));
  return { ratio: passed / total, week: Math.ceil((passed + 1) / 7), totalWeeks: Math.ceil(total / 7) };
};

const SemesterPanel = ({ overview }) => {
  if (!overview?.semester) {
    return <p className="max-w-md text-lg leading-relaxed text-slate-200">Tra cứu lịch học, đăng ký học phần, xem điểm và chuyên cần trên một cổng duy nhất.</p>;
  }
  const { semester, openSections } = overview;
  const progress = semesterProgress(semester);
  const isActive = semester.status === 'ACTIVE';

  return (
    <div className="max-w-xl">
      <p className="flex items-center gap-2 text-sm font-medium text-slate-200">
        <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-amber-400'}`} />
        {isActive ? 'Học kỳ đang diễn ra' : 'Học kỳ sắp bắt đầu'}
      </p>
      <p className="mt-3 text-4xl font-semibold leading-tight text-white">
        {semester.name}, năm học {semester.academicYear}
      </p>

      <dl className="mt-8 grid grid-cols-[1.4fr_1fr_1fr] divide-x divide-white/15 border-y border-white/15">
        <div className="py-4 pr-4">
          <dt className="text-xs text-slate-300">Thời gian</dt>
          <dd className="mt-1 text-sm font-medium text-white">
            {formatDate(semester.startDate)} – {formatDate(semester.endDate)}
          </dd>
        </div>
        <div className="px-4 py-4">
          <dt className="text-xs text-slate-300">Lớp học phần đang mở</dt>
          <dd className="mt-1 text-sm font-medium text-white">{openSections} lớp</dd>
        </div>
        <div className="py-4 pl-4">
          <dt className="text-xs text-slate-300">Giới hạn đăng ký</dt>
          <dd className="mt-1 text-sm font-medium text-white">{semester.maxCredits} tín chỉ</dd>
        </div>
      </dl>

      {isActive && (
        <div className="mt-6">
          <div className="flex justify-between text-xs text-slate-300">
            <span>
              Tuần {Math.min(progress.week, progress.totalWeeks)} trên {progress.totalWeeks}
            </span>
            <span>Đã qua {Math.round(progress.ratio * 100)}% thời gian học kỳ</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-white" style={{ width: `${progress.ratio * 100}%` }} />
          </div>
        </div>
      )}
    </div>
  );
};

const AuthLayout = () => {
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    publicApi.overview().then(setOverview).catch(() => setOverview(null));
  }, []);

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(480px,5fr)_7fr]">
      <div className="flex min-h-screen flex-col px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-700 text-white">
            <LuGraduationCap className="h-6 w-6" />
          </span>
          <div className="leading-tight">
            <p className="text-base font-bold text-slate-900">SAMS</p>
            <p className="text-xs text-slate-500">Cổng thông tin học vụ</p>
          </div>
        </div>

        <div className="flex flex-1 items-center py-12">
          <div className="w-full max-w-sm">
            <Outlet />
          </div>
        </div>

        <p className="text-xs text-slate-400">© {new Date().getFullYear()} Hệ thống quản lý và theo dõi học tập sinh viên</p>
      </div>

      <div className="relative hidden overflow-hidden lg:block">
        <img src="/images/campus.jpg" alt="Khuôn viên trường" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-navy-900/60" />
        <div className="relative flex h-full flex-col justify-end p-14">
          <SemesterPanel overview={overview} />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
