import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, ErrorState, SearchInput, Spinner, StatusBadge, Table } from '../../components/ui';
import SectionHeader from '../../components/academic/SectionHeader';
import { courseSectionsApi } from '../../api/courseSections.api';
import useFetch from '../../hooks/useFetch';
import { GENDER_LABELS, STUDENT_STATUS } from '../../utils/constants';
import { formatDate } from '../../utils/format';

const CourseSectionDetailPage = () => {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => courseSectionsApi.students(id), [id]);
  const [search, setSearch] = useState('');

  const students = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const list = data?.students || [];
    if (!keyword) return list;
    return list.filter((item) => item.studentCode.toLowerCase().includes(keyword) || item.fullName.toLowerCase().includes(keyword));
  }, [data, search]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const columns = [
    { key: 'index', title: 'STT', width: 60, render: (_, index) => index + 1 },
    { key: 'studentCode', title: 'Mã SV', render: (row) => <span className="font-medium text-slate-900">{row.studentCode}</span> },
    { key: 'fullName', title: 'Họ tên' },
    { key: 'class', title: 'Lớp', render: (row) => row.academicClass?.classCode },
    { key: 'gender', title: 'Giới tính', render: (row) => GENDER_LABELS[row.gender] },
    { key: 'dob', title: 'Ngày sinh', render: (row) => formatDate(row.dob) },
    { key: 'email', title: 'Email', render: (row) => row.email },
    { key: 'status', title: 'Trạng thái', render: (row) => <StatusBadge map={STUDENT_STATUS} value={row.status} /> },
  ];

  return (
    <>
      <SectionHeader section={data.courseSection} enrolledCount={data.students.length} />
      <Card
        title="Danh sách sinh viên"
        description={`${data.students.length} sinh viên đã đăng ký`}
        actions={<SearchInput className="w-64" value={search} onChange={setSearch} placeholder="Tìm mã SV, họ tên" />}
        bodyClassName="p-0"
      >
        <Table columns={columns} data={students} emptyTitle="Lớp học phần chưa có sinh viên đăng ký" />
      </Card>
    </>
  );
};

export default CourseSectionDetailPage;
