import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
    <p className="text-6xl font-bold text-primary-700">404</p>
    <h1 className="mt-4 text-xl font-semibold text-slate-900">Không tìm thấy trang</h1>
    <p className="mt-2 text-sm text-slate-500">Đường dẫn không tồn tại hoặc đã bị thay đổi.</p>
    <Link to="/" className="mt-6 rounded-lg bg-primary-700 px-4 py-2 text-sm font-medium text-white hover:bg-primary-800">
      Về trang chủ
    </Link>
  </div>
);

export default NotFoundPage;
