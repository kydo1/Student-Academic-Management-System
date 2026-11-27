import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LuArrowLeft, LuSave } from 'react-icons/lu';
import { classesApi } from '../../api/classes.api';
import { teachersApi } from '../../api/teachers.api';
import { getErrorMessage } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import useOptions from '../../hooks/useOptions';
import { GENDER_LABELS, STUDENT_STATUS } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import { Button, Card, ErrorState, PageHeader, Select, Spinner, StatusBadge, Table } from '../../components/ui';

const ClassDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const detail = useFetch(() => classesApi.get(id), [id]);
  const students = useFetch(() => classesApi.students(id), [id]);
  const { options: teacherOptions } = useOptions(teachersApi.list, (item) => ({
    value: String(item.id),
    label: `${item.teacherCode} - ${item.fullName}`,
  }));
  const [advisorId, setAdvisorId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (detail.data) setAdvisorId(detail.data.advisorId ? String(detail.data.advisorId) : '');
  }, [detail.data]);

  const saveAdvisor = async () => {
    setSaving(true);
    try {
      const updated = await classesApi.setAdvisor(id, advisorId ? Number(advisorId) : null);
      detail.setData(updated);
      toast.success('Đã cập nhật giảng viên cố vấn');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (detail.loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (detail.error) return <ErrorState message={detail.error} onRetry={detail.reload} />;

  const item = detail.data;
  const columns = [
    { key: 'index', title: 'STT', render: (row, index) => index + 1, width: 60 },
    { key: 'studentCode', title: 'Mã SV', className: 'font-medium text-slate-900' },
    { key: 'fullName', title: 'Họ tên' },
    { key: 'gender', title: 'Giới tính', render: (row) => GENDER_LABELS[row.gender] },
    { key: 'dob', title: 'Ngày sinh', render: (row) => formatDate(row.dob) },
    { key: 'email', title: 'Email', render: (row) => row.user?.email },
    { key: 'status', title: 'Trạng thái', render: (row) => <StatusBadge map={STUDENT_STATUS} value={row.status} /> },
  ];

  return (
    <div>
      <Link to="/admin/lop" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary-700">
        <LuArrowLeft className="h-4 w-4" /> Quay lại danh sách lớp
      </Link>
      <PageHeader title={`Lớp ${item.classCode}`} description={item.name} />

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card title="Thông tin lớp" className="lg:col-span-2">
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Khoa</dt>
              <dd className="mt-1 font-medium text-slate-900">{item.faculty?.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Niên khóa</dt>
              <dd className="mt-1 font-medium text-slate-900">{item.academicYear}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Sĩ số</dt>
              <dd className="mt-1 font-medium text-slate-900">{item._count?.students ?? 0} sinh viên</dd>
            </div>
          </dl>
        </Card>
        <Card title="Giảng viên cố vấn">
          <div className="space-y-3">
            <Select placeholder="Chưa phân công" options={teacherOptions} value={advisorId} onChange={(event) => setAdvisorId(event.target.value)} aria-label="Giảng viên cố vấn" />
            <Button icon={LuSave} size="sm" loading={saving} onClick={saveAdvisor} className="w-full">
              Lưu cố vấn
            </Button>
          </div>
        </Card>
      </div>

      <Card title="Danh sách sinh viên" bodyClassName="p-0">
        <Table
          columns={columns}
          data={students.data || []}
          loading={students.loading}
          error={students.error}
          onRetry={students.reload}
          emptyTitle="Lớp chưa có sinh viên"
          onRowClick={(row) => navigate(`/admin/sinh-vien/${row.id}`)}
        />
      </Card>
    </div>
  );
};

export default ClassDetailPage;
