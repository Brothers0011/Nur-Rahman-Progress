import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useFormat, useT } from '@/hooks/useLanguage';
import { useSemesters, NO_SEMESTER } from '@/hooks/useSemesters';
import { SemesterSelect } from '@/components/SemesterSelect';
import { EmptyState, ErrorState, PaperCard, SectionTag } from '@/components/app';
import { Trophy, History, Loader2, Star } from 'lucide-react';
import { cleanReason } from '@/features/family-home/summary';
import { cn } from '@/lib/utils';

interface StudentPointsListProps {
  studentId: number;
  headerControls?: React.ReactNode;
}

interface PointsRow {
  id: string;
  points: number | string | null;
  reason: string | null;
  created_at: string;
}

/**
 * سجل نقاط طالب واحد (للطالب نفسه، ولولي أمره عبر ParentPointsList فقط).
 * صفوف لا جدول، والنقاط بإشارتها الصحيحة (+٥ و-٤) بـformatPoints.
 */
const StudentPointsList = ({ studentId, headerControls }: StudentPointsListProps) => {
  const t = useT();
  const fmt = useFormat();
  const [history, setHistory] = useState<PointsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const { selectedSemesterId, setSelectedSemesterId } = useSemesters();

  const fetchPoints = async () => {
    if (selectedSemesterId === '') return; // ننتظر تحميل الفصول
    setLoading(true);
    setFailed(false);
    try {
      /* eslint-disable-next-line @typescript-eslint/no-explicit-any -- جدول بلا أنواع مولدة */
      let query = (supabase.from('student_points' as any) as any)
        .select('*')
        .eq('student_number', studentId)
        .order('created_at', { ascending: false });
      if (selectedSemesterId !== NO_SEMESTER) {
        query = query.or(`semester_id.eq.${selectedSemesterId},semester_id.is.null`);
      }
      const { data, error } = await query;
      if (error) throw error;
      setHistory((data || []) as PointsRow[]);
    } catch (err) {
      console.error('Error fetching points:', err);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (studentId) fetchPoints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId, selectedSemesterId]);

  const total = history.reduce((acc, r) => acc + (Number(r.points) || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 w-full">
        {headerControls}
        <SemesterSelect selectedSemesterId={selectedSemesterId} onSemesterChange={setSelectedSemesterId} />
      </div>

      {loading ? (
        <div className="flex justify-center py-16" role="status" aria-label={t('loading')}>
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
        </div>
      ) : failed ? (
        <ErrorState title={t('familyLoadError')} description={t('familyLoadErrorHint')} onRetry={fetchPoints} retryLabel={t('familyRetry')} />
      ) : (
        <>
          <PaperCard className="flex items-center justify-between gap-4" data-testid="points-total">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-control bg-gold/15 text-gold">
                <Trophy className="h-6 w-6" aria-hidden />
              </span>
              <span className="text-h3 text-foreground">{t('totalPoints')}</span>
            </div>
            <span className="flex items-center gap-1.5 text-display font-black text-gold">
              <Star className="h-6 w-6 fill-current" aria-hidden />
              <bdi>{fmt.points(total) || fmt.number(0)}</bdi>
            </span>
          </PaperCard>

          <PaperCard className="space-y-3">
            <SectionTag icon={History} as="h3">{t('pointsHistory')}</SectionTag>
            {history.length === 0 ? (
              <EmptyState icon={Star} title={t('noPointsHistory')} className="border-0 py-6" />
            ) : (
              <ul className="divide-y divide-border" data-testid="points-rows">
                {history.map(item => {
                  const n = Number(item.points) || 0;
                  return (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-body-lg text-foreground break-words">{cleanReason(item.reason || '') || '-'}</p>
                        <p className="text-meta text-muted-foreground">{fmt.date(item.created_at, 'long')}</p>
                      </div>
                      <bdi
                        className={cn('shrink-0 text-h2 font-black', n < 0 ? 'text-danger' : 'text-success')}
                        data-testid="points-value"
                      >
                        {fmt.points(n) || fmt.number(0)}
                      </bdi>
                    </li>
                  );
                })}
              </ul>
            )}
          </PaperCard>
        </>
      )}
    </div>
  );
};

export default StudentPointsList;
