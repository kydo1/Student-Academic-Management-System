import { LuTriangleAlert } from 'react-icons/lu';
import Button from './Button';

const ErrorState = ({ message = 'Không thể tải dữ liệu', onRetry }) => (
  <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
      <LuTriangleAlert className="h-6 w-6" />
    </span>
    <p className="mt-3 text-sm text-slate-700">{message}</p>
    {onRetry && (
      <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
        Thử lại
      </Button>
    )}
  </div>
);

export default ErrorState;
