import { Link, NavLink } from 'react-router-dom';
import { LuArrowLeft, LuClock, LuMapPin, LuUsers } from 'react-icons/lu';
import { StatusBadge } from '../ui';
import { SEMESTER_STATUS } from '../../utils/constants';
import { formatSchedule } from '../../utils/format';

const TABS = [
  { to: '', label: 'Danh sách sinh viên', end: true },
  { to: 'nhap-diem', label: 'Nhập điểm' },
  { to: 'diem-danh', label: 'Điểm danh' },
  { to: 'chuyen-can', label: 'Thống kê chuyên cần' },
];

const SectionHeader = ({ section, enrolledCount }) => {
  if (!section) return null;
  const base = `/giang-vien/lop-hoc-phan/${section.id}`;
  return (
    <div className="mb-6">
      <Link to="/giang-vien/lop-hoc-phan" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary-700">
        <LuArrowLeft className="h-4 w-4" />
        Lớp học phần
      </Link>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">{section.subject?.name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {section.sectionCode} · {section.subject?.subjectCode} · {section.subject?.credits} tín chỉ · {section.semester?.name} ({section.semester?.academicYear})
          </p>
        </div>
        <StatusBadge map={SEMESTER_STATUS} value={section.semester?.status} />
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <LuClock className="h-4 w-4 text-slate-400" />
          {formatSchedule(section)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <LuMapPin className="h-4 w-4 text-slate-400" />
          Phòng {section.room || '—'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <LuUsers className="h-4 w-4 text-slate-400" />
          {enrolledCount ?? section.enrolledCount ?? 0}/{section.maxStudents} sinh viên
        </span>
      </div>
      <nav className="mt-5 flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map((tab) => (
          <NavLink
            key={tab.label}
            to={tab.to ? `${base}/${tab.to}` : base}
            end={tab.end}
            className={({ isActive }) =>
              `-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'border-primary-700 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-700'
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default SectionHeader;
