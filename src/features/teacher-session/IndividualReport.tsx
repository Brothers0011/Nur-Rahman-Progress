/* eslint-disable @typescript-eslint/no-explicit-any -- التسميعات المحفوظة صفوف قاعدة بلا مخطط ثابت */
/**
 * تقرير التسميع الفردي: يظهر وحده تحت الطالب بعد حفظ تسميعه، ثم يرسله المعلم لأهله بضغطة
 * (إشعار في صفحة ولي الأمر وحساب الطالب)، أو على واتساب. طلب المعلم 2026-12-09.
 * النص المرسل من individualReport.ts، وهنا عرضه بلغة واجهة المعلم.
 */
import * as React from 'react';
import { BellRing, Check, MessageCircle } from 'lucide-react';
import { Chip, GradeChip, PaperCard } from '@/components/app';
import { Button } from '@/components/ui/button';
import { describeRecitation } from '@/domain/recitation';
import { useFormat, useT } from '@/hooks/useLanguage';
import { CATEGORY_LABEL_KEY } from './EntryFields';
import type { Category } from './model';

interface Props {
  name: string;
  saved: any[];
  homework: string;
  /** مجموع نقاط الدرس، أو null إن كان التسميع الفردي بلا نقاط */
  points: number | null;
  hasParent: boolean;
  /** "new" لم يُرسل، "sent" أُرسل كما هو، "changed" أُرسل ثم تغيّر */
  state: 'new' | 'sent' | 'changed';
  sending: boolean;
  whatsappHref: string;
  onSend: () => void;
}

export const IndividualReport = React.forwardRef<HTMLDivElement, Props>(
  ({ name, saved, homework, points, hasParent, state, sending, whatsappHref, onSend }, ref) => {
    const t = useT();
    const fmt = useFormat();
    const line = 'flex flex-wrap items-baseline gap-x-2 gap-y-1 text-body';
    const label = 'w-20 shrink-0 text-meta font-semibold text-muted-foreground';
    return (
      <PaperCard ref={ref} className="space-y-3 md:col-span-2" data-testid="individual-report">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-h3 font-bold text-foreground">{t('irTitle')}</h2>
            <p className="text-meta text-muted-foreground">{t('irHint', { name })}</p>
          </div>
          {state === 'sent' && (
            <span data-testid="report-sent">
              <Chip tone="success" icon={Check}>
                {t('irSent')}
              </Chip>
            </span>
          )}
          {state === 'changed' && <Chip tone="warning">{t('irChanged')}</Chip>}
        </div>

        <div className="space-y-2 rounded-control border border-border bg-background/60 p-3">
          <div className={line}>
            <span className={label}>{t('irRecited')}</span>
            <ul className="min-w-0 flex-1 space-y-1">
              {saved.map((r: any) => (
                <li key={r.id} className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold">{t(CATEGORY_LABEL_KEY[r.recitations_category as Category] ?? 'hqMemorization')}:</span>
                  <span className="break-words">{describeRecitation(r)}</span>
                  {r.recitations_category === 'test' ? <Chip tone="info">{r.recitation_mark}</Chip> : <GradeChip grade={r.recitation_mark} />}
                </li>
              ))}
            </ul>
          </div>
          <div className={line}>
            <span className={label}>{t('irPoints')}</span>
            <span className={points === null ? 'text-muted-foreground' : 'font-semibold'} data-testid="report-points">
              {points === null ? t('irNoPoints') : fmt.points(points)}
            </span>
          </div>
          {homework.trim() && (
            <div className={line}>
              <span className={label}>{t('irHomework')}</span>
              <span className="min-w-0 flex-1 whitespace-pre-line break-words">{homework.trim()}</span>
            </div>
          )}
        </div>

        {!hasParent && <p className="text-meta text-warning">{t('irNoParent')}</p>}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={state === 'sent' ? 'secondary' : 'primary'}
            className="h-11 flex-1 sm:flex-none"
            disabled={!hasParent || sending}
            onClick={onSend}
            data-testid="send-report"
          >
            <BellRing aria-hidden />
            {state === 'new' ? t('irSend') : t('irResend')}
          </Button>
          <Button asChild variant="whatsapp" className="h-11 flex-1 sm:flex-none">
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" data-testid="report-whatsapp">
              <MessageCircle aria-hidden />
              {t('irWhatsapp')}
            </a>
          </Button>
        </div>
      </PaperCard>
    );
  },
);
IndividualReport.displayName = 'IndividualReport';

export default IndividualReport;
