/**
 * تعديلات المعلم على نصوص الموقع (وضع "تعديل النصوص" في النسخة التجريبية).
 *
 * - التعديل على نص له مفتاح ترجمة: يُطبَّق عبر setTextOverrides فيظهر فوراً في كل مكان.
 * - التعديل على نص مكتوب مباشرة في الشاشة (لم يُنقل إلى t() بعد): يُستبدل في الصفحة
 *   حيثما ظهر النص نفسه، ويُسجَّل بنصه الأصلي حتى ينقله الفريق إلى ملفات الترجمة.
 *
 * الحفظ: في قاعدة بيانات صفحة Claude (المجموعة text_edits) فيقرؤها الفريق دون أن يرسل
 * المعلم شيئاً، وإن لم تتوفر (معاينة محلية) ففي ذاكرة المتصفح.
 */
import { dictionaryText, setTextOverrides, type Language } from '@/i18n';

export interface TextEdit {
  /** معرّف ثابت: اللغة ثم المفتاح، أو اللغة ثم بصمة النص الأصلي */
  id: string;
  lang: Language;
  /** مفتاح الترجمة إن وُجد، وإلا null (نص مكتوب مباشرة في الشاشة) */
  key: string | null;
  original: string;
  text: string;
  note: string;
  /** أين كان المعلم: الرابط وعنوان الصفحة */
  page: string;
  at: string;
  /** 'team' لاقتراحات الفريق التي يراجعها المعلم في مكانها، وإلا فهو تعديل المعلم */
  by?: 'teacher' | 'team';
}

const COLLECTION = 'text_edits';
const LOCAL_KEY = 'nr-text-edits';

export const normalizeText = (s: string) => s.replace(/\s+/g, ' ').trim();

const hash = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};

export const editId = (lang: Language, key: string | null, original: string) =>
  key ? `${lang}.${key}` : `${lang}.f.${hash(normalizeText(original))}`;

// ---------- قاعدة بيانات صفحة Claude (إن توفرت) ----------

interface DocSnap {
  id: string;
  data(): Record<string, unknown> | undefined;
}
interface DbLike {
  collection(path: string): {
    get(): Promise<{ docs: DocSnap[] }>;
    doc(id: string): { set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> };
  };
}
type ClaudeWindow = Window & { claude?: { use?: (name: string) => Promise<unknown> } };

let dbPromise: Promise<DbLike | null> | null = null;
const getDb = (): Promise<DbLike | null> => {
  if (!dbPromise) {
    const claude = (window as ClaudeWindow).claude;
    dbPromise = claude?.use
      ? Promise.race([
          claude.use('db').then((db) => (db as DbLike) ?? null).catch(() => null),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 10000)),
        ])
      : Promise.resolve(null);
  }
  return dbPromise;
};

/** هل تصل التعديلات إلى الفريق (قاعدة الصفحة متاحة)؟ */
export const reachesTeam = async () => (await getDb()) !== null;

/**
 * تعديل قديم: كُتب على نص غيّره الفريق بعد ذلك في القاموس (أو حُذف مفتاحه).
 * القاموس الأحدث هو الصواب، فلا يُطبَّق التعديل القديم فوقه. مثال (2026-12-07): اقتراح قديم
 * على homeMethod2Desc ("محاضرات، ولقاءات شبابية...") بقي يغطي نص المحور العلمي الجديد.
 */
export const isStaleEdit = (e: Pick<TextEdit, 'original' | 'text'>, current: string) =>
  !current || (normalizeText(current) !== normalizeText(e.original) && normalizeText(current) !== normalizeText(e.text));

// ---------- الحالة في الذاكرة ----------

let edits = new Map<string, TextEdit>();
const listeners = new Set<() => void>();
let snapshot: TextEdit[] = [];

const emit = () => {
  snapshot = [...edits.values()].sort((a, b) => b.at.localeCompare(a.at));
  const byLang: Partial<Record<Language, Record<string, string>>> = {};
  for (const e of edits.values()) {
    // نص فارغ = إخفاء النص. ولا يُطبَّق تعديل تغيّر نصه الأصلي في القاموس بعد كتابته (isStaleEdit)
    if (e.key && !isStaleEdit(e, dictionaryText(e.lang, e.key))) (byLang[e.lang] ??= {})[e.key] = e.text;
  }
  setTextOverrides(byLang);
  applyFreeEdits();
  listeners.forEach((fn) => fn());
};

export const subscribeEdits = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getEdits = () => snapshot;

const saveLocal = () => {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify([...edits.values()]));
  } catch {
    /* التخزين ممنوع */
  }
};

const isEdit = (v: unknown): v is TextEdit =>
  !!v && typeof (v as TextEdit).id === 'string' && typeof (v as TextEdit).text === 'string' &&
  typeof (v as TextEdit).original === 'string' && typeof (v as TextEdit).lang === 'string';

let loaded = false;
/** يقرأ التعديلات المحفوظة (من الجهاز ثم من قاعدة الصفحة) ويطبقها. */
export async function loadEdits() {
  if (loaded) return;
  loaded = true;
  try {
    const local = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    if (Array.isArray(local)) for (const e of local) if (isEdit(e)) edits.set(e.id, e);
  } catch {
    /* لا شيء محفوظ */
  }
  emit();
  const db = await getDb();
  if (!db) return;
  try {
    const snap = await db.collection(COLLECTION).get();
    const remote = new Map<string, TextEdit>();
    for (const d of snap.docs) {
      const v = d.data();
      if (isEdit(v)) remote.set(v.id, v);
    }
    // ما في القاعدة هو المرجع، وما على الجهاز ولم يصل بعد يُرسل الآن
    for (const e of edits.values()) if (!remote.has(e.id)) await db.collection(COLLECTION).doc(e.id).set({ ...e });
    edits = new Map([...edits, ...remote]);
    saveLocal();
    emit();
  } catch {
    /* تبقى نسخة الجهاز */
  }
}

/** يحفظ تعديلاً. يعيد true إن وصل إلى الفريق. */
export async function saveEdit(edit: Omit<TextEdit, 'id' | 'at'>): Promise<boolean> {
  const id = editId(edit.lang, edit.key, edit.original);
  const prev = edits.get(id);
  // إن عُدّل النص نفسه مرة ثانية يبقى "الأصلي" هو نص الموقع الأول
  const record: TextEdit = { ...edit, original: prev?.original ?? edit.original, id, at: new Date().toISOString() };
  if (prev && !prev.key) revertFree(prev);
  edits.set(id, record);
  saveLocal();
  emit();
  const db = await getDb();
  if (!db) return false;
  await db.collection(COLLECTION).doc(id).set({ ...record });
  return true;
}

/** يلغي تعديلاً ويعيد النص الأول. */
export async function removeEdit(id: string) {
  const e = edits.get(id);
  if (!e) return;
  edits.delete(id);
  if (!e.key) revertFree(e);
  saveLocal();
  emit();
  const db = await getDb();
  if (db) await db.collection(COLLECTION).doc(id).delete();
}

// ---------- النصوص المكتوبة مباشرة في الشاشات ----------

const UI_ATTR = 'data-text-editor-ui';
let currentLang: Language = 'Ar';
export const setEditorLanguage = (lang: Language) => {
  currentLang = lang;
  applyFreeEdits();
};

const replaceInNode = (node: Text, from: string, to: string) => {
  const raw = node.nodeValue ?? '';
  if (normalizeText(raw) !== from) return;
  const lead = raw.match(/^\s*/)?.[0] ?? '';
  const trail = raw.match(/\s*$/)?.[0] ?? '';
  const next = lead + to + trail;
  if (raw !== next) node.nodeValue = next;
};

const walk = (root: Node, fn: (from: string, to: string) => [string, string] | null) => {
  if (typeof document === 'undefined') return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const el = n.parentElement;
    if (!el || el.closest(`[${UI_ATTR}]`) || el.closest('script,style,textarea')) continue;
    const pair = fn(normalizeText(n.nodeValue ?? ''), '');
    if (pair) replaceInNode(n as Text, pair[0], pair[1]);
  }
  if (root instanceof Element || root instanceof Document) {
    root.querySelectorAll?.('[placeholder]').forEach((el) => {
      if (el.closest(`[${UI_ATTR}]`)) return;
      const ph = normalizeText(el.getAttribute('placeholder') ?? '');
      const pair = fn(ph, '');
      if (pair && ph === pair[0]) el.setAttribute('placeholder', pair[1]);
    });
  }
};

const freeMap = () => {
  const m = new Map<string, string>();
  for (const e of edits.values()) if (!e.key && e.lang === currentLang) m.set(normalizeText(e.original), e.text);
  return m;
};

let applying = false;
function applyFreeEdits(root: Node = typeof document !== 'undefined' ? document.body : (null as unknown as Node)) {
  if (!root || applying) return;
  const m = freeMap();
  if (!m.size) return;
  applying = true;
  try {
    walk(root, (text) => (m.has(text) ? [text, m.get(text)!] : null));
  } finally {
    applying = false;
  }
}

function revertFree(e: TextEdit) {
  if (typeof document === 'undefined' || e.lang !== currentLang) return;
  const from = normalizeText(e.text);
  const to = e.original;
  applying = true;
  try {
    walk(document.body, (text) => (text === from ? [from, to] : null));
  } finally {
    applying = false;
  }
}

let observer: MutationObserver | null = null;
/** يراقب الصفحة فيعيد تطبيق النصوص المعدلة كلما رسمت React شيئاً جديداً. */
export function watchPage() {
  if (observer || typeof MutationObserver === 'undefined') return;
  observer = new MutationObserver((records) => {
    if (applying || !freeMap().size) return;
    for (const r of records) {
      const target = r.type === 'characterData' ? r.target : r.target;
      applyFreeEdits(target.nodeType === Node.TEXT_NODE ? (target.parentNode ?? target) : target);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder'] });
}
