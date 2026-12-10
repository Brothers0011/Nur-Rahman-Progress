/**
 * مستوى بطاقة الطالب لكل حلقة صراحة (القرار ق12)، بدل تخمينه من اسم الحلقة. المالك: م7.
 * - بعد تطبيق 0002: class_settings.card_level في القاعدة. الموقع يكتشف وحده هل الجدول موجود (بلا VITE_SCHEMA_V2)،
 *   فيعمل يوم يطبّقه المسؤول، ويراه ولي الأمر والمساعد والأجهزة الأخرى.
 * - قبله: على جهاز المعلم (localStorage)، والتخمين القديم من الاسم إن لم يُختر شيء.
 * الاختبار: tests/unit/family-home/cards.test.ts
 */
import { isMissingSchemaError } from '@/lib/schemaErrors';
import type { CardLevel } from '@/utils/studentCardHtml';

const KEY = 'nur-rahman.cardLevel';
/** استيراد متأخر حتى تبقى الدوال الصافية قابلة للاختبار بلا متصفح */
const db = async () => (await import('@/integrations/supabase/client')).supabase;

/** التخمين القديم: "2" أو "٢" أو "الثاني" في اسم الحلقة يعني المستوى الثاني */
export const guessCardLevel = (className: string | null | undefined): CardLevel =>
  /(2|٢|الثاني)/.test(String(className || '')) ? 'level2' : 'level1';

export const levelFromNumber = (n: number | null | undefined): CardLevel | null =>
  n === 1 ? 'level1' : n === 2 ? 'level2' : null;

/** المختار صراحة أولاً (القاعدة ثم الجهاز)، ثم التخمين */
export const resolveCardLevel = (className: string, saved: CardLevel | null, db: number | null | undefined): { level: CardLevel; explicit: boolean } => {
  const explicit = levelFromNumber(db) || saved;
  return explicit ? { level: explicit, explicit: true } : { level: guessCardLevel(className), explicit: false };
};

export const cardLevelStore = {
  all(): Record<string, CardLevel> {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
  },
  get(className: string): CardLevel | null {
    const v = cardLevelStore.all()[className];
    return v === 'level1' || v === 'level2' ? v : null;
  },
  set(className: string, level: CardLevel) {
    try { localStorage.setItem(KEY, JSON.stringify({ ...cardLevelStore.all(), [className]: level })); } catch { /* المتصفح يمنع التخزين */ }
  },
};

/* eslint-disable @typescript-eslint/no-explicit-any -- class_settings ليس في الأنواع المولدة قبل تطبيق 0002 */
const classId = async (className: string): Promise<string | null> => {
  const supabase = await db();
  const { data } = await supabase.from('classes').select('id').eq('class_name', className).limit(1);
  return (data as any)?.[0]?.id ?? null;
};

/** null: لم نسأل بعد. false: الجدول غير موجود في هذه القاعدة، فلا نسأل مرة أخرى */
let tableReady: boolean | null = null;

export async function loadCardLevel(className: string): Promise<{ level: CardLevel; explicit: boolean }> {
  let saved: number | null = null;
  if (tableReady !== false) {
    try {
      const id = await classId(className);
      if (id) {
        const supabase = await db();
        const { data, error } = await (supabase.from('class_settings' as any) as any).select('card_level').eq('class_id', id).limit(1);
        if (error) { if (isMissingSchemaError(error)) tableReady = false; }
        else { tableReady = true; saved = data?.[0]?.card_level ?? null; }
      }
    } catch (e) { console.warn('card level load failed', e); }
  }
  return resolveCardLevel(className, cardLevelStore.get(className), saved);
}

export async function saveCardLevel(className: string, level: CardLevel): Promise<void> {
  cardLevelStore.set(className, level);
  if (tableReady === false) return;
  try {
    const id = await classId(className);
    if (!id) return;
    const { error } = await ((await db()).from('class_settings' as any) as any).upsert({ class_id: id, card_level: level === 'level2' ? 2 : 1 }, { onConflict: 'class_id' });
    if (error && isMissingSchemaError(error)) tableReady = false;
  } catch (e) { console.warn('card level save failed', e); }
}
