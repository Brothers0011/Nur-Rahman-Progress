/**
 * رأس شاشة الحلقة: صغير وثابت تحت الشريط العلوي.
 * فيه الرجوع، واسم الحلقة وتاريخها، وتقدم اليوم، وما يُستعمل كل درس ("الباقون حاضرون"، "إخفاء من سمّع"، "إنهاء الحلقة").
 * والأدوات النادرة (إظهار الخانات، ونقاط لكل الحاضرين، ونقاط الحلقة للحصالات، وبطاقات PDF، والتحديث، والإعدادات) في قائمة "المزيد" (خ4).
 */
import { ArrowLeft, BellRing, BookOpenCheck, Send, EyeOff, FileText, MoreVertical, PiggyBank, RefreshCw, Settings2, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useFormat, useT } from '@/hooks/useLanguage';
import { CATEGORY_LABEL_KEY } from './EntryFields';
import { criterionLabel, levelLabel } from './criteriaLabels';
import { topLevelOf, type CriterionDef } from './criteria';
import { ENTRY_CATEGORIES, type Category } from './model';

interface Props {
  className: string;
  lessonDate: string | null | undefined;
  isIndividual: boolean;
  individualName?: string;
  progress: { total: number; present: number; done: number };
  hideDone: boolean;
  syncing: boolean;
  visibleCategories: Category[];
  /** المعايير التي لا تُعطى تلقائياً: لها "لكل الحاضرين" في القائمة */
  manualCriteria: CriterionDef[];
  busy: string | null;
  notified: boolean;
  onBack: () => void;
  onAllPresent: () => void;
  onToggleHideDone: () => void;
  onToggleCategory: (cat: Category) => void;
  onGiveAll: (c: CriterionDef) => void;
  onSync: () => void;
  onOpenCards?: () => void;
  onSettings: () => void;
  /** حذف درس اليوم (لا يظهر للأستاذ المساعد) */
  onDelete?: () => void;
  onEnd: () => void;
  /** شاشة واجب الدرس المستقلة (لدرس التفسير أو غيره) */
  onOpenLesson?: () => void;
  /** التسميع الفردي: رابط الدرس الخاص لولي الأمر (مركز الإرسال) */
  onSendLessonLink?: () => void;
  /** نقاط كل الطلاب في هذا الدرس (للحصالات) */
  onShowPoints?: () => void;
}

export const HalaqaHeader = (p: Props) => {
  const t = useT();
  const fmt = useFormat();
  const menuItem = 'min-h-11 gap-2 text-body';
  return (
    <header
      className="sticky top-[5.75rem] z-20 -mx-3 mb-3 border-b border-border bg-background/95 px-3 pb-2.5 pt-2 backdrop-blur-xl md:top-[7.25rem] md:-mx-6 md:px-6"
      data-testid="halaqa-header"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={p.onBack}
          aria-label={t('back')}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-border bg-surface-2 text-foreground hover:bg-muted"
        >
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-h3 font-bold text-foreground md:text-h2">
            {t('halaqaTitle')}: {p.className}
          </h1>
          <p className="truncate text-meta text-muted-foreground">
            {p.lessonDate ? fmt.date(p.lessonDate, 'long') : ''}
            {!p.isIndividual && p.progress.total > 0 && (
              <>
                {' · '}
                <span data-testid="halaqa-progress">{t('hqProgress', { done: p.progress.done, total: p.progress.total })}</span>
                {' · '}
                {t('hqPresentCount', { n: p.progress.present })}
              </>
            )}
          </p>
        </div>
        {/* إنهاء الحلقة في سطر العنوان نفسه وبارتفاع زر "المزيد" */}
        {!p.isIndividual && (
          <Button
            variant={p.notified ? 'secondary' : 'primary'}
            className="h-11 shrink-0 gap-1.5 px-3 sm:px-4"
            onClick={p.onEnd}
            data-testid="end-halaqa"
          >
            <BellRing aria-hidden />
            <span className="max-w-[5.5rem] truncate sm:max-w-none">{p.notified ? t('hqEndedResend') : t('hqEnd')}</span>
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="icon-lg" aria-label={t('hqMore')}>
              <MoreVertical aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            {!p.isIndividual && (
              <>
                <DropdownMenuLabel className="text-meta text-muted-foreground">{t('hqVisibleFields')}</DropdownMenuLabel>
                {ENTRY_CATEGORIES.map(cat => (
                  <DropdownMenuCheckboxItem
                    key={cat}
                    className="min-h-11 text-body"
                    checked={p.visibleCategories.includes(cat)}
                    onSelect={ev => ev.preventDefault()}
                    onCheckedChange={() => p.onToggleCategory(cat)}
                  >
                    {t(CATEGORY_LABEL_KEY[cat])}
                  </DropdownMenuCheckboxItem>
                ))}
                {p.manualCriteria.length > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-meta text-muted-foreground">{t('critGiveAll')}</DropdownMenuLabel>
                    {p.manualCriteria.map(c => (
                      <DropdownMenuItem key={c.id} className={menuItem} disabled={!!p.busy} onSelect={() => p.onGiveAll(c)}>
                        <Users className="h-4 w-4" aria-hidden />
                        {`${criterionLabel(t, c)}: ${levelLabel(t, topLevelOf(c))} ${fmt.points(topLevelOf(c).points)}`}
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
                <DropdownMenuSeparator />
              </>
            )}
            {p.onShowPoints && (
              <DropdownMenuItem className={menuItem} onSelect={p.onShowPoints} data-testid="open-session-points">
                <PiggyBank className="h-4 w-4" aria-hidden />
                {t('spMenu')}
              </DropdownMenuItem>
            )}
            {p.onOpenLesson && (
              <DropdownMenuItem className={menuItem} onSelect={p.onOpenLesson} data-testid="open-lesson-homework">
                <BookOpenCheck className="h-4 w-4" aria-hidden />
                {t('hqOpenLesson')}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className={menuItem} onSelect={p.onSync} disabled={p.syncing}>
              <RefreshCw className={p.syncing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden />
              {t('hqRefresh')}
            </DropdownMenuItem>
            {p.onOpenCards && (
              <DropdownMenuItem className={menuItem} onSelect={p.onOpenCards}>
                <FileText className="h-4 w-4" aria-hidden />
                {t('hqPdfCards')}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className={menuItem} onSelect={p.onSettings}>
              <Settings2 className="h-4 w-4" aria-hidden />
              {t('halaqaSettings')}
            </DropdownMenuItem>
            {p.onDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className={`${menuItem} text-danger focus:bg-danger/10 focus:text-danger`}
                  onSelect={p.onDelete}
                  data-testid="delete-lesson"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  {t('hqDeleteLesson')}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {p.isIndividual ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {p.individualName && (
            <p className="inline-block rounded-full bg-primary-soft px-3 py-1 text-label text-primary" data-testid="individual-badge">
              {t('individualBadge', { name: p.individualName })}
            </p>
          )}
          {p.onSendLessonLink && (
            <Button variant="outline" className="h-11 border-whatsapp/40 text-whatsapp" onClick={p.onSendLessonLink} data-testid="send-lesson-link">
              <Send aria-hidden />
              {t('msgSendLessonLink')}
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-2">
          <Button variant="secondary" className="h-11 min-w-0 flex-1 px-3 sm:flex-none" onClick={p.onAllPresent}>
            <Users aria-hidden />
            <span className="truncate">{t('hqRestPresent')}</span>
          </Button>
          <Button
            variant="secondary"
            className={p.hideDone ? 'h-11 shrink-0 border-primary bg-primary-soft px-3 text-primary' : 'h-11 shrink-0 px-3'}
            aria-pressed={p.hideDone}
            aria-label={t('hqHideDone')}
            onClick={p.onToggleHideDone}
          >
            <EyeOff aria-hidden />
            <span className="hidden sm:inline">{t('hqHideDone')}</span>
          </Button>
        </div>
      )}
    </header>
  );
};

export default HalaqaHeader;
