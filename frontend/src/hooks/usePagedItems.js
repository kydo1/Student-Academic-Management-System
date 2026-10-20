import { useEffect, useMemo, useState } from 'react';

export const PAGE_SIZE = 10;

const usePagedItems = (items = [], pageSize = PAGE_SIZE) => {
  const [page, setPage] = useState(1);
  const totalItems = items.length;
  const enabled = pageSize > 0;
  const totalPages = enabled ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;
  const currentPage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [totalItems]);

  const pageItems = useMemo(
    () => (enabled ? items.slice((currentPage - 1) * pageSize, currentPage * pageSize) : items),
    [items, enabled, currentPage, pageSize],
  );

  return {
    pageItems,
    offset: enabled ? (currentPage - 1) * pageSize : 0,
    setPage,
    pagination: enabled && totalItems > pageSize ? { page: currentPage, limit: pageSize, totalItems, totalPages } : null,
  };
};

export default usePagedItems;
