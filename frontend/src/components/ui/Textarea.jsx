import { useId } from 'react';
import Field from './Field';

const Textarea = ({ label, required, error, hint, className = '', rows = 3, id, ...props }) => {
  const autoId = useId();
  const textareaId = id || autoId;
  return (
    <Field label={label} required={required} error={error} hint={hint} htmlFor={textareaId} className={className}>
      <textarea
        id={textareaId}
        rows={rows}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
          error ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 focus:border-primary-600 focus:ring-primary-100'
        }`}
        {...props}
      />
    </Field>
  );
};

export default Textarea;
