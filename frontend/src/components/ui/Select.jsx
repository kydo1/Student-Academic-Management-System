import { forwardRef, useId } from 'react';
import Field, { controlClass } from './Field';

const Select = forwardRef(
  ({ label, required, error, hint, options = [], placeholder, className = '', id, ...props }, ref) => {
    const autoId = useId();
    const selectId = id || autoId;
    return (
      <Field label={label} required={required} error={error} hint={hint} htmlFor={selectId} className={className}>
        <select ref={ref} id={selectId} className={controlClass(error)} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
    );
  },
);

Select.displayName = 'Select';

export default Select;
