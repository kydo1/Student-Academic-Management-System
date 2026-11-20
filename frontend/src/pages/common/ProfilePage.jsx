import { useEffect } from 'react';
import { LuSave } from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth.api';
import { GENDER_LABELS, ROLE_LABELS, STUDENT_STATUS } from '../../utils/constants';
import { formatDate, formatDateTime, toInputDate } from '../../utils/format';
import useFormState from '../../hooks/useFormState';
import { StatusBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import PageHeader from '../../components/ui/PageHeader';
import Textarea from '../../components/ui/Textarea';

const InfoRow = ({ label, children }) => (
  <div className="grid grid-cols-3 gap-3 py-2.5 text-sm">
    <dt className="text-slate-500">{label}</dt>
    <dd className="col-span-2 font-medium text-slate-900">{children || '—'}</dd>
  </div>
);

const buildInitial = (user) => {
  const profile = user?.profile || {};
  if (user?.role === 'STUDENT') return { phone: profile.phone || '', address: profile.address || '', dob: toInputDate(profile.dob) };
  if (user?.role === 'TEACHER') return { phone: profile.phone || '', specialization: profile.specialization || '' };
  return {};
};

const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const form = useFormState(buildInitial(user));
  const profile = user?.profile;

  useEffect(() => {
    form.reset(buildInitial(user));
  }, [user?.id]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    await form.submit(authApi.updateProfile, {
      successMessage: 'Cập nhật thông tin thành công',
      onSuccess: (me) => setUser(me),
    });
  };

  return (
    <div>
      <PageHeader title="Hồ sơ cá nhân" description="Xem thông tin tài khoản và cập nhật các thông tin được phép thay đổi." />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Thông tin tài khoản" className="lg:col-span-3">
          <dl className="divide-y divide-slate-100">
            <InfoRow label="Họ tên">{user?.displayName}</InfoRow>
            <InfoRow label="Email">{user?.email}</InfoRow>
            <InfoRow label="Vai trò">{ROLE_LABELS[user?.role]}</InfoRow>
            {user?.role === 'STUDENT' && profile && (
              <>
                <InfoRow label="Mã sinh viên">{profile.studentCode}</InfoRow>
                <InfoRow label="Giới tính">{GENDER_LABELS[profile.gender]}</InfoRow>
                <InfoRow label="Ngày sinh">{formatDate(profile.dob)}</InfoRow>
                <InfoRow label="Khoa">{profile.faculty?.name}</InfoRow>
                <InfoRow label="Lớp">
                  {profile.academicClass ? `${profile.academicClass.classCode} - ${profile.academicClass.name}` : null}
                </InfoRow>
                <InfoRow label="Niên khóa">{profile.academicClass?.academicYear}</InfoRow>
                <InfoRow label="Trạng thái">
                  <StatusBadge map={STUDENT_STATUS} value={profile.status} />
                </InfoRow>
              </>
            )}
            {user?.role === 'TEACHER' && profile && (
              <>
                <InfoRow label="Mã giảng viên">{profile.teacherCode}</InfoRow>
                <InfoRow label="Học hàm/học vị">{profile.academicTitle}</InfoRow>
                <InfoRow label="Khoa">{profile.faculty?.name}</InfoRow>
                <InfoRow label="Chuyên môn">{profile.specialization}</InfoRow>
              </>
            )}
            <InfoRow label="Đăng nhập gần nhất">{formatDateTime(user?.lastLoginAt)}</InfoRow>
          </dl>
        </Card>

        <Card title="Cập nhật thông tin" className="lg:col-span-2">
          {user?.role === 'ADMIN' ? (
            <p className="text-sm text-slate-500">Tài khoản quản trị không có hồ sơ cá nhân để cập nhật. Bạn có thể đổi mật khẩu ở góc trên bên phải.</p>
          ) : (
            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <Input label="Số điện thoại" placeholder="0912345678" {...form.bind('phone')} />
              {user?.role === 'STUDENT' && (
                <>
                  <Input label="Ngày sinh" type="date" {...form.bind('dob')} />
                  <Textarea label="Địa chỉ" placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố" {...form.bind('address')} />
                </>
              )}
              {user?.role === 'TEACHER' && <Input label="Chuyên môn" placeholder="VD: Công nghệ phần mềm" {...form.bind('specialization')} />}
              <p className="text-xs text-slate-500">Các thông tin khác do phòng đào tạo quản lý. Liên hệ quản trị viên nếu cần thay đổi.</p>
              <div className="flex justify-end">
                <Button type="submit" icon={LuSave} loading={form.submitting}>
                  Lưu thay đổi
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};

export default ProfilePage;
