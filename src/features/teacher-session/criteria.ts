/**
 * معايير الحلقة غير التسميع: افتراضياً الحضور في الوقت، والأدب والسلوك، وواجب التفسير.
 *
 * كان كل معيار زراً واحداً (+5 أو لا شيء)، ثم صار لكل معيار ثلاث درجات (2026-12-07)،
 * ثم أربع درجات بنقاط 5 و3 و1 و0 لكل معيار (2026-12-10).
 * ثم طلب المعلم (2026-12-09) أن تكون المعايير نفسها قابلة للتعديل لكل حلقة:
 * "automated, efficient and customizable". فصار للمعلم في إعدادات الحلقة أن:
 *   يغيّر اسم المعيار (مثل "واجب الدرس" بدل "واجب التفسير" لليافعين)،
 *   ويزيد الدرجات أو ينقصها ويغيّر أسماءها ونقاطها،
 *   ويوقف المعيار، أو يضيف معياراً جديداً، ويختار ما يُعطى للحاضر تلقائياً.
 *
 * طريقة الحفظ لم تتغير: صف واحد في student_points لكل معيار وطالب ودرس،
 * سببه "اسم المعيار | الحلقة التاريخ"، والنقاط هي نقاط الدرجة. والدرجة تُقرأ من النقاط.
 * المعايير الثلاثة الافتراضية تُحفظ باسمها القديم ما لم يغيّره المعلم، فلا يتغير شيء في البطاقة والسجل.
 *
 * هذا الملف منطق صافٍ بلا واجهة، وله اختبارات في tests/unit/teacher-session/criteria.test.ts.
 */

export type CriterionKey = 'punctual' | 'behavior' | 'tafsir';

/** المعايير الافتراضية، ولها أسماء مترجمة في src/i18n/<لغة>/teacher.ts */
export const CRITERION_KEYS: CriterionKey[] = ['punctual', 'behavior', 'tafsir'];

/**
 * اسم المعيار الافتراضي كما يُحفظ في سبب النقاط. هذه قيمة محفوظة في القاعدة، لا نص واجهة:
 * لا تُترجم، لأن البطاقة (CARD_CRITERIA) والسجل القديم يطابقانها حرفياً.
 */
export const CRITERION_REASON: Record<CriterionKey, string> = {
  punctual: 'الحضور في الوقت',
  behavior: 'الأدب والسلوك',
  tafsir: 'واجب التفسير',
};

/** درجات المعايير الافتراضية من الأعلى إلى الأدنى. أسماؤها المعروضة في src/i18n/<لغة>/teacher.ts */
export const CRITERION_LEVELS = {
  // أربع درجات لكل معيار بنقاط 5 و3 و1 و0 (طلب المعلم 2026-12-10)
  punctual: ['on_time', 'late', 'very_late', 'very_end'],
  behavior: ['excellent', 'good', 'fair', 'poor'],
  tafsir: ['done', 'mostly', 'partial', 'not_done'],
} as const satisfies Record<CriterionKey, readonly string[]>;

/** درجات كانت في الافتراضي ثم حُذفت منه، وتبقى أسماؤها مترجمة لمن حفظها في إعدادات حلقته */
export const LEGACY_LEVELS = ['forgot'] as const;

export type BuiltinLevel = (typeof CRITERION_LEVELS)[CriterionKey][number] | (typeof LEGACY_LEVELS)[number];

/** الصيغة القديمة لأرقام الدرجات (تُقرأ مرة واحدة لنقل إعدادات المعلم القديمة) */
export type CriteriaPoints = { [K in CriterionKey]: Record<(typeof CRITERION_LEVELS)[K][number], number> };

export const DEFAULT_CRITERIA_POINTS: CriteriaPoints = {
  punctual: { on_time: 5, late: 3, very_late: 1, very_end: 0 },
  behavior: { excellent: 5, good: 3, fair: 1, poor: 0 },
  tafsir: { done: 5, mostly: 3, partial: 1, not_done: 0 },
};

/**
 * الافتراضيات القديمة كما كانت تُحفظ (رقم الدرجة ونقاطها). من حفظ إعدادات حلقته ولم يغيّر
 * معياراً افتراضياً عن واحد منها يُنقل إلى الافتراضي الجديد، ومن غيّره تبقى أرقامه كما هي.
 */
const OLD_DEFAULT_LEVELS: Record<CriterionKey, string[]> = {
  punctual: ['on_time:5,late:3,very_late:1'],
  behavior: ['excellent:5,good:3,fair:1'],
  tafsir: ['done:5,partial:2,not_done:0', 'done:5,mostly:4,partial:2,forgot:1,not_done:0'],
};

/* ------------------------------------------------------------------ */
/*  المعيار كما يعدّله المعلم                                             */
/* ------------------------------------------------------------------ */

export interface LevelDef {
  id: string;
  /** الاسم الذي كتبه المعلم. فارغ في الدرجات الافتراضية = الاسم المترجم */
  label?: string;
  points: number;
}

export interface CriterionDef {
  id: string;
  /** الاسم الذي كتبه المعلم. فارغ في المعايير الافتراضية = الاسم المترجم، ويُحفظ باسمه القديم */
  name?: string;
  /** يظهر تحت اسم كل طالب */
  enabled: boolean;
  /** يأخذ الحاضر الدرجة العليا تلقائياً، فيغيّر المعلم الاستثناء فقط */
  auto: boolean;
  /** من الأعلى إلى الأدنى */
  levels: LevelDef[];
}

export const MIN_LEVELS = 2;
export const MAX_LEVELS = 6;
export const MAX_CRITERIA = 6;
export const MAX_NAME = 40;

export const isBuiltin = (id: string): id is CriterionKey => (CRITERION_KEYS as string[]).includes(id);
export const isBuiltinLevel = (id: string): id is BuiltinLevel =>
  (LEGACY_LEVELS as readonly string[]).includes(id) || CRITERION_KEYS.some(k => (CRITERION_LEVELS[k] as readonly string[]).includes(id));

const builtinLevels = (key: CriterionKey): LevelDef[] =>
  (CRITERION_LEVELS[key] as readonly string[]).map(level => ({ id: level, points: (DEFAULT_CRITERIA_POINTS[key] as Record<string, number>)[level] }));

/** يستبدل درجات المعيار الافتراضي بالجديدة إن كانت مطابقة لافتراضي قديم لم يغيّره المعلم */
const upgradeOldDefault = (c: CriterionDef): CriterionDef => {
  if (!isBuiltin(c.id) || c.name || c.levels.some(l => l.label)) return c;
  const sig = c.levels.map(l => `${l.id}:${l.points}`).join(',');
  return OLD_DEFAULT_LEVELS[c.id].includes(sig) ? { ...c, levels: builtinLevels(c.id) } : c;
};

/** الافتراضي: الحضور والأدب تلقائيان (التأخر وسوء الأدب استثناء)، وواجب التفسير لا: يتحقق منه المعلم */
const DEFAULT_AUTO: Record<CriterionKey, boolean> = { punctual: true, behavior: true, tafsir: false };

/**
 * المعايير الافتراضية، مع نقل ما كان المعلم قد غيّره بالصيغة القديمة:
 * oldPoints = أرقام الدرجات القديمة (أو رقم واحد لكل معيار = الدرجة العليا)، oldAuto = مفاتيح الأتمتة القديمة.
 */
export const defaultCriteria = (oldPoints?: unknown, oldAuto?: unknown): CriterionDef[] => {
  const pts = (key: CriterionKey, level: string): number => {
    const fallback = (DEFAULT_CRITERIA_POINTS[key] as Record<string, number>)[level];
    const raw = oldPoints && typeof oldPoints === 'object' ? (oldPoints as Record<string, unknown>)[key] : undefined;
    if (typeof raw === 'number' && Number.isFinite(raw)) return level === CRITERION_LEVELS[key][0] ? Math.max(0, raw) : fallback;
    if (raw && typeof raw === 'object') {
      const n = (raw as Record<string, unknown>)[level];
      if (typeof n === 'number' && Number.isFinite(n)) return Math.max(0, n);
    }
    return fallback;
  };
  const auto = (key: CriterionKey): boolean => {
    const v = oldAuto && typeof oldAuto === 'object' ? (oldAuto as Record<string, unknown>)[key] : undefined;
    return typeof v === 'boolean' ? v : DEFAULT_AUTO[key];
  };
  return CRITERION_KEYS.map(key => ({
    id: key,
    enabled: true,
    auto: auto(key),
    levels: (CRITERION_LEVELS[key] as readonly string[]).map(level => ({ id: level, points: pts(key, level) })),
  }));
};

const cleanText = (v: unknown): string | undefined => {
  if (typeof v !== 'string') return undefined;
  const s = v.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  return s || undefined;
};

/** يقرأ قائمة المعايير المحفوظة على الجهاز ويصحح ما فسد منها. null إن لم تكن قائمة صالحة */
export const normalizeCriteria = (raw: unknown): CriterionDef[] | null => {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const out: CriterionDef[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    const id = typeof c.id === 'string' && c.id ? c.id : null;
    if (!id || seen.has(id)) continue;
    const levelIds = new Set<string>();
    const levels: LevelDef[] = [];
    for (const l of Array.isArray(c.levels) ? c.levels : []) {
      if (!l || typeof l !== 'object') continue;
      const lv = l as Record<string, unknown>;
      const lid = typeof lv.id === 'string' && lv.id ? lv.id : null;
      if (!lid || levelIds.has(lid)) continue;
      levelIds.add(lid);
      const points = typeof lv.points === 'number' && Number.isFinite(lv.points) ? Math.max(0, Math.round(lv.points)) : 0;
      const label = cleanText(lv.label);
      levels.push(label ? { id: lid, label, points } : { id: lid, points });
    }
    if (levels.length === 0) continue;
    seen.add(id);
    const name = cleanText(c.name);
    out.push(upgradeOldDefault({
      id,
      ...(name ? { name } : {}),
      enabled: c.enabled !== false,
      auto: c.auto === true,
      levels: levels.slice(0, MAX_LEVELS),
    }));
  }
  return out.length ? out.slice(0, MAX_CRITERIA) : null;
};

/** اسم المعيار كما يُحفظ في سبب النقاط */
export const reasonOf = (c: CriterionDef): string => c.name?.trim() || (isBuiltin(c.id) ? CRITERION_REASON[c.id] : c.id);

/**
 * الأسماء التي تُعرف بها نقاط هذا المعيار في القاعدة: اسمه الحالي، واسمه الافتراضي القديم
 * (فإن غيّر المعلم اسم "واجب التفسير" بقيت نقاط الأسابيع الماضية تُقرأ له).
 */
export const reasonsOf = (c: CriterionDef): string[] => {
  const list = [reasonOf(c)];
  if (isBuiltin(c.id) && !list.includes(CRITERION_REASON[c.id])) list.push(CRITERION_REASON[c.id]);
  return list;
};

/** المعيار الذي سُجِّلت له نقاط بهذا السبب في هذا الدرس، أو undefined */
export const criterionForReason = (list: CriterionDef[], reason: string, tag: string): CriterionDef | undefined =>
  list.find(c => reasonOf(c) + ' ' + tag === reason) ?? list.find(c => reasonsOf(c).some(r => `${r} ${tag}` === reason));

export const topLevelOf = (c: CriterionDef): LevelDef => c.levels[0];

/** المعايير الظاهرة في الحلقة */
export const activeCriteria = (list: CriterionDef[]): CriterionDef[] => list.filter(c => c.enabled && c.levels.length > 0);

/**
 * يقرأ الدرجة من النقاط المحفوظة: الدرجة التي نقاطها مساوية، وإلا الأقرب
 * (إن غيّر المعلم الأرقام بعد الحفظ). عند التساوي تُختار الأعلى.
 */
export const levelFromPoints = (c: CriterionDef, saved: number): LevelDef => {
  let best = c.levels[0];
  let bestDiff = Infinity;
  for (const level of c.levels) {
    const diff = Math.abs(level.points - saved);
    if (diff < bestDiff) {
      best = level;
      bestDiff = diff;
    }
  }
  return best;
};

/** المعايير التي تُعطى تلقائياً لطالب صار حاضراً ولم يُقيَّم فيها بعد */
export const criteriaToAutoGrant = (list: CriterionDef[], existing: Partial<Record<string, unknown>>): CriterionDef[] =>
  activeCriteria(list).filter(c => c.auto && !existing[c.id]);

/** ما يستحق تنبيه المعلم في الإعدادات: اسمان متطابقان (تختلط نقاطهما)، أو درجتان بنقاط متساوية (لا تُفرَّقان بعد الحفظ) */
export type CriteriaWarning = { kind: 'sameName' | 'samePoints'; id: string };

export const criteriaWarnings = (list: CriterionDef[]): CriteriaWarning[] => {
  const out: CriteriaWarning[] = [];
  const names = new Map<string, number>();
  list.forEach(c => names.set(reasonOf(c), (names.get(reasonOf(c)) || 0) + 1));
  for (const c of list) {
    if ((names.get(reasonOf(c)) || 0) > 1) out.push({ kind: 'sameName', id: c.id });
    if (new Set(c.levels.map(l => l.points)).size < c.levels.length) out.push({ kind: 'samePoints', id: c.id });
  }
  return out;
};

const randomId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** معيار جديد بدرجتين، يكتب المعلم اسمه وأسماء درجاته (الأسماء الأولى من الواجهة بلغة المعلم) */
export const newCriterion = (name: string, levelLabels: [string, string]): CriterionDef => ({
  id: randomId('c_'),
  name: cleanText(name) || name,
  enabled: true,
  auto: false,
  levels: [
    { id: randomId('l_'), label: levelLabels[0], points: 5 },
    { id: randomId('l_'), label: levelLabels[1], points: 0 },
  ],
});

/** درجة جديدة في آخر القائمة، نقاطها أقل من آخر درجة بواحدة (ولا تقل عن صفر) */
export const newLevel = (c: CriterionDef, label: string): LevelDef => ({
  id: randomId('l_'),
  label,
  points: Math.max(0, (c.levels[c.levels.length - 1]?.points ?? 1) - 1),
});

/* ------------------------------------------------------------------ */
/*  الأتمتة: ما يفعله الموقع وحده، وللمعلم أن يوقف كل واحدة               */
/* ------------------------------------------------------------------ */

export interface HalaqaAutomation {
  /** يكتب واجب الأسبوع القادم وحده بعد اختيار التقدير */
  autoHomework: boolean;
  /** يفتح الطالب التالي بعد الحفظ */
  autoNext: boolean;
  /** يأخذ الطالب نقاط تسميعه في التسميع الفردي (طلب المعلم 2026-12-09: له أن يعطيها أو لا) */
  individualPoints: boolean;
}

export const DEFAULT_AUTOMATION: HalaqaAutomation = {
  autoHomework: true,
  autoNext: true,
  individualPoints: true,
};

export const mergeAutomation = (raw: unknown): HalaqaAutomation => {
  const out: HalaqaAutomation = { ...DEFAULT_AUTOMATION };
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  for (const key of Object.keys(DEFAULT_AUTOMATION) as (keyof HalaqaAutomation)[]) {
    if (typeof r[key] === 'boolean') out[key] = r[key] as boolean;
  }
  return out;
};
