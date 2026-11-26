import { useEffect, useState } from 'react';
import { Card, ErrorState, PageHeader, Select, Spinner } from '../../components/ui';
import WeeklySchedule from '../../components/academic/WeeklySchedule';
import { enrollmentsApi } from '../../api/enrollments.api';
import { getErrorMessage } from '../../api/client';
import useSemesters from '../../hooks/useSemesters';

const TimetablePage = () => {
  const { options, semesterId, setSemesterId, loading: semestersLoading } = useSemesters();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await enrollmentsApi.timetable({ semesterId: semesterId || undefined }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!semestersLoading) load();
  }, [semesterId, semestersLoading]);

  return (
    <>
      <PageHeader
        title="Thời khóa biểu"
        description={data?.semester ? `${data.semester.name} (${data.semester.academicYear}) · ${data.entries.length} lớp học phần` : undefined}
        actions={<Select className="w-64" options={options} value={semesterId} onChange={(event) => setSemesterId(event.target.value)} aria-label="Học kỳ" />}
      />
      {loading && (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      )}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && (
        <Card bodyClassName="p-3 sm:p-4">
          <WeeklySchedule entries={data.entries.map((entry) => ({ ...entry, key: entry.enrollmentId }))} emptyTitle="Bạn chưa đăng ký môn học nào trong kỳ này" />
        </Card>
      )}
    </>
  );
};

export default TimetablePage;
