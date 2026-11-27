import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LuChevronDown, LuEye, LuEyeOff } from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../../api/client';
import { ROLE_HOME } from '../../utils/constants';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const DEMO_ACCOUNTS = [
  { role: 'Phòng đào tạo', email: 'admin@sams.edu.vn', password: 'Admin@123' },
  { role: 'Giảng viên', email: 'gv001@sams.edu.vn', password: 'GV001' },
  { role: 'Sinh viên', email: 'sv001@sams.edu.vn', password: 'SV001' },
];

const LoginPage = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  if (user) return <Navigate to={user.mustChangePassword ? '/doi-mat-khau' : ROLE_HOME[user.role]} replace />;

  const updateField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const fillDemo = (account) => {
    setForm({ email: account.email, password: account.password });
    setErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = 'Nhập email do nhà trường cấp';
    if (!form.password) nextErrors.password = 'Nhập mật khẩu';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSubmitting(true);
    try {
      const loggedIn = await login(form.email.trim(), form.password);
      toast.success(`Xin chào, ${loggedIn.displayName}`);
      if (loggedIn.mustChangePassword) {
        navigate('/doi-mat-khau', { replace: true });
        return;
      }
      const from = location.state?.from?.pathname;
      navigate(from && from !== '/' ? from : ROLE_HOME[loggedIn.role], { replace: true });
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Đăng nhập</h1>
      <p className="mt-2 text-sm text-slate-500">Dùng email và mật khẩu do nhà trường cấp.</p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
        <Input
          label="Email"
          type="email"
          autoComplete="username"
          placeholder="Ví dụ: sv001@sams.edu.vn"
          value={form.email}
          error={errors.email}
          onChange={(event) => updateField('email', event.target.value)}
          className="[&_input]:h-11"
        />
        <div className="relative">
          <Input
            label="Mật khẩu"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Nhập mật khẩu của bạn"
            value={form.password}
            error={errors.password}
            onChange={(event) => updateField('password', event.target.value)}
            className="[&_input]:h-11 [&_input]:pr-11"
          />
          <button
            type="button"
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            onClick={() => setShowPassword((current) => !current)}
            className="absolute right-2 top-[33px] rounded-md p-1.5 text-slate-400 hover:text-slate-700"
          >
            {showPassword ? <LuEyeOff className="h-4 w-4" /> : <LuEye className="h-4 w-4" />}
          </button>
        </div>
        <Button type="submit" size="lg" loading={submitting} className="h-11 w-full">
          Đăng nhập
        </Button>
      </form>

      <p className="mt-5 text-sm text-slate-500">Quên mật khẩu? Liên hệ Phòng Đào tạo để được cấp lại.</p>

      <div className="mt-10 rounded-lg border border-slate-200">
        <button
          type="button"
          onClick={() => setDemoOpen((current) => !current)}
          aria-expanded={demoOpen}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-slate-700"
        >
          Tài khoản dùng thử
          <LuChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${demoOpen ? 'rotate-180' : ''}`} />
        </button>
        {demoOpen && (
          <ul className="divide-y divide-slate-100 border-t border-slate-200">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.email}>
                <button
                  type="button"
                  onClick={() => fillDemo(account)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-sm hover:bg-slate-50"
                >
                  <span className="text-slate-700">{account.role}</span>
                  <span className="truncate text-slate-500">{account.email}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
