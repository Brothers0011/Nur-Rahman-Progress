/**
 * شاشة الحلقة من الرابط: ?section=halaqa&lesson=<رقم الدرس>[&student=<رقم الطالب>][&view=lesson].
 * view=lesson: شاشة واجب الدرس المستقلة.
 * الرجوع إلى "اليوم"، وبطاقات PDF للدرس في نافذتها.
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ErrorState } from '@/components/app';
import { StudentCardSummaryModal } from '@/components/StudentCardSummaryModal';
import { useT } from '@/hooks/useLanguage';
import { HalaqaPage } from '@/features/teacher-session/HalaqaPage';
import type { LessonRow } from './lessons';
import { useTeacherNav } from './nav';

const HalaqaRoute = () => {
  const t = useT();
  const [params] = useSearchParams();
  const nav = useTeacherNav();
  const [cardsLesson, setCardsLesson] = useState<LessonRow | null>(null);
  const lessonId = Number(params.get('lesson'));
  const student = params.get('student');
  const view = params.get('view') === 'lesson' ? 'lesson' : 'halaqa';
  if (!lessonId) {
    return (
      <div className="container mx-auto max-w-3xl px-4">
        <ErrorState title={t('hqLessonNotFound')} onRetry={nav.today} retryLabel={t('tabToday')} />
      </div>
    );
  }
  return (
    <>
      <HalaqaPage
        key={`${lessonId}:${student ?? ''}:${view}`}
        lessonId={lessonId}
        onlyStudent={student ? Number(student) : null}
        onBack={nav.today}
        onOpenCards={setCardsLesson}
        view={view}
        onSwitchView={next => nav.halaqa(lessonId, null, next === 'lesson' ? 'lesson' : null)}
      />
      <StudentCardSummaryModal isOpen={!!cardsLesson} onClose={() => setCardsLesson(null)} lesson={cardsLesson} />
    </>
  );
};

export default HalaqaRoute;
