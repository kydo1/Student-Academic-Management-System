import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage, getFieldErrors } from '../api/client';

const useFormState = (initialValues) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const setField = useCallback((name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  }, []);

  const bind = useCallback(
    (name) => ({
      name,
      value: values[name] ?? '',
      error: errors[name],
      onChange: (event) => setField(name, event.target.value),
    }),
    [values, errors, setField],
  );

  const reset = useCallback((nextValues) => {
    setValues(nextValues);
    setErrors({});
  }, []);

  const submit = useCallback(
    async (action, { successMessage, onSuccess } = {}) => {
      setSubmitting(true);
      setErrors({});
      try {
        const result = await action(values);
        if (successMessage) toast.success(successMessage);
        onSuccess?.(result);
        return result;
      } catch (error) {
        setErrors(getFieldErrors(error));
        toast.error(getErrorMessage(error));
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [values],
  );

  return { values, setValues, errors, setErrors, setField, bind, reset, submit, submitting };
};

export default useFormState;
