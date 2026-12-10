-- تراجع 0010. يفشل إن وُجد حساب بلا كلمة مرور مكشوفة (وهذا مقصود: لا نخترع كلمات مرور).
alter table public.teachers alter column password set not null;
alter table public.parents  alter column password set not null;
alter table public.students alter column password set not null;
