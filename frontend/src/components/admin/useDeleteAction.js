import { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/client';

const useDeleteAction = (removeFn, { onDone, successMessage = 'Đã xóa thành công' } = {}) => {
  const [target, setTarget] = useState(null);
  const [loading, setLoading] = useState(false);

  const confirm = async () => {
    if (!target) return;
    setLoading(true);
    try {
      const result = await removeFn(target.id);
      toast.success(result?.message || successMessage);
      setTarget(null);
      onDone?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return { target, open: setTarget, close: () => setTarget(null), confirm, loading };
};

export default useDeleteAction;
