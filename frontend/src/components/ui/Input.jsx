import { forwardRef, useId } from 'react';
import Field, { controlClass } from './Field';

const Input = forwardRef(({ label, required, error, hint, className = '', id, ...props }, ref) => {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <Field label={label} required={required} error={error} hint={hint} htmlFor={inputId} className={className}>
      <input ref={ref} id={inputId} className={controlClass(error)} {...props} />
    </Field>
  );
});

Input.displayName = 'Input';

export default Input;
