/**
 * "بطاقة اليوم" داخل صفحة ولي الأمر (القرار ق11): البطاقة نفسها التي يطبعها المعلم،
 * بمستوى الحلقة (ق12)، مع زر مشاركة (واتساب وغيره عبر قائمة المشاركة في الهاتف) وزر تنزيل.
 */
import React, { useEffect, useState } from 'react';
import { Download, IdCard, Loader2, Share2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { AppDialog, ErrorState } from '@/components/app';
import { Button } from '@/components/ui/button';
import { useT } from '@/hooks/useLanguage';
import { CARD_HEIGHT, CARD_WIDTH, ensureCardFont, fitStudentCardHtml, type CardLevel, type StudentCardData } from '@/utils/studentCardHtml';
import type { Child } from '@/features/family-home/summary';
import { buildCardData, renderCardCanvas } from './todayCard';
import { loadCardLevel } from './cardLevel';
import { semesterTotal } from '@/domain/points';
import { loadClassSettings } from '@/features/teacher-session/classSettings';
import { activeCriteria, reasonOf } from '@/features/teacher-session/criteria';

/* eslint-disable @typescript-eslint/no-explicit-any -- جداول بلا أنواع مولدة */

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  child: Child;
  lessonId: number | string;
  /** واجب هذا الأسبوع كما في صفحة ولي الأمر */
  homework: string;
}

export const TodayCardDialog: React.FC<Props> = ({ open, onOpenChange, child, lessonId, homework }) => {
  const t = useT();
  const [data, setData] = useState<StudentCardData | null>(null);
  const [level, setLevel] = useState<CardLevel>('level1');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewWidth, setPreviewWidth] = useState(300);

  useEffect(() => {
    if (!open) return;
    setPreviewWidth(Math.min(340, window.innerWidth - 64));
    let alive = true;
    (async () => {
      setFailed(false);
      setData(null);
      try {
        const [lessonRes, recRes, ptsRes, lvl, semRes, cls] = await Promise.all([
          supabase.from('attendance_lessons').select('*').eq('id', lessonId as any).limit(1),
          supabase.from('recitations').select('*').eq('lesson_id', lessonId as any).eq('student_number', child.student_number),
          (supabase.from('student_points' as any) as any).select('points, reason, created_at, semester_id').eq('student_number', child.student_number),
          loadCardLevel(child.class_name),
          (supabase.from('semesters' as any) as any).select('id, is_current'),
          // معايير الحلقة كما ضبطها المعلم، إن كانت محفوظة في القاعدة (classSettings.ts)
          loadClassSettings(child.class_name, false),
          ensureCardFont(),
        ]);
        if (lessonRes.error || recRes.error || ptsRes.error) throw lessonRes.error || recRes.error || ptsRes.error;
        const rows = (ptsRes.data || []).map((p: any) => ({ points: Number(p.points) || 0, reason: p.reason, created_at: p.created_at }));
        // المجموع نفسه الذي في صفحة ولي الأمر: الفصل الحالي (src/domain/points.ts)
        const total = semesterTotal(ptsRes.data || [], semRes.error ? null : semRes.data);
        const name = `${child.first_name} ${child.last_name}`.trim();
        if (!alive) return;
        setLevel(lvl.level);
        setData(
          buildCardData(
            (lessonRes.data || [])[0] || { class_name: child.class_name },
            name,
            recRes.data || [],
            homework,
            rows,
            total,
            cls.source === 'db' ? activeCriteria(cls.settings.criteria).map(reasonOf) : undefined,
          ),
        );
      } catch (e) {
        console.error('today card failed', e);
        if (alive) setFailed(true);
      }
    })();
    return () => { alive = false; };
  }, [open, lessonId, child, homework]);

  // اسم ملف بحروف لاتينية: بعض المتصفحات تتجاهل الاسم العربي فتسمّيه "download" بلا امتداد
  const fileName = `nur-rahman-card-${child.student_number}-lesson-${lessonId}.png`;

  const toBlob = async (): Promise<Blob> => {
    const canvas = await renderCardCanvas(data!, level);
    return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'));
  };

  const download = async () => {
    setBusy(true);
    try {
      const url = URL.createObjectURL(await toBlob());
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      // في الصفحة نفسها حتى يُحترم اسم الملف في كل المتصفحات
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } finally { setBusy(false); }
  };

  const share = async () => {
    setBusy(true);
    try {
      const file = new File([await toBlob()], fileName, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: t('familyTodayCard') });
      } else {
        setBusy(false);
        await download();
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') console.warn('share failed', e);
    } finally { setBusy(false); }
  };

  const scale = previewWidth / CARD_WIDTH;
  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={IdCard}
      title={t('familyTodayCard')}
      footer={data && (
        <div className="grid w-full grid-cols-2 gap-2">
          <Button onClick={share} disabled={busy} className="min-h-11" data-testid="share-card">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4 me-1" />}{t('familyShareCard')}
          </Button>
          <Button variant="outline" onClick={download} disabled={busy} className="min-h-11" data-testid="download-card">
            <Download className="h-4 w-4 me-1" />{t('familyDownloadCard')}
          </Button>
        </div>
      )}
    >
      {failed ? (
        <ErrorState title={t('familyLoadError')} description={t('familyLoadErrorHint')} />
      ) : !data ? (
        <div className="flex justify-center py-10" role="status" aria-label={t('loading')}><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div className="flex justify-center">
          <div className="overflow-hidden rounded-control border border-border shadow-paper" style={{ width: CARD_WIDTH * scale, height: CARD_HEIGHT * scale }} dir="ltr" data-testid="today-card">
            <div style={{ width: CARD_WIDTH, height: CARD_HEIGHT, transform: `scale(${scale})`, transformOrigin: 'top left' }}
              dangerouslySetInnerHTML={{ __html: fitStudentCardHtml(data, level) }} />
          </div>
        </div>
      )}
    </AppDialog>
  );
};

export default TodayCardDialog;
