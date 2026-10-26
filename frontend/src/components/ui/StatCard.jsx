const TONES = {
  primary: 'bg-primary-50 text-primary-700',
  success: 'bg-green-50 text-green-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
  info: 'bg-cyan-50 text-cyan-700',
  neutral: 'bg-slate-100 text-slate-600',
};

const StatCard = ({ label, value, hint, icon: Icon, tone = 'primary' }) => (
  <div className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    {Icon && (
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}>
        <Icon className="h-5 w-5" />
      </span>
    )}
    <div className="min-w-0">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value ?? '—'}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  </div>
);

export default StatCard;
