import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { LuLock, LuLockOpen } from 'react-icons/lu';
import { Badge, Button, Card, PageHeader, Pagination, SearchInput, Select, Table } from '../../components/ui';
import { scoresApi } from '../../api/scores.api';
import { courseSectionsApi } from '../../api/courseSections.api';
import { getErrorMessage } from '../../api/client';
import useSemesters from '../../hooks/useSemesters';
import useDebounce from '../../hooks/useDebounce';
import { formatScore } from '../../utils/format';
import { letterTone } from '../../utils/grade';

const RESULT_OPTIONS = [
  { value: 'PASSED', label: 'Đạt' },
  { value: 'FAILED', label: 'Không đạt' },
  { value: 'PENDING', label: 'Chưa có điểm tổng kết' },
];

const ScoresPage = () => {
  const { options: semesterOptions, semesterId, setSemesterId } = useSemesters();
  const [sections, setSections] = useState([]);
  const [sectionId, setSectionId] = useState('');
  const [result, setResult] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ items: [], pagination: null, loading: true, error: null });
  const [lockLoading, setLockLoading] = useState(null);

  useEffect(() => {
    setSectionId('');
    if (!semesterId) return setSections([]);
    courseSectionsApi.list({ semesterId, limit: 100 }).then(({ items }) => setSections(items)).catch(() => setSections([]));
  }, [semesterId]);

  const load = async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await scoresApi.list({
        page,
        limit: 10,
        semesterId: semesterId || undefined,
        courseSectionId: sectionId || undefined,
        result: result || undefined,
        search: debouncedSearch || undefined,
      });
      setState({ ...data, loading: false, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: getErrorMessage(error) }));
    }
  };

  useEffect(() => {
    load();
  }, [page, semesterId, sectionId, result, debouncedSearch]);

  useEffect(() => setPage(1), [semesterId, sectionId, result, debouncedSearch]);

  const toggleRow = async (row) => {
    setLockLoading(row.scoreId);
    try {
      await scoresApi.lock(row.scoreId, !row.isLocked);
      toast.success(row.isLocked ? 'Đã mở khóa điểm' : 'Đã khóa điểm');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLockLoading(null);
    }
  };

  const toggleSection = async (isLocked) => {
    setLockLoading('section');
    try {
      const data = await scoresApi.lockSection(sectionId, isLocked);
      toast.success(`${isLocked ? 'Đã khóa' : 'Đã mở khóa'} ${data.updated} bản ghi điểm`);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLockLoading(null);
    }
  };

  const columns = [
    {
      key: 'student',
      title: 'Sinh viên',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.student.fullName}</p>
          <p className="text-xs text-slate-500">{row.student.studentCode}</p>
        </div>
      ),
    },
    {
      key: 'section',
      title: 'Lớp học phần',
      render: (row) => (
        <div>
          <p className="text-slate-900">{row.courseSection.subject.name}</p>
          <p className="text-xs text-slate-500">
            {row.courseSection.sectionCode} · GV {row.courseSection.teacher.fullName}
          </p>
        </div>
      ),
    },
    { key: 'attendanceScore', title: 'CC', className: 'text-center', render: (row) => formatScore(row.attendanceScore, 2) },
    { key: 'midtermScore', title: 'GK', className: 'text-center', render: (row) => formatScore(row.midtermScore, 2) },
    { key: 'finalScore', title: 'CK', className: 'text-center', render: (row) => formatScore(row.finalScore, 2) },
    { key: 'totalScore', title: 'Tổng kết', className: 'text-center font-semibold', render: (row) => formatScore(row.totalScore) },
    { key: 'letterGrade', title: 'Điểm chữ', className: 'text-center', render: (row) => (row.letterGrade ? <Badge tone={letterTone(row.letterGrade)}>{row.letterGrade}</Badge> : '—') },
    {
      key: 'result',
      title: 'Kết quả',
      render: (row) =>
        row.totalScore === null ? <Badge>Chưa đủ điểm</Badge> : row.isPassed ? <Badge tone="success">Đạt</Badge> : <Badge tone="danger">Không đạt</Badge>,
    },
    {
      key: 'lock',
      title: 'Khóa',
      className: 'text-right',
      render: (row) =>
        row.scoreId ? (
          <Button
            size="sm"
            variant={row.isLocked ? 'secondary' : 'ghost'}
            icon={row.isLocked ? LuLock : LuLockOpen}
            loading={lockLoading === row.scoreId}
            onClick={() => toggleRow(row)}
          >
            {row.isLocked ? 'Đã khóa' : 'Đang mở'}
          </Button>
        ) : (
          <span className="text-xs text-slate-400">Chưa nhập</span>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Quản lý điểm"
        description="Xem điểm theo học kỳ và lớp học phần. Admin chỉ xem, có thể khóa hoặc mở khóa bảng điểm."
        actions={
          sectionId && (
            <>
              <Button variant="secondary" icon={LuLockOpen} loading={lockLoading === 'section'} onClick={() => toggleSection(false)}>
                Mở khóa lớp
              </Button>
              <Button icon={LuLock} loading={lockLoading === 'section'} onClick={() => toggleSection(true)}>
                Khóa cả lớp
              </Button>
            </>
          )
        }
      />
      <Card bodyClassName="p-0">
        <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-4">
          <Select options={semesterOptions} placeholder="Tất cả học kỳ" value={semesterId} onChange={(event) => setSemesterId(event.target.value)} aria-label="Học kỳ" />
          <Select
            options={sections.map((item) => ({ value: String(item.id), label: `${item.sectionCode} - ${item.subject.name}` }))}
            placeholder="Tất cả lớp học phần"
            value={sectionId}
            onChange={(event) => setSectionId(event.target.value)}
            aria-label="Lớp học phần"
          />
          <Select options={RESULT_OPTIONS} placeholder="Tất cả kết quả" value={result} onChange={(event) => setResult(event.target.value)} aria-label="Kết quả" />
          <SearchInput value={search} onChange={setSearch} placeholder="Tìm mã SV, họ tên" />
        </div>
        <Table columns={columns} data={state.items} rowKey="enrollmentId" loading={state.loading} error={state.error} onRetry={load} emptyTitle="Chưa có dữ liệu điểm" />
        <Pagination pagination={state.pagination} onChange={setPage} />
      </Card>
    </>
  );
};

export default ScoresPage;
