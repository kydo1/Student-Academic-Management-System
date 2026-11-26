import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LuLock, LuSave, LuWandSparkles } from 'react-icons/lu';
import { Badge, Button, Card, EmptyState, ErrorState, Pagination, Spinner } from '../../components/ui';
import usePagedItems from '../../hooks/usePagedItems';
import SectionHeader from '../../components/academic/SectionHeader';
import { scoresApi } from '../../api/scores.api';
import { attendanceApi } from '../../api/attendance.api';
import { getErrorMessage } from '../../api/client';
import { calculateScore, isValidScore, letterTone } from '../../utils/grade';
import { formatScore } from '../../utils/format';

const FIELDS = [
  { key: 'attendanceScore', label: 'Chuyên cần (10%)' },
  { key: 'midtermScore', label: 'Giữa kỳ (30%)' },
  { key: 'finalScore', label: 'Cuối kỳ (60%)' },
];

const toInput = (value) => (value === null || value === undefined ? '' : String(value));

const GradeEntryPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await scoresApi.sectionScores(id);
      setData(result);
      setRows(
        result.rows.map((row) => ({
          ...row,
          attendanceScore: toInput(row.attendanceScore),
          midtermScore: toInput(row.midtermScore),
          finalScore: toInput(row.finalScore),
          dirty: false,
        })),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const readOnly = !data?.isEditable || data?.isLocked;
  const dirtyRows = rows.filter((row) => row.dirty);
  const invalidCount = rows.filter((row) => FIELDS.some((field) => !isValidScore(row[field.key]))).length;

  const preview = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        computed: calculateScore(row),
      })),
    [rows],
  );
  const pagedRows = usePagedItems(preview);

  const updateCell = (enrollmentId, field, value) => {
    setRows((prev) => prev.map((row) => (row.enrollmentId === enrollmentId ? { ...row, [field]: value.replace(',', '.'), dirty: true } : row)));
  };

  const applySuggestion = async () => {
    setSuggesting(true);
    try {
      const summary = await attendanceApi.summary(id);
      if (!summary.totalSessions) {
        toast.error('Lớp chưa có buổi điểm danh nào để gợi ý điểm chuyên cần');
        return;
      }
      const byEnrollment = new Map(summary.students.map((item) => [item.enrollmentId, item.suggestedAttendanceScore]));
      setRows((prev) =>
        prev.map((row) => {
          const suggested = byEnrollment.get(row.enrollmentId);
          if (suggested === null || suggested === undefined) return row;
          return { ...row, attendanceScore: String(suggested), dirty: true };
        }),
      );
      toast.success('Đã điền điểm chuyên cần gợi ý, kiểm tra lại rồi bấm Lưu');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSuggesting(false);
    }
  };

  const handleSave = async () => {
    if (invalidCount) {
      toast.error('Giá trị điểm phải nằm trong khoảng từ 0 đến 10, bước 0.25');
      return;
    }
    setSaving(true);
    try {
      const items = dirtyRows.map((row) => ({
        enrollmentId: row.enrollmentId,
        attendanceScore: row.attendanceScore === '' ? null : Number(row.attendanceScore),
        midtermScore: row.midtermScore === '' ? null : Number(row.midtermScore),
        finalScore: row.finalScore === '' ? null : Number(row.finalScore),
      }));
      await scoresApi.saveSectionScores(id, items);
      toast.success('Cập nhật bảng điểm thành công');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={load} />;

  const graded = preview.filter((row) => row.computed.totalScore !== null);
  const passed = graded.filter((row) => row.computed.isPassed).length;

  return (
    <>
      <SectionHeader section={data.courseSection} enrolledCount={rows.length} />
      {readOnly && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <LuLock className="h-4 w-4 shrink-0" />
          Bảng điểm đã khóa hoặc học kỳ đã kết thúc. Bạn chỉ có thể xem.
        </div>
      )}
      <Card
        title="Bảng nhập điểm"
        description={`Đã có tổng kết ${graded.length}/${rows.length} sinh viên · Đạt ${passed} · Không đạt ${graded.length - passed}`}
        actions={
          !readOnly && (
            <>
              <Button variant="secondary" icon={LuWandSparkles} loading={suggesting} onClick={applySuggestion}>
                Điền điểm CC gợi ý
              </Button>
              <Button icon={LuSave} loading={saving} disabled={dirtyRows.length === 0} onClick={handleSave}>
                Lưu điểm{dirtyRows.length ? ` (${dirtyRows.length})` : ''}
              </Button>
            </>
          )
        }
        bodyClassName="p-0"
      >
        {rows.length === 0 ? (
          <EmptyState title="Lớp học phần chưa có sinh viên" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-[13px] font-medium text-slate-500">
                  <th className="px-4 py-3">STT</th>
                  <th className="px-4 py-3">Sinh viên</th>
                  {FIELDS.map((field) => (
                    <th key={field.key} className="px-2 py-3 text-center">
                      {field.label}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-center">Tổng kết</th>
                  <th className="px-4 py-3 text-center">Điểm chữ</th>
                  <th className="px-4 py-3">Kết quả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedRows.pageItems.map((row, index) => (
                  <tr key={row.enrollmentId} className={row.dirty ? 'bg-primary-50/40' : ''}>
                    <td className="px-4 py-2 text-slate-500">{pagedRows.offset + index + 1}</td>
                    <td className="px-4 py-2">
                      <p className="font-medium text-slate-900">{row.student.fullName}</p>
                      <p className="text-xs text-slate-500">{row.student.studentCode}</p>
                    </td>
                    {FIELDS.map((field) => {
                      const invalid = !isValidScore(row[field.key]);
                      return (
                        <td key={field.key} className="px-2 py-2 text-center">
                          {readOnly ? (
                            formatScore(row[field.key] === '' ? null : row[field.key], 2)
                          ) : (
                            <input
                              type="number"
                              inputMode="decimal"
                              placeholder="0–10"
                              min={0}
                              max={10}
                              step={0.25}
                              aria-label={`${field.label} của ${row.student.fullName}`}
                              value={row[field.key]}
                              onChange={(event) => updateCell(row.enrollmentId, field.key, event.target.value)}
                              className={`h-9 w-20 rounded-lg border px-2 text-center text-sm focus:outline-none focus:ring-2 ${
                                invalid ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 focus:border-primary-600 focus:ring-primary-100'
                              }`}
                            />
                          )}
                        </td>
                      );
                    })}
                    <td className="px-4 py-2 text-center font-semibold text-slate-900">{formatScore(row.computed.totalScore)}</td>
                    <td className="px-4 py-2 text-center">
                      {row.computed.letterGrade ? <Badge tone={letterTone(row.computed.letterGrade)}>{row.computed.letterGrade}</Badge> : '—'}
                    </td>
                    <td className="px-4 py-2">
                      {row.computed.totalScore === null ? (
                        <Badge>Chưa đủ điểm</Badge>
                      ) : row.computed.isPassed ? (
                        <Badge tone="success">Đạt</Badge>
                      ) : (
                        <Badge tone="danger">Không đạt</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination pagination={pagedRows.pagination} onChange={pagedRows.setPage} />
          </div>
        )}
      </Card>
      <p className="mt-3 text-xs text-slate-500">
        Tổng kết = CC × 10% + GK × 30% + CK × 60%, làm tròn 1 chữ số. Đạt khi tổng kết từ 4.0. Điểm nhập theo bước 0.25.
      </p>
    </>
  );
};

export default GradeEntryPage;
