const TONES = {
  success: 'bg-green-50 text-green-700 ring-green-600/20',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  danger: 'bg-red-50 text-red-700 ring-red-600/20',
  info: 'bg-cyan-50 text-cyan-700 ring-cyan-600/20',
  primary: 'bg-primary-50 text-primary-700 ring-primary-700/20',
  neutral: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

const Badge = ({ tone = 'neutral', children, className = '' }) => (
  <span className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone]} ${className}`}>
    {children}
  </span>
);

export const StatusBadge = ({ map, value }) => {
  const item = map[value];
  if (!item) return <Badge>{value || '—'}</Badge>;
  return <Badge tone={item.tone}>{item.label}</Badge>;
};

export default Badge;
