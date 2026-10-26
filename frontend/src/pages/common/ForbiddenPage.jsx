import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME } from '../../utils/constants';

const ForbiddenPage = () => {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <p className="text-6xl font-bold text-primary-700">403</p>
      <h1 className="mt-4 text-xl font-semibold text-slate-900">Bạn không có quyền truy cập trang này</h1>
      <p className="mt-2 text-sm text-slate-500">Vui lòng quay lại trang chủ theo vai trò của bạn.</p>
      <Link to={user ? ROLE_HOME[user.role] : '/login'} className="mt-6 rounded-lg bg-primary-700 px-4 py-2 text-sm font-medium text-white hover:bg-primary-800">
        Về trang chủ
      </Link>
    </div>
  );
};

export default ForbiddenPage;
