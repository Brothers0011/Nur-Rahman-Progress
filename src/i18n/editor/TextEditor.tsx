import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Check, EyeOff, Loader2, Pencil, RotateCcw, X } from 'lucide-react';
import { useLanguage, useT } from '@/hooks/useLanguage';
import { dictionaries, translate } from '@/i18n';
import {
  getEdits,
  loadEdits,
  normalizeText,
  reachesTeam,
  removeEdit,
  saveEdit,
  setEditorLanguage,
  subscribeEdits,
  watchPage,
} from './store';

/**
 * وضع "تعديل النصوص": زر في النسخة التجريبية، يضغط بعده المعلم أي نص في أي شاشة فيكتبه بأسلوبه.
 * يظهر التعديل فوراً، ويُحفظ عند الفريق. التوثيق في docs/TEXT_EDITOR.md.
 */

const UI = { 'data-text-editor-ui': '' };
const HL_ATTR = 'data-text-edit-target';

// إطار يبيّن ما يمكن الضغط عليه، وما اختير. بالرموز اللونية لا بألوان ثابتة.
const STYLE = `
body.nr-text-edit { padding-top: 76px; padding-bottom: 70vh; }
body.nr-text-edit *:not([data-text-editor-ui] *):hover { outline: 1px dashed hsl(var(--primary) / 0.6); outline-offset: 2px; cursor: text; }
[${HL_ATTR}] { outline: 2px solid hsl(var(--primary)) !important; outline-offset: 3px; border-radius: 4px; background: hsl(var(--primary) / 0.12); }
`;

interface Target {
  el: Element;
  text: string;
  key: string | null;
  placeholder: boolean;
}

/** النص الذي ضُغط عليه: نص العنصر نفسه، أو نصه الوحيد، أو تلميح الحقل. */
const textOf = (el: Element): { text: string; placeholder: boolean } | null => {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const ph = normalizeText(el.placeholder || '');
    return ph ? { text: ph, placeholder: true } : null;
  }
  const own = normalizeText(
    [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.nodeValue).join(' '),
  );
  if (own) return { text: own, placeholder: false };
  const texts: string[] = [];
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const v = normalizeText(n.nodeValue ?? '');
    if (v) texts.push(v);
    if (texts.length > 1) return null;
  }
  return texts[0] ? { text: texts[0], placeholder: false } : null;
};

const TextEditorInner: React.FC = () => {
  const { language } = useLanguage();
  const t = useT();
  const edits = useSyncExternalStore(subscribeEdits, getEdits, getEdits);
  const [active, setActive] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const [draft, setDraft] = useState('');
  const [targetSeq, setTargetSeq] = useState(0);
  const [note, setNote] = useState('');
  const [listOpen, setListOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saving' | 'team' | 'local' | 'error' | 'empty'>('idle');
  const [team, setTeam] = useState<boolean | null>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadEdits();
    watchPage();
    reachesTeam().then(setTeam);
  }, []);
  useEffect(() => setEditorLanguage(language), [language]);

  /** مفتاح الترجمة الذي يعطي هذا النص في اللغة الحالية (إن وُجد واحد). */
  const keyFor = useCallback(
    (text: string) => {
      const matches = Object.keys(dictionaries.Ar).filter((k) => normalizeText(translate(language, k)) === text);
      // إن أعطى أكثرُ من مفتاح النصَّ نفسه (مثل "أهدافنا" في الرئيسية وفي "من نحن") فلا نعرف أيها في الشاشة،
      // فيُحفظ تعديلاً على النص نفسه (بلا مفتاح)، فيتغير حيث ظهر هذا النص.
      return matches.length === 1 ? matches[0] : null;
    },
    [language],
  );

  const clearHighlight = () => document.querySelectorAll(`[${HL_ATTR}]`).forEach((el) => el.removeAttribute(HL_ATTR));

  useEffect(() => {
    if (!active) return;
    document.body.classList.add('nr-text-edit');
    const isUi = (e: Event) => (e.target as Element | null)?.closest?.('[data-text-editor-ui]');
    const block = (e: Event) => {
      if (isUi(e)) return;
      e.stopPropagation();
    };
    const onClick = (e: MouseEvent) => {
      if (isUi(e)) return;
      e.preventDefault();
      e.stopPropagation();
      const el = e.target as Element | null;
      if (!el) return;
      const found = textOf(el);
      if (!found) {
        setTarget(null);
        setStatus('empty');
        return;
      }
      clearHighlight();
      el.setAttribute(HL_ATTR, '');
      setTarget({ el, text: found.text, key: keyFor(found.text), placeholder: found.placeholder });
      setDraft(found.text);
      setTargetSeq((n) => n + 1);
      setNote('');
      setStatus('idle');
      setListOpen(false);
      // النص المختار يبقى ظاهراً فوق لوحة التعديل
      const top = el.getBoundingClientRect().top;
      window.scrollBy({ top: top - window.innerHeight * 0.22, behavior: 'smooth' });
      setTimeout(() => draftRef.current?.focus({ preventScroll: true }), 50);
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('pointerdown', block, true);
    document.addEventListener('mousedown', block, true);
    document.addEventListener('submit', block, true);
    return () => {
      document.body.classList.remove('nr-text-edit');
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('pointerdown', block, true);
      document.removeEventListener('mousedown', block, true);
      document.removeEventListener('submit', block, true);
      clearHighlight();
    };
  }, [active, keyFor]);

  const close = () => {
    clearHighlight();
    setTarget(null);
  };

  const save = async (hide = false) => {
    if (!target) return;
    // "." وحدها تعني: لا يُكتب شيء هنا (كما استعملها المعلم)
    const typed = normalizeText(draftRef.current?.value ?? draft);
    const text = hide || typed === '.' ? '' : typed;
    if ((!text && !hide && typed !== '.') || text === target.text) {
      close();
      return;
    }
    setStatus('saving');
    try {
      const page = `${window.location.hash || window.location.pathname}${window.location.search} | ${document.title}`;
      const ok = await saveEdit({ lang: language, key: target.key, original: target.text, text, note: note.trim(), page, by: 'teacher' });
      setStatus(ok ? 'team' : 'local');
      close();
    } catch {
      setStatus('error');
    }
  };

  // تعديلات المعلم أولاً، ثم اقتراحات الفريق
  const mine = edits
    .filter((e) => e.lang === language)
    .sort((a, b) => Number(a.by === 'team') - Number(b.by === 'team'));

  return (
    <>
      {active && <style>{STYLE}</style>}
      {!active && (
        <button
          {...UI}
          type="button"
          onClick={() => setActive(true)}
          className="fixed bottom-16 start-3 z-[90] flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary/40 bg-card px-4  text-sm font-semibold text-foreground shadow-lg print:hidden"
        >
          <Pencil className="h-4 w-4 text-primary" />
          {t('textEditButton')}
        </button>
      )}

      {active && (
        <div {...UI} className="fixed inset-x-0 top-0 z-[120] border-b border-primary/40 bg-card/95 px-3 py-2 shadow-lg backdrop-blur print:hidden">
          <div className="mx-auto flex max-w-3xl items-center gap-2">
            <Pencil className="h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-foreground">{t('textEditTitle')}</p>
              <p className="text-xs leading-snug text-muted-foreground">{t('textEditHint')}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setListOpen((v) => !v);
                close();
              }}
              className="min-h-[44px] shrink-0 rounded-xl border border-border px-3 text-xs font-semibold text-foreground"
            >
              {t('textEditMyEdits', { n: mine.length })}
            </button>
            <button
              type="button"
              onClick={() => {
                setActive(false);
                setListOpen(false);
                close();
                setStatus('idle');
              }}
              className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-primary px-3 text-sm font-bold text-primary-foreground"
            >
              <Check className="h-4 w-4" />
              {t('textEditDone')}
            </button>
          </div>
          {(status === 'team' || status === 'local' || status === 'error' || status === 'empty') && (
            <p
              role="status"
              className={`mx-auto mt-1 max-w-3xl text-xs font-semibold ${status === 'team' ? 'text-primary' : status === 'empty' ? 'text-muted-foreground' : 'text-destructive'}`}
            >
              {status === 'team' && t('textEditSavedTeam')}
              {status === 'local' && t('textEditSavedLocal')}
              {status === 'error' && t('textEditError')}
              {status === 'empty' && t('textEditNoText')}
            </p>
          )}
          {team === false && status !== 'local' && (
            <p className="mx-auto mt-1 max-w-3xl text-xs text-destructive">{t('textEditSavedLocal')}</p>
          )}
        </div>
      )}

      {active && target && (
        <div {...UI} className="fixed inset-x-0 bottom-0 z-[120] rounded-t-2xl border-t border-border bg-card p-4 shadow-2xl print:hidden">
          <div className="mx-auto max-w-3xl space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-muted-foreground">{t('textEditCurrent')}</p>
                <p className="break-words text-sm text-foreground">{target.text}</p>
              </div>
              <button type="button" aria-label={t('textEditClose')} onClick={close} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">{t('textEditNew')}</span>
              <textarea
                // غير مضبوطة من React: ما يكتبه المعلم لا يمحوه أي تحديث لاحق للصفحة.
                // تبدأ من النص المختار، وتُبنى من جديد فقط حين يختار نصاً آخر (key)
                key={targetSeq}
                ref={draftRef}
                defaultValue={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={Math.min(6, Math.max(2, Math.ceil(draft.length / 34)))}
                className="w-full rounded-xl border border-border bg-background p-3 text-base text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">{t('textEditNote')}</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('textEditNotePlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => save()}
                disabled={status === 'saving'}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-base font-bold text-primary-foreground disabled:opacity-60"
              >
                {status === 'saving' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
                {status === 'saving' ? t('textEditSaving') : t('textEditSave')}
              </button>
              <button type="button" onClick={close} className="min-h-[48px] rounded-xl border border-border px-4 text-sm font-semibold text-foreground">
                {t('textEditCancel')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => save(true)}
              className="flex min-h-[44px] w-full items-center justify-center gap-1 text-sm font-semibold text-muted-foreground underline-offset-4 hover:underline"
            >
              <EyeOff className="h-4 w-4" />
              {t('textEditHide')}
            </button>
          </div>
        </div>
      )}

      {active && listOpen && !target && (
        <div {...UI} className="fixed inset-x-0 bottom-0 z-[120] max-h-[60vh] overflow-y-auto rounded-t-2xl border-t border-border bg-card p-4 shadow-2xl print:hidden">
          <div className="mx-auto max-w-3xl space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-base font-bold text-foreground">{t('textEditMyEdits', { n: mine.length })}</p>
              <button type="button" aria-label={t('textEditClose')} onClick={() => setListOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            {mine.length === 0 && <p className="text-sm text-muted-foreground">{t('textEditEmpty')}</p>}
            {mine.map((e) => (
              <div key={e.id} className="rounded-xl border border-border bg-background p-3">
                {e.by === 'team' && (
                  <span className="mb-1 inline-block rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-bold text-primary">{t('textEditTeamTag')}</span>
                )}
                <p className="break-words text-sm font-semibold text-foreground">{e.text || t('textEditHidden')}</p>
                <p className="mt-1 break-words text-xs text-muted-foreground">{t('textEditWas', { text: e.original })}</p>
                {e.note && <p className="mt-1 break-words text-xs text-primary">{e.note}</p>}
                <button
                  type="button"
                  onClick={() => removeEdit(e.id)}
                  className="mt-2 flex min-h-[40px] items-center gap-1 text-xs font-semibold text-muted-foreground underline-offset-4 hover:underline"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t('textEditUndo')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default TextEditorInner;
