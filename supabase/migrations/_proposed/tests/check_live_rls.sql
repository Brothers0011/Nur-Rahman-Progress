-- =====================================================================
-- استعلامات قراءة فقط، يشغّلها مسؤول الموقع في لوحة Supabase (SQL Editor) قبل أي تطبيق.
-- لا تغيّر شيئاً. يرسل نتيجتها (أو يحفظها ملفاً) ليراجعها الفريق.
-- =====================================================================

-- 1) الجداول: هل "أمان الصفوف" (RLS) مفعّل؟
select c.relname as table_name, c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by 1;

-- 2) قواعد الصلاحيات الحالية
select tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies where schemaname = 'public'
order by tablename, policyname;

-- 3) نوع رقم كل جدول (هل uuid أم bigint؟) والأعمدة التي تعتمد عليها الملفات
select table_name, column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name in ('teachers','parents','students','classes','attendance_lessons',
                     'recitations','student_points','homeworks')
order by table_name, ordinal_position;

-- 4) الدوال الموجودة (حتى لا نكرر اسماً)
select p.proname, pg_get_function_identity_arguments(p.oid) as args, p.prosecdef as security_definer
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' order by 1;

-- 5) المحفزات (triggers) الموجودة على الجداول
select event_object_table as table_name, trigger_name, action_timing, event_manipulation
from information_schema.triggers where trigger_schema = 'public' order by 1, 2;

-- 6) الصلاحيات الممنوحة للمستخدمين المسجلين
select table_name, privilege_type from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'authenticated' order by 1, 2;
