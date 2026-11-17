import { DAY_OF_WEEK_LABELS } from '../../utils/constants';
import EmptyState from '../ui/EmptyState';

const DAYS = [2, 3, 4, 5, 6, 7, 8];
const PERIODS = Array.from({ length: 12 }, (_, index) => index + 1);

const COLORS = [
  'bg-blue-50 border-blue-200 text-blue-900',
  'bg-green-50 border-green-200 text-green-900',
  'bg-amber-50 border-amber-200 text-amber-900',
  'bg-cyan-50 border-cyan-200 text-cyan-900',
  'bg-rose-50 border-rose-200 text-rose-900',
  'bg-violet-50 border-violet-200 text-violet-900',
  'bg-lime-50 border-lime-200 text-lime-900',
  'bg-orange-50 border-orange-200 text-orange-900',
];

const WeeklySchedule = ({ entries, subtitle = (entry) => entry.teacher?.fullName, emptyTitle = 'Chưa có lịch học' }) => {
  if (!entries.length) return <EmptyState title={emptyTitle} />;
  const colored = entries.map((entry, index) => ({ ...entry, color: COLORS[index % COLORS.length] }));
  const byDay = DAYS.map((day) => ({ day, items: colored.filter((entry) => entry.dayOfWeek === day).sort((a, b) => a.startPeriod - b.startPeriod) }));

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <div className="grid min-w-[760px] grid-cols-[56px_repeat(7,minmax(0,1fr))] text-xs">
          <div className="border-b border-slate-200 bg-slate-50 p-2" />
          {DAYS.map((day) => (
            <div key={day} className="border-b border-l border-slate-200 bg-slate-50 p-2 text-center font-semibold text-slate-600">
              {DAY_OF_WEEK_LABELS[day]}
            </div>
          ))}
          <div className="relative col-span-8 grid grid-cols-[56px_repeat(7,minmax(0,1fr))]" style={{ gridTemplateRows: 'repeat(12, 44px)' }}>
            {PERIODS.map((period) => (
              <div key={`label-${period}`} className="flex items-center justify-center border-b border-slate-100 text-slate-400" style={{ gridColumn: 1, gridRow: period }}>
                Tiết {period}
              </div>
            ))}
            {PERIODS.flatMap((period) =>
              DAYS.map((day, dayIndex) => (
                <div key={`${day}-${period}`} className="border-b border-l border-slate-100" style={{ gridColumn: dayIndex + 2, gridRow: period }} />
              )),
            )}
            {colored.map((entry) => (
              <div
                key={entry.key ?? entry.courseSectionId ?? entry.id}
                className={`m-0.5 overflow-hidden rounded-md border p-1.5 ${entry.color}`}
                style={{ gridColumn: DAYS.indexOf(entry.dayOfWeek) + 2, gridRow: `${entry.startPeriod} / ${entry.endPeriod + 1}` }}
              >
                <p className="truncate font-semibold">{entry.subject?.name}</p>
                <p className="truncate opacity-80">{entry.sectionCode}</p>
                <p className="truncate opacity-80">
                  Tiết {entry.startPeriod}-{entry.endPeriod} · {entry.room || '—'}
                </p>
                {subtitle(entry) && <p className="truncate opacity-80">{subtitle(entry)}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="space-y-4 md:hidden">
        {byDay
          .filter((group) => group.items.length)
          .map((group) => (
            <div key={group.day}>
              <p className="mb-2 text-sm font-semibold text-slate-700">{DAY_OF_WEEK_LABELS[group.day]}</p>
              <div className="space-y-2">
                {group.items.map((entry) => (
                  <div key={entry.key ?? entry.courseSectionId ?? entry.id} className={`rounded-lg border p-3 text-sm ${entry.color}`}>
                    <p className="font-semibold">{entry.subject?.name}</p>
                    <p className="text-xs opacity-80">
                      {entry.sectionCode} · Tiết {entry.startPeriod}-{entry.endPeriod} · Phòng {entry.room || '—'}
                    </p>
                    {subtitle(entry) && <p className="text-xs opacity-80">{subtitle(entry)}</p>}
                  </div>
                ))}
              </div>
            </div>
          ))}
      </div>
    </>
  );
};

export default WeeklySchedule;
