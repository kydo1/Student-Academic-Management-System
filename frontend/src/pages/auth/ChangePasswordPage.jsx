import { useNavigate } from 'react-router-dom';
import { LuInfo, LuSave } from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth.api';
import { ROLE_HOME } from '../../utils/constants';
import useFormState from '../../hooks/useFormState';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import PageHeader from '../../components/ui/PageHeader';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

const ChangePasswordPage = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const form = useFormState(EMPTY);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = form.values;
    const errors = {};
    if (!currentPassword) errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại';
    if (newPassword.length < 6) errors.newPassword = 'Mật khẩu mới tối thiểu 6 ký tự';
    if (newPassword && newPassword === currentPassword) errors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại';
    if (confirmPassword !== newPassword) errors.confirmPassword = 'Mật khẩu nhập lại không khớp';
    if (Object.keys(errors).length) {
      form.setErrors(errors);
      return;
    }
    const wasForced = user?.mustChangePassword;
    await form.submit(authApi.changePassword, {
      successMessage: 'Đổi mật khẩu thành công',
      onSuccess: async () => {
        form.reset(EMPTY);
        const me = await refreshUser();
        if (wasForced && me) navigate(ROLE_HOME[me.role], { replace: true });
      },
    });
  };

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Đổi mật khẩu" description="Mật khẩu mới tối thiểu 6 ký tự và khác mật khẩu hiện tại." />
      {user?.mustChangePassword && (
        <div className="mb-4 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <LuInfo className="mt-0.5 h-5 w-5 shrink-0" />
          <p>Đây là lần đăng nhập đầu tiên hoặc mật khẩu vừa được đặt lại. Vui lòng đổi mật khẩu để tiếp tục sử dụng hệ thống.</p>
        </div>
      )}
      <Card>
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Input label="Mật khẩu hiện tại" placeholder="Nhập mật khẩu đang dùng" type="password" autoComplete="current-password" required {...form.bind('currentPassword')} />
          <Input label="Mật khẩu mới" placeholder="Tối thiểu 6 ký tự, khác mật khẩu cũ" type="password" autoComplete="new-password" required {...form.bind('newPassword')} />
          <Input label="Nhập lại mật khẩu mới" placeholder="Nhập lại mật khẩu mới để xác nhận" type="password" autoComplete="new-password" required {...form.bind('confirmPassword')} />
          <div className="flex justify-end pt-2">
            <Button type="submit" icon={LuSave} loading={form.submitting}>
              Lưu mật khẩu
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default ChangePasswordPage;
