/**
 * إعدادات الحلقة في قاعدة البيانات، مع احتياط آمن على جهاز المعلم.
 *
 * كانت المعايير ونقاط التقديرات والأتمتة محفوظة في متصفح المعلم وحده، فلا يراها المساعد ولا جهاز آخر،
 * وتضيع إن مُسح المتصفح (فحص 2026-12-10، البند 🟠 1). الآن:
 * - إن وُجد في القاعدة جدول class_settings بخانتي criteria وautomation (الملفان 0002 و0013)،
 *   تُقرأ الإعدادات منه وتُحفظ فيه، فيراها المعلم على كل أجهزته والمساعد على جواله.
 * - إن لم يطبّقهما مسؤول الموقع بعد، أو انقطع الاتصال، يعمل الموقع كما كان من نسخة الجهاز. لا شيء ينكسر.
 * - نسخة الجهاز تُحدَّث بعد كل قراءة من القاعدة، فهي الاحتياط دائماً.
 *
 * لا يحتاج مفتاح VITE_SCHEMA_V2: الموقع يكتشف وحده هل الجدول موجود، فيعمل يوم يطبّق المسؤول الملف بلا بناء جديد.
 * الحلقة التي لم تُرفع إعداداتها بعد (criteria فارغة) تُقرأ من الجهاز، ثم يرفعها المعلم وحده أول مرة يفتحها.
 *
 * الاختبار: tests/unit/teacher-session/classSettings.test.ts وtests/e2e/class-settings-db.cjs
 */
import { isMissingSchemaError } from '@/lib/schemaErrors';
import { MARK_KEYS, MARK_TEXT, normalizeMark, type MarkKey } from '@/domain/marks';
import { DEFAULT_POINTS, type Mark } from './model';
import { mergeAutomation, normalizeCriteria, type CriterionDef, type HalaqaAutomation } from './criteria';
import * as device from './storage';

export interface HalaqaClassSettings {
  pointsMap: Record<Mark, number>;
  criteria: CriterionDef[];
  automation: HalaqaAutomation;
}

/** db: من القاعدة. device: من الجهاز (القاعدة غير جاهزة، أو الحلقة لم تُرفع بعد، أو لا اتصال) */
export type SettingsSource = 'db' | 'device';

/* ------------------------------------------------------------------ */
/*  تحويل بين شكل الشاشة وشكل القاعدة (منطق صافٍ)                          */
/* ------------------------------------------------------------------ */

/** رمز "إعادة" في القاعدة repeat (ملف 0002) وفي الكود retry */
const DB_MARK: Record<MarkKey, string> = { excellent: 'excellent', very_good: 'very_good', good: 'good', acceptable: 'acceptable', retry: 'repeat' };

/** نقاط التقديرات بمفاتيح القاعدة الإنجليزية (excellent...repeat) */
export const pointsToDb = (map: Record<Mark, number>): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [text, pts] of Object.entries(map)) {
    const key = normalizeMark(text);
    if (key) out[DB_MARK[key]] = Number(pts) || 0;
  }
  return out;
};

/** من مفاتيح القاعدة إلى نص التقدير الذي تستعمله الشاشة */
export const pointsFromDb = (raw: unknown): Record<Mark, number> => {
  const out = { ...DEFAULT_POINTS };
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  for (const key of MARK_KEYS) {
    const v = r[DB_MARK[key]] ?? r[key];
    if (typeof v === 'number' && Number.isFinite(v)) out[MARK_TEXT[key]] = v;
  }
  return out;
};

/**
 * إعدادات الحلقة من صف القاعدة، أو null إن لم تُرفع بعد (criteria فارغة).
 * صف أنشأه 0002 لمستوى البطاقة وحده لا يكفي، حتى لا تُستبدل إعدادات المعلم على جهازه بالافتراضي.
 */
export const settingsFromRow = (row: Record<string, unknown> | null | undefined): HalaqaClassSettings | null => {
  if (!row) return null;
  const criteria = normalizeCriteria(row.criteria);
  if (!criteria) return null;
  return { criteria, pointsMap: pointsFromDb(row.points_by_mark), automation: mergeAutomation(row.automation) };
};

export const rowFromSettings = (classId: string, s: HalaqaClassSettings) => ({
  class_id: classId,
  points_by_mark: pointsToDb(s.pointsMap),
  criteria: s.criteria,
  automation: s.automation,
});

/* ------------------------------------------------------------------ */
/*  نسخة الجهاز                                                          */
/* ------------------------------------------------------------------ */

export const deviceSettings = (className: string): HalaqaClassSettings => ({
  pointsMap: device.loadPointsMap(),
  criteria: device.loadCriteria(className),
  automation: device.loadAutomation(),
});

const saveDevice = (className: string, s: Partial<HalaqaClassSettings>) => {
  if (s.pointsMap) device.savePointsMap(s.pointsMap);
  if (s.criteria) device.saveCriteria(className, s.criteria);
  if (s.automation) device.saveAutomation(s.automation);
};

/* ------------------------------------------------------------------ */
/*  القاعدة                                                              */
/* ------------------------------------------------------------------ */

/* eslint-disable @typescript-eslint/no-explicit-any -- class_settings ليس في الأنواع المولدة قبل تطبيق 0002 و0013 */
/** استيراد متأخر حتى تبقى الدوال الصافية قابلة للاختبار بلا متصفح */
const db = async () => (await import('@/integrations/supabase/client')).supabase;
const settingsTable = async () => (await db()).from('class_settings' as any) as any;


/** يُعرف مرة واحدة في كل فتح للموقع: إن لم يوجد الجدول لا نسأل عنه مرة أخرى */
let dbReady: boolean | null = null;
/** للاختبارات */
export const resetClassSettingsCache = () => {
  dbReady = null;
  classIds.clear();
};

const classIds = new Map<string, string | null>();
const classIdOf = async (className: string): Promise<string | null> => {
  if (classIds.has(className)) return classIds.get(className) ?? null;
  const { data, error } = await ((await db()).from('classes' as any) as any).select('id').eq('class_name', className).limit(1);
  if (error) throw error;
  const id = (data as any)?.[0]?.id ?? null;
  classIds.set(className, id);
  return id;
};

/** صف إعدادات الحلقة كاملاً، أو undefined إن لم تكن القاعدة جاهزة أو تعذر الاتصال */
export async function fetchClassSettingsRow(className: string): Promise<{ classId: string; row: any | null } | undefined> {
  if (dbReady === false) return undefined;
  try {
    const classId = await classIdOf(className);
    if (!classId) return undefined;
    const { data, error } = await (await settingsTable()).select('*').eq('class_id', classId).limit(1);
    if (error) {
      if (isMissingSchemaError(error)) dbReady = false;
      return undefined;
    }
    const row = (data as any[])?.[0] ?? null;
    // الجدول موجود، لكن خانة criteria (0013) قد لا تكون: صف بلا الخانة يعني أن 0013 لم يُطبَّق
    if (row && !('criteria' in row)) {
      dbReady = false;
      return undefined;
    }
    dbReady = true;
    return { classId, row };
  } catch (e) {
    console.warn('class settings load failed', e);
    return undefined;
  }
}

async function writeRow(classId: string, s: HalaqaClassSettings): Promise<boolean> {
  try {
    const { error } = await (await settingsTable()).upsert(rowFromSettings(classId, s), { onConflict: 'class_id' });
    if (error) {
      if (isMissingSchemaError(error)) dbReady = false;
      console.warn('class settings save failed', error.message || error);
      return false;
    }
    return true;
  } catch (e) {
    console.warn('class settings save failed', e);
    return false;
  }
}

/**
 * يقرأ إعدادات الحلقة: من القاعدة إن أمكن، وإلا من الجهاز.
 * canWrite: المعلم (لا المساعد). إن كانت القاعدة جاهزة والحلقة لم تُرفع بعد، يرفع المعلم إعدادات جهازه
 * مرة واحدة حتى يراها المساعد وأجهزته الأخرى.
 */
export async function loadClassSettings(className: string, canWrite = true): Promise<{ settings: HalaqaClassSettings; source: SettingsSource }> {
  const local = deviceSettings(className);
  const res = await fetchClassSettingsRow(className);
  if (!res) return { settings: local, source: 'device' };
  const fromDb = settingsFromRow(res.row);
  if (fromDb) {
    saveDevice(className, fromDb);
    return { settings: fromDb, source: 'db' };
  }
  if (canWrite && (await writeRow(res.classId, local))) return { settings: local, source: 'db' };
  return { settings: local, source: 'device' };
}

/** آخر تغيير ينتظر الحفظ في القاعدة لكل حلقة: الكتابة في خانة رقم تحفظ مرة بعد التوقف، لا مع كل حرف */
const pending = new Map<string, { next: HalaqaClassSettings; timer: ReturnType<typeof setTimeout>; waiters: ((s: SettingsSource) => void)[] }>();
export const SAVE_DELAY_MS = 600;

async function writeNow(className: string, next: HalaqaClassSettings): Promise<SettingsSource> {
  if (dbReady === false) return 'device';
  try {
    const classId = await classIdOf(className);
    if (!classId) return 'device';
    return (await writeRow(classId, next)) ? 'db' : 'device';
  } catch {
    return 'device';
  }
}

/**
 * يحفظ تغييراً: على الجهاز فوراً، وفي القاعدة (إن كانت جاهزة) بعد توقف قصير، آخر قيمة فقط.
 * يعيد مكان الحفظ.
 */
export function saveClassSettings(className: string, next: HalaqaClassSettings): Promise<SettingsSource> {
  saveDevice(className, next);
  if (dbReady === false) return Promise.resolve('device');
  return new Promise(resolve => {
    const prev = pending.get(className);
    if (prev) clearTimeout(prev.timer);
    const waiters = [...(prev?.waiters || []), resolve];
    const timer = setTimeout(async () => {
      pending.delete(className);
      const where = await writeNow(className, next);
      waiters.forEach(w => w(where));
    }, SAVE_DELAY_MS);
    pending.set(className, { next, timer, waiters });
  });
}

/** يحفظ فوراً ما ينتظر (عند إغلاق النافذة أو مغادرة الحلقة) */
export function flushClassSettings(): void {
  for (const [className, p] of pending) {
    clearTimeout(p.timer);
    pending.delete(className);
    writeNow(className, p.next).then(where => p.waiters.forEach(w => w(where)));
  }
}
