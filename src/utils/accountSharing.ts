/**
 * أدوات مشتركة لإنشاء حسابات أولياء الأمور والطلاب ومشاركتها عبر واتساب.
 * لا تتصل بقاعدة البيانات: دوال صافية يسهل اختبارها.
 */

const DIGITS = '0123456789';

const randomDigits = (n: number) => {
  const out: string[] = [];
  const buf = new Uint32Array(n);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(buf);
  else for (let i = 0; i < n; i++) buf[i] = Math.floor(Math.random() * 1e9);
  for (let i = 0; i < n; i++) out.push(DIGITS[buf[i] % 10]);
  return out.join('');
};

/**
 * اسم مستخدم قصير سهل الكتابة على الهاتف: حرف + 5 أرقام.
 * P لولي الأمر، S للطالب. يتجنب الأسماء الموجودة في taken.
 */
export const generateUsername = (kind: 'parent' | 'student', taken: Set<string>) => {
  const prefix = kind === 'parent' ? 'P' : 'S';
  for (let i = 0; i < 200; i++) {
    const u = prefix + randomDigits(5);
    if (!taken.has(u)) {
      taken.add(u);
      return u;
    }
  }
  const u = prefix + Date.now().toString().slice(-7);
  taken.add(u);
  return u;
};

/** كلمة مرور من 6 أرقام (الحد الأدنى في Supabase 6 أحرف). سهلة على أولياء الأمور. */
export const generatePassword = () => randomDigits(6);

/**
 * رقم هاتف بصيغة wa.me (أرقام فقط مع رمز الدولة).
 * 05xx... (11 رقماً) يُفترض أنه رقم تركي فيصبح 905xx...
 * يرجع '' إن لم يكن هناك رقم صالح.
 */
export const normalizePhone = (raw: string | null | undefined, defaultCountry = '90') => {
  if (!raw) return '';
  // أرقام عربية/فارسية إلى لاتينية
  let s = raw.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
             .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  s = s.replace(/[^\d+]/g, '');
  if (s.startsWith('+')) s = s.slice(1);
  else if (s.startsWith('00')) s = s.slice(2);
  else if (s.startsWith('0') && s.length === 11) s = defaultCountry + s.slice(1);
  else if (s.length === 10 && s.startsWith('5')) s = defaultCountry + s;
  s = s.replace(/\D/g, '');
  return s.length >= 8 ? s : '';
};

export const whatsappLink = (phone: string, text: string) => {
  const p = normalizePhone(phone);
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
};

export const loginLink = (origin: string, type: 'parent' | 'student', username: string) =>
  `${origin}/login/${type}?u=${encodeURIComponent(username)}`;

export interface ShareChild {
  name: string;
  /** إن كان للطالب حساب خاص يُرسل معه */
  studentUsername?: string;
  studentPassword?: string;
}

export interface ShareInput {
  origin: string;
  parentName: string;
  parentUsername: string;
  parentPassword?: string | null;
  children: ShareChild[];
}

/** نص رسالة واتساب الجاهزة لولي الأمر. */
export const buildParentMessage = ({ origin, parentName, parentUsername, parentPassword, children }: ShareInput) => {
  const names = children.map(c => c.name).join(' و');
  const lines: string[] = [];
  lines.push(`السلام عليكم ورحمة الله وبركاته${parentName ? ' ' + parentName : ''}`);
  lines.push('');
  lines.push(`هذا حسابكم في مؤسسة نور الرحمن لمتابعة ${children.length > 1 ? 'أبنائكم' : ''} ${names}`.replace(/\s+/g, ' ').trim() + ':');
  lines.push(`الرابط: ${loginLink(origin, 'parent', parentUsername)}`);
  lines.push(`اسم المستخدم: ${parentUsername}`);
  if (parentPassword) lines.push(`كلمة المرور: ${parentPassword}`);
  lines.push('');
  lines.push('بعد الدخول تظهر لكم مباشرة صفحة فيها لكل ابن: آخر تسميع، والحفظ، والواجب، والنقاط.');
  const withAccounts = children.filter(c => c.studentUsername);
  if (withAccounts.length) {
    lines.push('');
    for (const c of withAccounts) {
      lines.push(`حساب الطالب ${c.name} (اختياري له):`);
      lines.push(`الرابط: ${loginLink(origin, 'student', c.studentUsername!)}`);
      lines.push(`اسم المستخدم: ${c.studentUsername}`);
      if (c.studentPassword) lines.push(`كلمة المرور: ${c.studentPassword}`);
    }
  }
  lines.push('');
  lines.push('نصيحة: اختاروا "تذكرني" عند الدخول حتى لا تحتاجوا لكلمة المرور مرة أخرى.');
  return lines.join('\n');
};

/**
 * يقسم اسماً كاملاً إلى اسم وعائلة، دون أن يفصل الأسماء المركبة:
 * "عبد الله محمد" ← "عبد الله" + "محمد"، و"نور الدين أحمد" ← "نور الدين" + "أحمد".
 */
const COMPOUND_PREFIX = new Set(['عبد', 'ابو', 'أبو', 'أبي', 'ابي', 'أم', 'ام', 'ابن', 'بن']);
const COMPOUND_SUFFIX = new Set(['الله', 'الدين', 'الإسلام', 'الاسلام', 'الرحمن', 'الرحيم', 'الحق', 'النور']);

export const splitFullName = (full: string): { first: string; last: string } => {
  const words = (full || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return { first: words[0] || '', last: '' };
  const takeTwo = COMPOUND_PREFIX.has(words[0]) || COMPOUND_SUFFIX.has(words[1]);
  const n = takeTwo ? 2 : 1;
  return { first: words.slice(0, n).join(' '), last: words.slice(n).join(' ') };
};

export interface PastedRow {
  first_name: string;
  last_name: string;
  parent_name: string;
  phone: string;
}

/**
 * يحوّل قائمة ملصوقة (سطر لكل طالب) إلى صفوف.
 * الفواصل المقبولة: فاصلة عربية أو إنجليزية أو Tab أو "-".
 * الترتيب: اسم الطالب، اسم العائلة، اسم ولي الأمر، الهاتف (الأخيرة اختيارية).
 * إن كُتب الاسم الكامل في خانة واحدة يُقسم: الكلمة الأولى اسم (أو الكلمتان في "عبد الله" ونحوه)، والباقي عائلة.
 */
export const parsePastedList = (text: string): PastedRow[] => {
  return text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean)
    .map(line => {
      let parts = line.split(/\t|،|,|\s-\s|;|؛/).map(p => p.trim()).filter(p => p !== '');
      // رقم الهاتف أينما كان
      let phone = '';
      const phoneIdx = parts.findIndex(p => /^[+\d٠-٩][\d٠-٩\s+()-]{6,}$/.test(p));
      if (phoneIdx >= 0) {
        phone = parts[phoneIdx];
        parts = parts.filter((_, i) => i !== phoneIdx);
      }
      const parent = parts[2] || '';
      let first = parts[0] || '';
      let last = parts[1] || '';
      if (parts.length === 1 || (!last && first.includes(' '))) {
        ({ first, last } = splitFullName(first));
      }
      return { first_name: first, last_name: last, parent_name: parent, phone };
    })
    .filter(r => r.first_name);
};

/**
 * يجمع الإخوة تحت ولي أمر واحد: نفس الهاتف، أو (بدون هاتف) نفس اسم ولي الأمر واسم العائلة.
 * يرجع مفتاح المجموعة لكل صف.
 */
export const familyKey = (row: { phone?: string; parent_name?: string; last_name?: string }) => {
  const phone = normalizePhone(row.phone);
  if (phone) return 'tel:' + phone;
  const pn = (row.parent_name || '').trim();
  if (pn) return 'name:' + pn + '|' + (row.last_name || '').trim();
  return '';
};

export interface FamilyRowLike {
  key: string;
  parentId?: string | null;
  parentName: string;
  phone: string;
  last_name: string;
}

export interface KnownParent {
  id: string;
  first_name: string;
  /** هاتفه إن عُرف (محفوظ على جهاز المعلم حتى تُطبَّق خانة parents.phone) */
  phone?: string;
  /** أسماء عائلات أبنائه الحاليين */
  lastNames: string[];
}

const norm = (s: string | null | undefined) => (s || '').trim().replace(/\s+/g, ' ');

/**
 * يجمع صفوف معالج الحسابات في عائلات (موجز م7):
 * - صف له ولي أمر: مع ولي أمره (pid:).
 * - هاتف يطابق ولي أمر موجود: يلتحق به ولا يُنشأ ولي أمر مكرر.
 * - اسم ولي أمر + عائلة يطابقان ولي أمر موجوداً له ابن بهذه العائلة: يلتحق به.
 * - الإخوة: نفس الهاتف، أو نفس اسم ولي الأمر والعائلة، ولو كُتب الهاتف في صف واحد فقط.
 * - separated: صفوف فصلها المعلم من المعاينة، فتبقى وحدها.
 * يرجع مفتاح العائلة لكل صف (بترتيب الصفوف).
 */
export const groupFamilyRows = <R extends FamilyRowLike>(
  rows: R[],
  known: KnownParent[] = [],
  separated: ReadonlySet<string> = new Set(),
): Map<string, R[]> => {
  const byPhone = new Map<string, string>();
  for (const p of known) {
    const ph = normalizePhone(p.phone);
    if (ph && !byPhone.has(ph)) byPhone.set(ph, p.id);
  }
  const nameKey = (r: R) => (norm(r.parentName) ? `${norm(r.parentName)}|${norm(r.last_name)}` : '');
  const byName = new Map<string, string>();
  for (const p of known) {
    for (const ln of p.lastNames) {
      const k = `${norm(p.first_name)}|${norm(ln)}`;
      if (norm(p.first_name) && !byName.has(k)) byName.set(k, p.id);
    }
  }

  // الخطوة 1: مفتاح أولي لكل صف
  const keyOf = new Map<string, string>();
  for (const r of rows) {
    if (r.parentId) { keyOf.set(r.key, 'pid:' + r.parentId); continue; }
    if (separated.has(r.key)) { keyOf.set(r.key, 'row:' + r.key); continue; }
    const ph = normalizePhone(r.phone);
    if (ph && byPhone.has(ph)) { keyOf.set(r.key, 'pid:' + byPhone.get(ph)); continue; }
    const nk = nameKey(r);
    if (!ph && nk && byName.has(nk)) { keyOf.set(r.key, 'pid:' + byName.get(nk)); continue; }
    keyOf.set(r.key, ph ? 'tel:' + ph : nk ? 'name:' + nk : 'row:' + r.key);
  }

  // الخطوة 2: الهاتف في صف واحد فقط: صف بالاسم يلتحق بعائلة الهاتف التي فيها نفس اسم ولي الأمر والعائلة
  const nameToKey = new Map<string, string>();
  for (const r of rows) {
    const k = keyOf.get(r.key)!;
    const nk = nameKey(r);
    if (nk && (k.startsWith('tel:') || k.startsWith('pid:')) && !nameToKey.has(nk)) nameToKey.set(nk, k);
  }
  // هاتف صف جديد يطابق هاتف ولي أمر موجود في القائمة
  const phoneToPid = new Map<string, string>();
  for (const r of rows) {
    const k = keyOf.get(r.key)!;
    const ph = normalizePhone(r.phone);
    if (k.startsWith('pid:') && ph && !phoneToPid.has(ph)) phoneToPid.set(ph, k);
  }
  for (const r of rows) {
    const k = keyOf.get(r.key)!;
    if (k.startsWith('name:') && nameToKey.has(nameKey(r))) keyOf.set(r.key, nameToKey.get(nameKey(r))!);
    else if (k.startsWith('tel:') && phoneToPid.has(k.slice(4))) keyOf.set(r.key, phoneToPid.get(k.slice(4))!);
  }
  // وعائلة هاتف كاملة التحقت بولي أمر: كل صفوفها تتبعها
  for (const r of rows) {
    const k = keyOf.get(r.key)!;
    if (!k.startsWith('tel:')) continue;
    const moved = rows.find(o => o !== r && normalizePhone(o.phone) === k.slice(4) && keyOf.get(o.key)!.startsWith('pid:') && !o.parentId && !separated.has(o.key));
    if (moved) keyOf.set(r.key, keyOf.get(moved.key)!);
  }

  const groups = new Map<string, R[]>();
  for (const r of rows) {
    const k = keyOf.get(r.key)!;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(r);
  }
  return groups;
};
