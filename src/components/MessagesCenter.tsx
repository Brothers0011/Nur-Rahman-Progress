/**
 * مركز الإرسال: رسالة جاهزة لكل ولي أمر على واتساب (الحساب، التقرير الأسبوعي، رابط الدرس الخاص).
 * المعلم يضغط "إرسال" فيفتح واتساب والرسالة مكتوبة، ثم "إرسال التالي". لا يحتاج أي خدمة خارجية.
 * الإرسال الآلي الكامل (بلا ضغط) يحتاج واتساب الأعمال: docs/MESSAGES_CENTER.md.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Loader2, Search, Send } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/hooks/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Chip, DashedNote, EmptyState, ErrorState, PageHeader, Panel, Segmented, StickyActionBar } from '@/components/app';
import { buildParentMessage, normalizePhone, whatsappLink } from '@/utils/accountSharing';
import {
  buildLessonLinkMessage,
  buildWeeklyReportMessage,
  isLessonLink,
  lessonLinkService,
  lessonLinkStore,
  parentPhoneStore,
  type ReportChild,
} from '@/utils/parentMessages';
import { describeRecitation } from '@/domain/recitation';
import { loadChildSummaries } from '@/features/family-home/load';
import { followUpTextAr } from '@/features/family-home/summary';

/* eslint-disable @typescript-eslint/no-explicit-any -- صفوف Supabase بلا أنواع مولدة لهذه الأعمدة */
type Tab = 'accounts' | 'reports' | 'lesson';

interface StudentRow {
  id: string;
  student_number: number;
  first_name: string;
  last_name: string;
  class_name: string;
  parent_id: string | null;
  status?: string | null;
}

interface ParentRow {
  id: string;
  first_name: string;
  username: string;
  password?: string | null;
  password_changed?: boolean | null;
  phone?: string | null;
}

interface Family {
  key: string;
  parent: ParentRow | null;
  children: StudentRow[];
}

const fullName = (s: { first_name?: string | null; last_name?: string | null }) =>
  `${s.first_name || ''} ${s.last_name || ''}`.trim();

/** خانة صغيرة لإضافة رقم ولي أمر لا رقم له */
const PhoneField: React.FC<{ onSave: (v: string) => void; label: string; saveLabel: string }> = ({ onSave, label, saveLabel }) => {
  const [v, setV] = useState('');
  return (
    <div className="flex gap-2">
      <Input dir="ltr" inputMode="tel" value={v} onChange={e => setV(e.target.value)} placeholder="05xx xxx xx xx" aria-label={label} className="min-w-0 flex-1" />
      <Button variant="secondary" disabled={!normalizePhone(v)} onClick={() => onSave(v)}>{saveLabel}</Button>
    </div>
  );
};

const origin = () => (typeof window !== 'undefined' ? window.location.origin : 'https://nur-rahman.com');

export const MessagesCenter: React.FC = () => {
  const { user } = useAuth() as { user: any };
  const t = useT();
  const { toast } = useToast();

  // يفتح مباشرة على درس طالب: ?section=messages&tab=lesson&student=<id> (لزر "درس خاص" في شاشة الحلقة)
  const [params] = useSearchParams();
  const initialTab = params.get('tab');
  const [tab, setTab] = useState<Tab>(initialTab === 'reports' || initialTab === 'lesson' ? initialTab : 'accounts');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [classes, setClasses] = useState<string[]>([]);
  const [klass, setKlass] = useState<string>('all');
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [parents, setParents] = useState<Record<string, ParentRow>>({});
  const [reports, setReports] = useState<Record<string, ReportChild>>({});
  const [reportsLoading, setReportsLoading] = useState(false);
  /** ما أُرسل في هذه الجلسة، لكل تبويب على حدة */
  const [sent, setSent] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<string | null>(null);

  // تبويب الدرس الخاص
  const [link, setLink] = useState('');
  const [savedLink, setSavedLink] = useState('');
  const [when, setWhen] = useState('');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string | null>(params.get('student'));

  useEffect(() => {
    const l = lessonLinkStore.get(user?.id);
    setLink(l);
    setSavedLink(l);
  }, [user?.id]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError(false);
      try {
        const { data: cls, error: e1 } = await supabase.from('classes').select('class_name, teacher_id');
        if (e1) throw e1;
        const mine = Array.from(new Set([
          ...((user?.classes as string[]) || []),
          ...(cls || []).filter((c: any) => user?.id && c.teacher_id === user.id).map((c: any) => c.class_name),
        ])).filter(Boolean);
        // المدير يرى كل الحلقات، وغيره حلقاته فقط
        const list = user?.can_manage_admin === true
          ? Array.from(new Set((cls || []).map((c: any) => c.class_name))).filter(Boolean)
          : mine;
        const { data: st, error: e2 } = await supabase
          .from('students')
          .select('id, student_number, first_name, last_name, class_name, parent_id, status')
          .in('class_name', list.length ? list : ['__none__']);
        if (e2) throw e2;
        const active = ((st || []) as StudentRow[]).filter(s => !s.status || s.status === 'active');
        const pids = Array.from(new Set(active.map(s => s.parent_id).filter(Boolean))) as string[];
        let pmap: Record<string, ParentRow> = {};
        if (pids.length) {
          // '*' حتى تُقرأ خانة phone إن طُبِّقت (0003_parent_phone)، وإلا فالهاتف المحفوظ على جهاز المعلم
          const { data: ps, error: e3 } = await supabase.from('parents').select('*').in('id', pids);
          if (e3) throw e3;
          const local = parentPhoneStore.all();
          pmap = Object.fromEntries(((ps || []) as unknown as ParentRow[]).map(p => [p.id, { ...p, phone: p.phone || local[p.id] || '' }]));
        }
        if (!alive) return;
        setClasses(list as string[]);
        setStudents(active);
        setParents(pmap);
      } catch (e) {
        console.warn('MessagesCenter load failed', e);
        if (alive) setError(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [user?.id, user?.classes]);

  const visible = useMemo(
    () => students.filter(s => klass === 'all' || s.class_name === klass),
    [students, klass],
  );

  /** عائلة لكل ولي أمر (الإخوة معاً)، ولكل طالب بلا ولي أمر بطاقة وحده */
  const families = useMemo<Family[]>(() => {
    const map = new Map<string, Family>();
    for (const s of visible) {
      const key = s.parent_id ? 'p:' + s.parent_id : 's:' + s.id;
      if (!map.has(key)) map.set(key, { key, parent: s.parent_id ? parents[s.parent_id] || null : null, children: [] });
      map.get(key)!.children.push(s);
    }
    return Array.from(map.values()).sort((a, b) =>
      fullName(a.children[0]).localeCompare(fullName(b.children[0]), 'ar'));
  }, [visible, parents]);

  // التقارير تُحسب عند فتح تبويبها فقط
  useEffect(() => {
    if (tab !== 'reports' || !students.length || Object.keys(reports).length) return;
    let alive = true;
    (async () => {
      setReportsLoading(true);
      try {
        const sums = await loadChildSummaries(students as any);
        const out: Record<string, ReportChild> = {};
        for (const s of sums) {
          out[s.child.id] = {
            name: fullName(s.child),
            attendance: s.lastLesson?.status ?? null,
            lastRecitations: s.lastRecitations.map((r: any) =>
              `${describeRecitation(r)}${r.recitation_mark ? ` (${r.recitation_mark})` : ''}`),
            lessonDate: s.lastLesson?.date ?? null,
            memorizedUpTo: s.memorizedUpTo,
            rashidiPage: s.rashidiPage || null,
            homework: s.homework?.text || null,
            homeworkDate: s.homework?.date ?? null,
            followUp: followUpTextAr(s.followUp) || null,
            points: s.points,
            weekPoints: s.weekPoints,
          };
        }
        if (alive) setReports(out);
      } catch (e) {
        console.warn('MessagesCenter reports failed', e);
      } finally {
        if (alive) setReportsLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [tab, students, reports]);

  const messageFor = (f: Family): string => {
    const p = f.parent;
    if (tab === 'accounts') {
      if (!p) return '';
      return buildParentMessage({
        origin: origin(),
        parentName: p.first_name || '',
        parentUsername: p.username,
        parentPassword: p.password_changed ? null : p.password || null,
        children: f.children.map(c => ({ name: fullName(c) })),
      });
    }
    return buildWeeklyReportMessage({
      origin: origin(),
      parentName: p?.first_name || '',
      parentUsername: p?.username,
      children: f.children.map(c => reports[c.id] || { name: fullName(c), attendance: null, lastRecitations: [] }),
    });
  };

  const sendable = (f: Family) => tab !== 'accounts' || !!f.parent;
  const sentKey = (f: Family) => `${tab}:${f.key}`;
  const queue = families.filter(sendable);
  const doneCount = queue.filter(f => sent[sentKey(f)]).length;

  const savePhone = (parentId: string, raw: string) => {
    if (!normalizePhone(raw)) return;
    parentPhoneStore.set(parentId, raw);
    setParents(prev => ({ ...prev, [parentId]: { ...prev[parentId], phone: raw } }));
  };

  const markSent = (key: string) => setSent(prev => ({ ...prev, [key]: true }));

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: t('msgCopied'), duration: 1500 });
    } catch {
      toast({ title: t('msgCopyFailed'), variant: 'destructive' });
    }
  };

  const sendNext = () => {
    const next = queue.find(f => !sent[sentKey(f)]);
    if (!next) return;
    window.open(whatsappLink(next.parent?.phone || '', messageFor(next)), '_blank', 'noopener');
    markSent(sentKey(next));
    setOpen(next.key);
  };

  // ———— الدرس الخاص ————
  const linkValid = isLessonLink(link);
  const saveLink = () => {
    if (!linkValid) return;
    lessonLinkStore.set(user?.id, link);
    setSavedLink(link.trim());
    toast({ title: t('msgLinkSaved'), duration: 1500 });
  };
  const pickedStudent = students.find(s => s.id === picked) || null;
  const pickedParent = pickedStudent?.parent_id ? parents[pickedStudent.parent_id] || null : null;
  const lessonMessage = pickedStudent && savedLink
    ? buildLessonLinkMessage({ parentName: pickedParent?.first_name || '', studentName: fullName(pickedStudent), link: savedLink, when })
    : '';
  const matches = useMemo(() => {
    const q = query.trim();
    return visible.filter(s => !q || fullName(s).includes(q)).slice(0, 40);
  }, [visible, query]);

  const tabs = [
    { value: 'accounts' as const, label: t('msgTabAccounts') },
    { value: 'reports' as const, label: t('msgTabReports') },
    { value: 'lesson' as const, label: t('msgTabLesson') },
  ];

  return (
    <Panel className="space-y-5" data-testid="messages-center">
      <PageHeader icon={Send} title={t('msgCenterTitle')} description={t('msgCenterDesc')} />

      <Segmented options={tabs} value={tab} onChange={v => { setTab(v); setOpen(null); }} fullWidth label={t('msgCenterTitle')} />

      {classes.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('msgAllClasses')}>
          {['all', ...classes].map(c => (
            <Chip key={c} size="md" selected={klass === c} onClick={() => setKlass(c)}>
              {c === 'all' ? t('msgAllClasses') : c}
            </Chip>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden /></div>
      ) : error ? (
        <ErrorState title={t('msgLoadError')} />
      ) : classes.length === 0 ? (
        <EmptyState title={t('msgNoClasses')} />
      ) : tab === 'lesson' ? (
        <div className="space-y-4" data-testid="lesson-tab">
          <div className="space-y-2">
            <label htmlFor="lesson-link" className="block text-body font-semibold text-foreground">{t('msgLessonLinkLabel')}</label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="lesson-link"
                dir="ltr"
                inputMode="url"
                value={link}
                onChange={e => setLink(e.target.value)}
                placeholder="https://us05web.zoom.us/j/..."
                className="min-w-0 flex-1 basis-60"
              />
              <Button onClick={saveLink} disabled={!linkValid || link.trim() === savedLink}>{t('msgSaveLink')}</Button>
            </div>
            {link && !linkValid ? (
              <p className="text-body text-danger">{t('msgLessonLinkInvalid')}</p>
            ) : savedLink ? (
              <p className="text-body text-muted-foreground"><Check className="inline h-4 w-4 text-success" aria-hidden /> {lessonLinkService(savedLink)}</p>
            ) : (
              <p className="text-body text-muted-foreground">{t('msgLessonLinkHint')}</p>
            )}
          </div>

          <Input value={when} onChange={e => setWhen(e.target.value)} placeholder={t('msgLessonWhen')} aria-label={t('msgLessonWhen')} />

          <div className="space-y-2">
            <p className="text-body font-semibold text-foreground">{t('msgPickStudent')}</p>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('msgSearchStudent')} className="ps-9" aria-label={t('msgSearchStudent')} />
            </div>
            {matches.length === 0 ? (
              <EmptyState title={t('msgNoFamilies')} />
            ) : (
              <div className="flex max-h-60 flex-wrap gap-2 overflow-y-auto">
                {matches.map(s => (
                  <Chip key={s.id} size="md" selected={picked === s.id} onClick={() => setPicked(s.id)}>{fullName(s)}</Chip>
                ))}
              </div>
            )}
          </div>

          {pickedStudent && (
            !savedLink ? (
              <DashedNote>{t('msgNeedLink')}</DashedNote>
            ) : (
              <div className="space-y-3 rounded-card border border-border bg-surface-2 p-4" data-testid="lesson-preview">
                <pre className="whitespace-pre-wrap break-words font-sans text-body text-foreground">{lessonMessage}</pre>
                {!normalizePhone(pickedParent?.phone) && <Chip tone="warning">{t('msgNoPhone')}</Chip>}
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="whatsapp">
                    <a href={whatsappLink(pickedParent?.phone || '', lessonMessage)} target="_blank" rel="noopener noreferrer">
                      <Send className="h-4 w-4" aria-hidden /> {t('msgSendWhatsapp')}
                    </a>
                  </Button>
                  <Button variant="secondary" onClick={() => copy(lessonMessage)}><Copy className="h-4 w-4" aria-hidden /> {t('msgCopy')}</Button>
                </div>
              </div>
            )
          )}
        </div>
      ) : families.length === 0 ? (
        <EmptyState title={t('msgNoFamilies')} />
      ) : (
        <>
          {tab === 'reports' && reportsLoading && (
            <p className="flex items-center gap-2 text-body text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {t('msgLoadingReports')}</p>
          )}
          <ul className="space-y-3" data-testid="family-list">
            {[...families].sort((a, b) => Number(sendable(b)) - Number(sendable(a))).map(f => {
              const ok = sendable(f);
              const msg = ok ? messageFor(f) : '';
              const isSent = !!sent[sentKey(f)];
              const phone = normalizePhone(f.parent?.phone);
              const title = f.parent ? f.parent.first_name || f.parent.username : fullName(f.children[0]);
              return (
                <li key={f.key} className="space-y-3 rounded-card border border-border bg-surface-2 p-4" data-testid="family-row">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-body-lg font-bold text-foreground">{title}</p>
                      {f.parent && <p className="break-words text-body text-muted-foreground">{f.children.map(fullName).join('، ')}</p>}
                    </div>
                    {isSent && <Chip tone="success" icon={Check}>{t('msgSent')}</Chip>}
                  </div>
                  {!ok ? (
                    <DashedNote>{t('msgNoParent')}. {t('msgNoParentHint')}</DashedNote>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2">
                        {!phone && <Chip tone="warning">{t('msgNoPhone')}</Chip>}
                        {tab === 'accounts' && f.parent?.password_changed && <Chip tone="info">{t('msgPasswordChanged')}</Chip>}
                      </div>
                      {!phone && f.parent && (
                        <PhoneField onSave={v => savePhone(f.parent!.id, v)} label={t('msgAddPhone')} saveLabel={t('msgSaveLink')} />
                      )}
                      {open === f.key && (
                        <pre className="whitespace-pre-wrap break-words rounded-control bg-card p-3 font-sans text-body text-foreground" data-testid="message-preview">{msg}</pre>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <Button asChild variant="whatsapp">
                          <a href={whatsappLink(f.parent?.phone || '', msg)} target="_blank" rel="noopener noreferrer" onClick={() => markSent(sentKey(f))}>
                            <Send className="h-4 w-4" aria-hidden /> {t('msgSendWhatsapp')}
                          </a>
                        </Button>
                        <Button variant="secondary" onClick={() => copy(msg)}><Copy className="h-4 w-4" aria-hidden /> {t('msgCopy')}</Button>
                        <Button variant="ghost" onClick={() => setOpen(open === f.key ? null : f.key)}>
                          {open === f.key ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                          {open === f.key ? t('msgHide') : t('msgShow')}
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-body text-muted-foreground">{t('msgAutoNote')}</p>
          <StickyActionBar>
            <span className="flex-1 text-body font-semibold text-foreground" data-testid="send-progress">
              {queue.length && doneCount === queue.length
                ? t('msgAllDone')
                : t('msgProgress', { done: doneCount, total: queue.length })}
            </span>
            <Button variant="whatsapp" onClick={sendNext} disabled={doneCount === queue.length}>
              <Send className="h-4 w-4" aria-hidden /> {t('msgSendNext')}
            </Button>
          </StickyActionBar>
        </>
      )}
    </Panel>
  );
};

export default MessagesCenter;
