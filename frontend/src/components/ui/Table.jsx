import Spinner from './Spinner';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import Pagination from './Pagination';
import usePagedItems, { PAGE_SIZE } from '../../hooks/usePagedItems';

const Table = ({
  columns,
  data = [],
  loading = false,
  error,
  onRetry,
  rowKey = 'id',
  emptyTitle = 'Chưa có dữ liệu',
  emptyDescription,
  onRowClick,
  pageSize = PAGE_SIZE,
}) => {
  const { pageItems, offset, pagination, setPage } = usePagedItems(data, pageSize);

  if (error) return <ErrorState message={error} onRetry={onRetry} />;

  return (
    <div className="relative overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`whitespace-nowrap px-4 py-3 text-left text-[13px] font-medium text-slate-500 ${column.headerClassName || ''}`}
                style={column.width ? { width: column.width } : undefined}
              >
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {!loading &&
            pageItems.map((row, index) => (
              <tr
                key={typeof rowKey === 'function' ? rowKey(row) : row[rowKey] ?? offset + index}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`transition-colors hover:bg-primary-50/50 ${onRowClick ? 'cursor-pointer' : ''}`}
              >
                {columns.map((column) => (
                  <td key={column.key} className={`px-4 py-3 align-middle text-slate-700 ${column.className || ''}`}>
                    {column.render ? column.render(row, offset + index) : row[column.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
      {loading && (
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      )}
      {!loading && data.length === 0 && <EmptyState title={emptyTitle} description={emptyDescription} />}
      {!loading && <Pagination pagination={pagination} onChange={setPage} />}
    </div>
  );
};

export default Table;
