-- تراجع 0005. لا يمس أي بيانات.
drop function if exists public.set_attendance_many(bigint, jsonb);
drop function if exists public.set_attendance(bigint, int, text);
