#!/usr/bin/env bash
# يجرّب ملفات التعديل المقترحة على قاعدة Postgres مؤقتة على هذا الجهاز فقط
# (لا اتصال بأي قاعدة حقيقية). الخطوات: مخطط تقريبي، ثم كل الملفات، ثم الفحوص،
# ثم التراجع بالترتيب العكسي، ثم التطبيق مرة ثانية (للتأكد أن التراجع نظيف).
# التشغيل: bash supabase/migrations/_proposed/tests/run.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
DIR="$(dirname "$HERE")"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
[ -x "$PGBIN/initdb" ] || { echo "Postgres غير موجود (initdb)"; exit 1; }

TMP="$(mktemp -d)"
PORT="${PORT:-55432}"
RUN=()
if [ "$(id -u)" = "0" ]; then chown postgres "$TMP"; RUN=(runuser -u postgres --); fi
cleanup() { "${RUN[@]}" "$PGBIN/pg_ctl" -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT

"${RUN[@]}" "$PGBIN/initdb" -D "$TMP/data" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >/dev/null
"${RUN[@]}" "$PGBIN/pg_ctl" -D "$TMP/data" -o "-p $PORT -k $TMP -c listen_addresses=''" -l "$TMP/log" -w start >/dev/null
PSQL=("${RUN[@]}" "$PGBIN/psql" -h "$TMP" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q -X)

UP=(0000_helpers 0001_student_project 0002_class_settings 0003_parent_phone 0004_points_links
    0005_attendance_rpc 0006_mark_codes 0007_teacher_privilege_guard 0008_helper_accounts
    0009_helper_limits 0010_passwords_nullable 0013_class_settings_halaqa)

apply_up() { for m in "${UP[@]}"; do echo "  + $m"; "${PSQL[@]}" -f "$DIR/$m.sql"; done; }
apply_down() { for (( i=${#UP[@]}-1; i>=0; i-- )); do echo "  - ${UP[$i]}"; "${PSQL[@]}" -f "$DIR/${UP[$i]}.down.sql"; done; }

echo "1) المخطط التقريبي"; "${PSQL[@]}" -f "$HERE/stub_schema.sql"
echo "2) تطبيق الملفات";   apply_up
echo "   + 0006b (اختياري)"; "${PSQL[@]}" -f "$DIR/0006b_backfill_mark_codes.sql"
echo "   + مرة ثانية (يجب ألا يفشل التكرار)"; apply_up >/dev/null
echo "3) الفحوص";          "${PSQL[@]}" -f "$HERE/checks.sql"
echo "4) التراجع";          apply_down
"${PSQL[@]}" -f "$HERE/check_clean.sql"
echo "5) التطبيق من جديد"; apply_up >/dev/null
echo "   + 0011 دون تأكيد (يجب أن يُرفض)"; if "${PSQL[@]}" -f "$DIR/0011_clear_plaintext_passwords.sql" 2>/dev/null; then echo "0011 ran without confirmation!"; exit 1; fi
echo "   + 0011 مع التأكيد (على القاعدة المؤقتة فقط)"; PGOPTIONS="-c nr.confirm_clear=yes" "${PSQL[@]}" -f "$DIR/0011_clear_plaintext_passwords.sql"
"${PSQL[@]}" -c "do \$\$ begin if exists (select 1 from public.teachers where password is not null) then raise exception 'passwords not cleared'; end if; end \$\$;"
echo "نجحت كل الفحوص."
