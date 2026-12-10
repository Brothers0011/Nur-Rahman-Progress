/**
 * هل خطأ Supabase يعني أن الجدول أو الخانة غير موجودة بعد في القاعدة (لم يطبّق المسؤول ملف التعديل)؟
 * تستعمله الميزات التي تكتشف وحدها جاهزية القاعدة، فتعمل من الجهاز قبل التطبيق ومن القاعدة بعده.
 * وحدة صافية بلا اتصال.
 */
const MISSING_CODES = new Set(['42P01', 'PGRST205', 'PGRST204', '42703', 'PGRST200']);

export const isMissingSchemaError = (e: { code?: string; message?: string } | null | undefined): boolean =>
  !!e && (MISSING_CODES.has(String(e.code)) || /does not exist|could not find|schema cache/i.test(String(e.message || '')));
