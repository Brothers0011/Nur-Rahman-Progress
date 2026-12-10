/**
 * صفحة تفاصيل ابن واحد (?section=child&id=<id>&tab=recitation|attendance|points): موجز م7.
 * التسميع والحضور والنقاط صفوفاً لا جداول، للهاتف أولاً. ولي الأمر يرى أبناءه فقط،
 * والطالب يرى نفسه فقط. الشرح: docs/PARENT_PAGE.md
 */
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, CalendarCheck, Loader2, Star, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Chip, EmptyState, ErrorState, GradeChip, PaperCard, Segmented } from '@/components/app';
import { useFormat, useT } from '@/hooks/useLanguage';
import { describeRecitation, getCategoryLabel } from '@/domain/recitation';
import { isRashidi } from '@/domain/tracks';
import StudentPointsList from '@/components/StudentPointsList';
import { attendanceRows, type AttendanceRow, type Child } from './summary';
import { loadParentChildren } from './load';

/* eslint-disable @typescript-eslint/no-explicit-any -- جداول بلا أنواع مولدة */

type Tab = 'recitation' | 'attendance' | 'points';
const TABS: Tab[] = ['recitation', 'attendance', 'points'];

interface Props {
  user: { id: string; type: string; student_number?: number | null; first_name?: string | null; last_name?: string | null; name?: string | null; class_name?: string | null };
}

const StatusChip: React.FC<{ status: AttendanceRow['status'] }> = ({ status }) => {
  const t = useT();
  if (status === 'here') return <Chip tone="success">{t('familyStatusHere')}</Chip>;
  if (status === 'absent') return <Chip tone="danger">{t('familyStatusAbsent')}</Chip>;
  return <Chip tone="warning">{t('familyStatusExcused')}</Chip>;
};

export const ChildDetails: React.FC<Props> = ({ user }) => {
  const t = useT();
  const fmt = useFormat();
  const [params, setParams] = useSearchParams();
  const id = params.get('id');
  const tabParam = params.get('tab') as Tab | null;
  const tab: Tab = tabParam && TABS.includes(tabParam) ? tabParam : 'recitation';

  const [child, setChild] = useState<Child | null>(null);
  const [recs, setRecs] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = async () => {
    setLoading(true);
    setFailed(false);
    try {
      let c: Child | null = null;
      if (user.type === 'student') {
        c = user.student_number ? {
          id: user.id, student_number: user.student_number,
          first_name: user.first_name || user.name || '', last_name: user.last_name || '', class_name: user.class_name || '',
        } : null;
      } else {
        const kids = await loadParentChildren(user.id);
        // لا يُفتح إلا ابن هذا الحساب: رابط بمعرّف طالب آخر يعرض الابن الأول
        c = kids.find(k => k.id === id) || kids[0] || null;
      }
      setChild(c);
      if (!c) return;
      const [r, l] = await Promise.all([
        supabase.from('recitations').select('*').eq('student_number', c.student_number).order('created_at', { ascending: false }).limit(60),
        c.class_name
          ? supabase.from('attendance_lessons').select('*').eq('class_name', c.class_name).order('lesson_date', { ascending: false }).limit(40)
          : Promise.resolve({ data: [], error: null } as any),
      ]);
      if (r.error) throw r.error;
      if (l.error) throw l.error;
      setRecs(r.data || []);
      setAttendance(attendanceRows(c, l.data || [], r.data || []));
    } catch (e) {
      console.error('child details load failed', e);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user.id, id]);

  const setTab = (v: Tab) => {
    const next = new URLSearchParams(params);
    next.set('tab', v);
    setParams(next, { replace: true });
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12" role="status" aria-label={t('loading')}>
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }
  if (failed) return <ErrorState title={t('familyLoadError')} description={t('familyLoadErrorHint')} onRetry={load} retryLabel={t('familyRetry')} />;
  if (!child) return <EmptyState icon={Users} title={t('noChildren')} description={t('familyNoChildrenHint')} />;

  return (
    <div className="space-y-4" data-testid="child-details">
      <PaperCard className="bg-primary/10">
        <h2 className="font-display text-display text-foreground break-words" data-testid="details-name">
          {child.first_name} {child.last_name}
        </h2>
        {child.class_name && <p className="text-body text-muted-foreground">{child.class_name}</p>}
      </PaperCard>

      <Segmented<Tab>
        label={t('familyChooseTab')}
        value={tab}
        onChange={setTab}
        options={[
          { value: 'recitation', label: t('familyAllRecitation'), icon: BookOpen },
          { value: 'attendance', label: t('familyAttendance'), icon: CalendarCheck },
          { value: 'points', label: t('familyAllPoints'), icon: Star },
        ]}
      />

      {tab === 'recitation' && (
        recs.length === 0 ? (
          <EmptyState icon={BookOpen} title={t('familyNothingYet')} />
        ) : (
          <PaperCard className="p-0">
            <ul className="divide-y divide-border" data-testid="details-recitations">
              {recs.map(r => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-body-lg text-foreground break-words">
                      <span className="font-bold">{isRashidi(r) ? t('familyRashidi') : getCategoryLabel(r.recitations_category)}:</span>{' '}
                      {describeRecitation(r)}
                    </p>
                    <p className="text-meta text-muted-foreground">{fmt.date(r.created_at, 'long')}</p>
                  </div>
                  <GradeChip grade={r.recitation_mark} />
                </li>
              ))}
            </ul>
          </PaperCard>
        )
      )}

      {tab === 'attendance' && (
        attendance.length === 0 ? (
          <EmptyState icon={CalendarCheck} title={t('familyNothingYet')} />
        ) : (
          <PaperCard className="p-0">
            <ul className="divide-y divide-border" data-testid="details-attendance">
              {attendance.map(a => (
                <li key={a.id} className="flex items-center justify-between gap-2 px-4 py-3">
                  <span className="text-body-lg text-foreground">{fmt.date(a.date, 'long')}</span>
                  <StatusChip status={a.status} />
                </li>
              ))}
            </ul>
          </PaperCard>
        )
      )}

      {tab === 'points' && <StudentPointsList key={child.id} studentId={child.student_number} />}
    </div>
  );
};

export default ChildDetails;
