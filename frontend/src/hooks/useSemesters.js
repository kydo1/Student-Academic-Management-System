import { useEffect, useState } from 'react';
import { semestersApi } from '../api/semesters.api';

const pickDefault = (items) =>
  items.find((item) => item.status === 'ACTIVE') || items.find((item) => item.status === 'UPCOMING') || items[0];

const useSemesters = ({ autoSelect = true } = {}) => {
  const [semesters, setSemesters] = useState([]);
  const [semesterId, setSemesterId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    semestersApi
      .list({ limit: 100 })
      .then(({ items }) => {
        if (cancelled) return;
        setSemesters(items);
        if (autoSelect && items.length) setSemesterId(String(pickDefault(items).id));
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [autoSelect]);

  const options = semesters.map((item) => ({ value: String(item.id), label: `${item.name} (${item.academicYear})` }));
  const selected = semesters.find((item) => String(item.id) === String(semesterId)) || null;

  return { semesters, options, semesterId, setSemesterId, selected, loading };
};

export default useSemesters;
