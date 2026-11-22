import { useCallback, useState } from 'react';
import useDebounce from './useDebounce';
import useFetch from './useFetch';

const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined));

const useResourceList = (fetchList, { initialFilters = {}, limit = 10 } = {}) => {
  const [page, setPage] = useState(1);
  const [search, setSearchValue] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const debouncedSearch = useDebounce(search);
  const filterKey = JSON.stringify(filters);

  const { data, loading, error, reload } = useFetch(
    () => fetchList(cleanParams({ page, limit, search: debouncedSearch.trim(), ...filters })),
    [page, debouncedSearch, filterKey, limit],
  );

  const setSearch = useCallback((value) => {
    setSearchValue(value);
    setPage(1);
  }, []);

  const setFilter = useCallback((key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }, []);

  return {
    items: data?.items || [],
    pagination: data?.pagination,
    loading,
    error,
    reload,
    page,
    setPage,
    search,
    setSearch,
    filters,
    setFilter,
  };
};

export default useResourceList;
