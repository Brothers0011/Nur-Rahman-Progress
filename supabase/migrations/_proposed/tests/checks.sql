-- =====================================================================
-- فحوص سلوك الملفات المقترحة على القاعدة المؤقتة (run.sh). لا تُشغَّل على قاعدة حقيقية.
-- كل فحص يمثّل مستخدماً (مدير، المعلم يوسف، معلم آخر، المساعد، ولي أمر) ويتأكد مما يُسمح له.
-- =====================================================================
\set ON_ERROR_STOP 1
set client_min_messages = warning;

create schema if not exists t;
create or replace function t.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAILED: %', msg; end if;
end $$;
create or replace function t.fails(sql text, msg text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    return;
  end;
  raise exception 'FAILED (should have been refused): %', msg;
end $$;
grant usage on schema t to authenticated;
grant execute on all functions in schema t to authenticated;

-- ---------- بيانات الاختبار ----------
insert into public.teachers (id, name, username, password, auth_user_id, classes, can_manage_admin, can_manage_teachers) values
  ('10000000-0000-0000-0000-00000000000a', 'المدير', 'ADMIN', 'x', 'a0000000-0000-0000-0000-00000000000a', '{}', true, true),
  ('10000000-0000-0000-0000-00000000000b', 'يوسف', 'YUSUF', 'x', 'a0000000-0000-0000-0000-00000000000b', '{الأشبال 1,الأشبال 2}', false, true),
  ('10000000-0000-0000-0000-00000000000c', 'معلم آخر', 'OTHER', 'x', 'a0000000-0000-0000-0000-00000000000c', '{الفتيان}', false, false),
  ('10000000-0000-0000-0000-00000000000d', 'مساعد يوسف', 'YUSUF_HELPER', 'x', 'a0000000-0000-0000-0000-00000000000d', '{الأشبال 1,الأشبال 2}', false, false),
  ('10000000-0000-0000-0000-00000000000e', 'غير مربوط', 'NEWT', 'x', null, '{}', false, false);
-- المساعد الموجود قبل الملف 0008 لا يُعلَّم تلقائياً لأن 0008 طُبق قبل إضافته هنا؛ نعيد ملأه كما يفعل 0008:
update public.teachers set is_helper = true, owner_teacher_id = '10000000-0000-0000-0000-00000000000b' where username = 'YUSUF_HELPER';

insert into public.parents (id, first_name, username, password, auth_user_id) values
  ('20000000-0000-0000-0000-000000000001', 'أبو أحمد', 'P1', 'x', 'a0000000-0000-0000-0000-000000000011'),
  ('20000000-0000-0000-0000-000000000002', 'أبو سعيد', 'P2', 'x', 'a0000000-0000-0000-0000-000000000012');
insert into public.classes (id, class_name, teacher_id) values
  ('30000000-0000-0000-0000-000000000001', 'الأشبال 1', '10000000-0000-0000-0000-00000000000b'),
  ('30000000-0000-0000-0000-000000000003', 'الفتيان', '10000000-0000-0000-0000-00000000000c');
insert into public.students (student_number, first_name, last_name, class_name, parent_id, username, password) values
  (101, 'أحمد', 'العلي', 'الأشبال 1', '20000000-0000-0000-0000-000000000001', 'S101', 'x'),
  (102, 'بلال', 'حسن', 'الأشبال 1', null, 'S102', 'x'),
  (301, 'سعيد', 'كريم', 'الفتيان', '20000000-0000-0000-0000-000000000002', 'S301', 'x');
insert into public.attendance_lessons (id, lesson_date, class_name) values
  (1, current_date, 'الأشبال 1'), (3, current_date, 'الفتيان');

-- ---------- 0006: رموز التقدير (كمسؤول) ----------
insert into public.recitations (student_number, recitation_mark) values (101, 'جيد جداً'), (101, 'جيد جدًا'), (101, 'جيد جدا'), (101, 'إعادة'), (101, 'شيء آخر');
select t.ok((select count(*) from public.recitations where mark_code = 'very_good') = 3, 'three spellings of very good map to one code');
select t.ok((select count(*) from public.recitations where mark_code = 'repeat') = 1, 'repeat code');
select t.ok((select count(*) from public.recitations where student_number = 101 and recitation_mark = 'شيء آخر' and mark_code is null) = 1, 'unknown text leaves code empty');
insert into public.recitations (id, student_number, recitation_mark, notes) values
  ('40000000-0000-0000-0000-000000000001', 102, '85/100', 'اختبار جزء | حفظ');
select t.ok((select exam_score = 85 and exam_kind = 'juz' and exam_track = 'memorization' and mark_code is null
             from public.recitations where id = '40000000-0000-0000-0000-000000000001'), 'old exam text filled into columns');
insert into public.recitations (id, student_number, mark_code) values ('40000000-0000-0000-0000-000000000002', 102, 'excellent');
select t.ok((select recitation_mark from public.recitations where id = '40000000-0000-0000-0000-000000000002') = 'ممتاز', 'new code writes Arabic text for old screens');
insert into public.recitations (id, student_number, exam_score, exam_kind, exam_track) values ('40000000-0000-0000-0000-000000000003', 102, 90, 'level', 'tilawa');
select t.ok((select recitation_mark = '90/100' and notes = 'اختبار مستوى | تلاوة' from public.recitations where id = '40000000-0000-0000-0000-000000000003'), 'new exam writes old text');
select t.fails($$insert into public.recitations (student_number, exam_score) values (102, 120)$$, 'score above 100');
-- التعديل (ملاحظة المراجع): الشاشة القديمة تغيّر النص، فيُعاد حساب الرمز والعلامة
update public.recitations set recitation_mark = 'جيد' where id = '40000000-0000-0000-0000-000000000002';
select t.ok((select mark_code from public.recitations where id = '40000000-0000-0000-0000-000000000002') = 'good', 'old screen edit recomputes code');
update public.recitations set recitation_mark = '40/100' where id = '40000000-0000-0000-0000-000000000001';
select t.ok((select exam_score from public.recitations where id = '40000000-0000-0000-0000-000000000001') = 40, 'old screen edit recomputes score');
update public.recitations set recitation_mark = 'ممتاز' where id = '40000000-0000-0000-0000-000000000001';
select t.ok((select exam_score is null and mark_code = 'excellent' from public.recitations where id = '40000000-0000-0000-0000-000000000001'), 'score cleared when text is a grade');
-- الشاشة الجديدة تغيّر الرمز، فيُعاد كتابة النص
update public.recitations set mark_code = 'acceptable' where id = '40000000-0000-0000-0000-000000000002';
select t.ok((select recitation_mark from public.recitations where id = '40000000-0000-0000-0000-000000000002') = 'مقبول', 'new screen edit rewrites text');
update public.recitations set exam_score = 77 where id = '40000000-0000-0000-0000-000000000003';
select t.ok((select recitation_mark from public.recitations where id = '40000000-0000-0000-0000-000000000003') = '77/100', 'new exam score rewrites text');
update public.recitations set exam_track = 'memorization' where id = '40000000-0000-0000-0000-000000000003';
select t.ok((select notes from public.recitations where id = '40000000-0000-0000-0000-000000000003') = 'اختبار مستوى | حفظ', 'new exam track rewrites notes');
update public.recitations set notes = 'اختبار جزء | تلاوة' where id = '40000000-0000-0000-0000-000000000003';
select t.ok((select exam_kind = 'juz' and exam_track = 'tilawa' from public.recitations where id = '40000000-0000-0000-0000-000000000003'), 'old notes edit recomputes kind and track');
update public.recitations set surah_name = 'الفاتحة' where id = '40000000-0000-0000-0000-000000000003';
select t.ok((select exam_score = 77 and exam_kind = 'juz' from public.recitations where id = '40000000-0000-0000-0000-000000000003'), 'unrelated edit changes nothing');
-- 0006b لا يغيّر كتابة النص القديم، ويقبل المسافات المكررة
alter table public.recitations disable trigger recitations_fill_codes;
insert into public.recitations (id, student_number, recitation_mark) values
  ('40000000-0000-0000-0000-0000000000b1', 102, 'جيد جداً'), ('40000000-0000-0000-0000-0000000000b2', 102, 'جيد  جدا');
alter table public.recitations enable trigger recitations_fill_codes;
\ir ../0006b_backfill_mark_codes.sql
select t.ok((select recitation_mark = 'جيد جداً' and mark_code = 'very_good' from public.recitations where id = '40000000-0000-0000-0000-0000000000b1'), 'backfill keeps old spelling');
select t.ok((select mark_code = 'very_good' from public.recitations where id = '40000000-0000-0000-0000-0000000000b2'), 'double space');

-- ---------- 0004: ربط النقاط بالتسميع (كمسؤول) ----------
insert into public.recitations (id, student_number, recitation_mark) values
  ('40000000-0000-0000-0000-0000000000a1', 101, 'ممتاز'), ('40000000-0000-0000-0000-0000000000a2', 101, 'ممتاز');
insert into public.student_points (student_number, points, reason, recitation_id, lesson_id, criterion) values
  (101, 5, 'تلاوة: الآية 11', '40000000-0000-0000-0000-0000000000a1', 1, 'recitation'),
  (101, 5, 'تلاوة: الآية 11', '40000000-0000-0000-0000-0000000000a2', 1, 'recitation'),
  (101, 5, 'تلاوة: الآية 11', null, null, null);
delete from public.recitations where id = '40000000-0000-0000-0000-0000000000a1';
select t.ok((select count(*) from public.student_points where reason = 'تلاوة: الآية 11') = 2, 'deleting a recitation deletes only its own points');
select t.fails($$insert into public.student_points (student_number, points, criterion) values (101, 1, 'other')$$, 'unknown criterion');
delete from public.attendance_lessons where id = 99;

-- ---------- 0001 + 0002 + 0003 + 0005 + 0008: يوسف ----------
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
set local role authenticated;
select t.ok(not public.nr_is_helper() and not public.nr_is_admin(), 'yusuf is a normal teacher');
select public.set_student_project(101, 'iqra', 'from_nas');
select t.ok((select project from public.students where student_number = 101) = 'iqra', 'teacher sets project');
select t.fails($$select public.set_student_project(301, 'maher')$$, 'teacher cannot set project outside his classes');
select t.fails($$select public.set_student_project(101, 'other')$$, 'invalid project');
insert into public.class_settings (class_id, card_level) values ('30000000-0000-0000-0000-000000000001', 1);
select t.ok((select updated_by from public.class_settings) = '10000000-0000-0000-0000-00000000000b', 'settings record who saved');
select t.fails($$insert into public.class_settings (class_id) values ('30000000-0000-0000-0000-000000000003')$$, 'settings for another class');
select t.fails($$update public.class_settings set card_level = 3$$, 'card level must be 1 or 2');
-- 0013: المعلم يرفع معايير حلقته وأتمتتها
update public.class_settings set criteria = '[{"id":"punctual","enabled":true,"auto":true,"levels":[{"id":"on_time","points":5}]}]'::jsonb,
  automation = '{"autoHomework":true,"autoNext":false,"individualPoints":true}'::jsonb;
select t.ok((select jsonb_array_length(criteria) = 1 and automation->>'autoNext' = 'false' from public.class_settings), 'teacher saves criteria and automation');
select t.fails($$update public.class_settings set criteria = '{"x":1}'::jsonb$$, 'criteria must be a list');
select t.fails($$update public.class_settings set automation = '[1]'::jsonb$$, 'automation must be an object');
select public.set_parent_phone('20000000-0000-0000-0000-000000000001', '+90 555 111 2233');
select t.fails($$select public.set_parent_phone('20000000-0000-0000-0000-000000000001', 'abc')$$, 'phone format');
select t.fails($$select public.set_parent_phone('20000000-0000-0000-0000-000000000002', '+90 555 111 2233')$$, 'phone of a parent outside his classes');
select t.ok((select count(*) from public.class_parent_phones('الأشبال 1') where phone is not null) = 1, 'teacher reads class phones');
select t.ok((select count(*) from public.class_parent_phones('الفتيان')) = 0, 'no phones of other classes');
select * from public.set_attendance(1, 101, 'here');
select t.fails($$select * from public.set_attendance(3, 301, 'here')$$, 'attendance of another class');
select t.fails($$select * from public.set_attendance(1, 101, 'late')$$, 'invalid status');
select t.fails($$select * from public.set_attendance(1, 301, 'here')$$, 'student of another class in this lesson');
select t.ok((select count(*) from public.helper_invites) = 0, 'owner can read his invites');
select t.fails($$insert into public.helper_invites (owner_teacher_id, helper_teacher_id, token_hash, expires_at) values
  ('10000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000d', 'h', now() + interval '1 day')$$, 'invites only from the cloud function');
select public.revoke_helper_invites();
commit;

-- ---------- المساعد ----------
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000d","role":"authenticated"}', true);
set local role authenticated;
select t.ok(public.nr_is_helper(), 'helper detected');
select t.fails($$select public.set_student_project(102, 'maher')$$, 'helper cannot change the project');
select * from public.set_attendance(1, 102, 'absent');
select t.ok((select students_here = '{101}' and students_absent = '{102}' from public.attendance_lessons where id = 1), 'teacher and helper changes both kept');
select t.ok((select array_agg(student_number order by student_number) from public.students) = '{101,102}', 'helper sees only his classes students');
select t.ok((select count(*) from public.parents) = 0, 'helper sees no parents');
select t.ok((select count(*) from public.teachers) = 2, 'helper sees himself and his teacher only');
select t.ok((select count(*) from public.class_settings) = 1, 'helper reads class settings');
update public.class_settings set card_level = 2;  -- لا خطأ، لكن لا يتغير شيء (لا صف مسموح له)
select t.ok((select card_level from public.class_settings) = 1, 'settings unchanged by helper');
select t.ok((select jsonb_array_length(criteria) from public.class_settings) = 1, 'helper reads the teacher criteria (0013)');
update public.class_settings set criteria = '[]'::jsonb;  -- لا خطأ، لكن لا يتغير شيء
select t.ok((select jsonb_array_length(criteria) from public.class_settings) = 1, 'helper cannot change criteria');
select t.ok((select count(*) from public.class_parent_phones('الأشبال 1')) = 0, 'helper cannot read phones');
select t.fails($$insert into public.students (first_name, last_name, username, password, class_name) values ('x','y','SX','x','الأشبال 1')$$, 'helper cannot add students');
select t.fails($$insert into public.attendance_lessons (class_name) values ('الأشبال 1')$$, 'helper cannot add lessons');
delete from public.attendance_lessons where id = 1;
select t.ok((select count(*) from public.attendance_lessons) = 1, 'helper cannot delete lessons (sees only his)');
update public.attendance_lessons set lesson_day = 'x' where id = 3;
insert into public.recitations (student_number, recitation_mark) values (102, 'جيد');
select t.fails($$insert into public.recitations (student_number, recitation_mark) values (301, 'جيد')$$, 'helper cannot record for another class');
update public.teachers set name = 'x', can_manage_admin = true where id = public.nr_teacher_id();
select t.fails($$select public.revoke_helper_invites()$$, 'helper cannot revoke invites');
select t.ok((select count(*) from public.helper_invites) = 0, 'helper sees no invites');
commit;
select t.ok((select lesson_day is null from public.attendance_lessons where id = 3), 'helper update on another class had no effect');
select t.ok((select count(*) from public.attendance_lessons where id = 1) = 1, 'lesson 1 still exists');
select t.ok((select name = 'مساعد يوسف' and not can_manage_admin from public.teachers where username = 'YUSUF_HELPER'), 'helper could not edit his own row');

-- ---------- ولي الأمر ----------
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-000000000011","role":"authenticated"}', true);
set local role authenticated;
select t.ok((select count(*) from public.class_settings) = 1, 'parent reads the settings of his child class');
select public.set_parent_phone('20000000-0000-0000-0000-000000000001', '+90 555 999 0000');
select t.fails($$select public.set_parent_phone('20000000-0000-0000-0000-000000000002', '+90 555 999 0000')$$, 'parent cannot change another parent');
select t.fails($$insert into public.class_settings (class_id) values ('30000000-0000-0000-0000-000000000003')$$, 'parent cannot write settings');
commit;
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-000000000012","role":"authenticated"}', true);
set local role authenticated;
select t.ok((select count(*) from public.class_settings) = 0, 'other parent does not see that class settings');
commit;

-- ---------- 0007: حارس صلاحيات المعلمين ----------
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
set local role authenticated;
select t.fails($$update public.teachers set can_manage_admin = true where username = 'OTHER'$$, 'non-admin grants admin');
select t.fails($$update public.teachers set can_manage_admin = true where username = 'YUSUF'$$, 'self-promotion to admin');
select t.fails($$update public.teachers set can_manage_students = true where username = 'YUSUF'$$, 'change own permissions');
select t.fails($$update public.teachers set classes = '{الأشبال 1,الأشبال 2,الفتيان}' where username = 'YUSUF'$$, 'add a class to yourself');
select t.fails($$update public.teachers set username = 'YUSUF2' where username = 'YUSUF'$$, 'change own username');
update public.teachers set name = 'يوسف' where username = 'YUSUF';
select t.fails($$update public.teachers set name = 'x' where username = 'ADMIN'$$, 'edit the admin row');
select t.fails($$update public.teachers set password = 'x' where username = 'ADMIN'$$, 'reset admin password row');
select t.fails($$insert into public.teachers (name, username, password, can_manage_admin) values ('x', 'NEWADMIN', 'x', true)$$, 'create an admin');
update public.teachers set can_manage_students = true where username = 'OTHER';
insert into public.teachers (name, username, password, can_manage_attendance) values ('جديد', 'NEW1', 'x', true);
select t.fails($$update public.teachers set auth_user_id = 'a0000000-0000-0000-0000-00000000000b' where username = 'NEWT'$$, 'claim an unlinked row that is not yours');
commit;
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
set local role authenticated;
select t.fails($$update public.teachers set can_manage_points = true where username = 'NEW1'$$, 'no manage-teachers permission');
select t.fails($$update public.teachers set name = 'x' where username = 'NEW1'$$, 'edit another teacher without permission');
select t.fails($$update public.teachers set classes = '{الأشبال 1}' where username = 'OTHER'$$, 'add a class to yourself (no permission)');
select t.ok((select count(*) from public.class_parent_phones('الأشبال 1')) = 0, 'other teacher cannot read phones of a class not his');
update public.teachers set name = 'معلم آخر' where username = 'OTHER';
select t.fails($$update public.teachers set auth_user_id = 'a0000000-0000-0000-0000-0000000000ff' where username = 'OTHER'$$, 'change own account link');
commit;
begin;  -- مستخدم بلا صف يحاول أخذ صف غيره: ممنوع
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000000ee","role":"authenticated","email":"intruder@teacher.nur-rahman.com"}', true);
set local role authenticated;
select t.fails($$update public.teachers set auth_user_id = 'a0000000-0000-0000-0000-0000000000ee' where username = 'NEWT'$$, 'claim by email mismatch');
commit;
begin;  -- أول دخول لحساب غير مربوط: الربط مسموح
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000e","role":"authenticated","email":"newt@teacher.nur-rahman.com"}', true);
set local role authenticated;
update public.teachers set auth_user_id = 'a0000000-0000-0000-0000-00000000000e' where username = 'NEWT';
commit;
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
set local role authenticated;
update public.teachers set can_manage_admin = true where username = 'OTHER';
update public.teachers set can_manage_admin = false where username = 'OTHER';
commit;
begin;  -- الدالة السحابية (service_role) لا يمنعها الحارس
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;
update public.teachers set password = 'y' where username = 'ADMIN';
commit;
select t.ok((select auth_user_id from public.teachers where username = 'NEWT') = 'a0000000-0000-0000-0000-00000000000e', 'first-login link works');
select t.ok((select can_manage_students from public.teachers where username = 'OTHER'), 'manager can change others permissions');

-- ---------- انتهاء رابط المساعد يوقف صلاحياته في القاعدة ----------
insert into public.helper_invites (owner_teacher_id, helper_teacher_id, token_hash, expires_at, created_at) values
  ('10000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000d', 'old', now() - interval '1 hour', now() - interval '1 day');
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000d","role":"authenticated"}', true);
set local role authenticated;
select t.ok((select count(*) from public.students) = 0, 'expired link: helper sees nothing');
select t.ok((select count(*) from public.teachers) = 0, 'expired link: helper cannot even load his profile');
select t.fails($$insert into public.recitations (student_number, recitation_mark) values (102, 'جيد')$$, 'expired link: helper cannot write');
commit;
insert into public.helper_invites (owner_teacher_id, helper_teacher_id, token_hash, expires_at) values
  ('10000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000d', 'today', now() + interval '8 hours');
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000d","role":"authenticated"}', true);
set local role authenticated;
select t.ok((select count(*) from public.students) = 2, 'valid link: helper works');
commit;
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
set local role authenticated;
select t.ok(public.revoke_helper_invites() = 1, 'teacher revokes');
commit;
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000d","role":"authenticated"}', true);
set local role authenticated;
select t.ok((select count(*) from public.students) = 0, 'revoked: helper stops at once');
commit;
select t.ok((select max_uses from public.helper_invites limit 1) = 3, 'links have a use limit');

-- ---------- set_attendance_many ----------
begin;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
set local role authenticated;
select * from public.set_attendance_many(1, '{"101":"excused","102":"here"}');
select t.ok((select students_here = '{102}' and students_absent = '{}' and students_excused = '{101}' from public.attendance_lessons where id = 1), 'bulk attendance');
select * from public.set_attendance(1, 102, null);
select t.ok((select students_here = '{}' from public.attendance_lessons where id = 1), 'clear status');
commit;

drop schema t cascade;
select 'كل الفحوص نجحت' as result;
