import { LuEye, LuPencil, LuTrash2 } from 'react-icons/lu';

const TONES = {
  neutral: 'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
  primary: 'text-primary-700 hover:bg-primary-50',
  danger: 'text-red-600 hover:bg-red-50',
  success: 'text-green-700 hover:bg-green-50',
  warning: 'text-amber-700 hover:bg-amber-50',
};

export const IconAction = ({ icon: Icon, label, onClick, tone = 'neutral', disabled }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    disabled={disabled}
    onClick={(event) => {
      event.stopPropagation();
      onClick?.();
    }}
    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${TONES[tone]}`}
  >
    <Icon className="h-4 w-4" />
  </button>
);

const RowActions = ({ onView, onEdit, onDelete, children }) => (
  <div className="flex items-center justify-end gap-1">
    {children}
    {onView && <IconAction icon={LuEye} label="Xem chi tiết" onClick={onView} />}
    {onEdit && <IconAction icon={LuPencil} label="Sửa" tone="primary" onClick={onEdit} />}
    {onDelete && <IconAction icon={LuTrash2} label="Xóa" tone="danger" onClick={onDelete} />}
  </div>
);

export default RowActions;
