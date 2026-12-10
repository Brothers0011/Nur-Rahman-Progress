/**
 * حسابات الحلقة دفعة واحدة:
 * 1. يختار المعلم الحلقة، فيرى طلابها الحاليين ومن ليس له ولي أمر.
 * 2. يضيف طلاباً جدداً (صفاً صفاً أو بلصق قائمة).
 * 3. ضغطة واحدة: يُنشأ حساب ولي أمر لكل عائلة (الإخوة تحت حساب واحد)، ويُنشأ الطلاب الجدد ويُربطون.
 * 4. تظهر رسالة واتساب جاهزة لكل ولي أمر فيها الرابط واسم المستخدم وكلمة المرور.
 *
 * يستخدم دالة manage-user الموجودة كما هي (لا تغيير في قاعدة البيانات).
 * الطالب الصغير يُنشأ له حساب داخلي عشوائي لا يُرسل لأحد؛ ولي الأمر يتابعه من حسابه.
 */
import { useT } from '@/hooks/useLanguage';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Copy, Loader2, MessageCircle, Plus, Trash2, Users, ClipboardPaste, Download, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  buildParentMessage, groupFamilyRows, type KnownParent, generatePassword, generateUsername, normalizePhone,
  parsePastedList, whatsappLink,
} from '@/utils/accountSharing';

interface Row {
  key: string;
  kind: 'existing' | 'new';
  studentId?: string;
  authUserId?: string | null;
  first_name: string;
  last_name: string;
  birth_year?: number | null;
  studentUsername?: string;
  /** كلمة مرور الطالب إن كانت معروفة (لم يغيّرها) */
  studentPassword?: string | null;
  parentId?: string | null;
  parentName: string;
  phone: string;
  ownAccount: boolean;
}

interface Family {
  key: string;
  parentId?: string;
  parentName: string;
  parentUsername: string;
  parentPassword: string | null;
  phone: string;
  created: boolean;
  rows: Row[];
  error?: string;
}

const PHONES_KEY = 'nur_parent_phones';
const loadPhones = (): Record<string, string> => {
  try { return JSON.parse(localStorage.getItem(PHONES_KEY) || '{}'); } catch { return {}; }
};
const savePhones = (m: Record<string, string>) => {
  try { localStorage.setItem(PHONES_KEY, JSON.stringify({ ...loadPhones(), ...m })); } catch { /* ignore */ }
};

const longRandom = () => {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const arr = new Uint32Array(12);
  crypto.getRandomValues(arr);
  return Array.from(arr, n => chars[n % chars.length]).join('');
};

/** manage-user يرجع الأخطاء أحياناً بحالة 200 داخل data.error */
async function manageUser(body: any) {
  const { data, error } = await supabase.functions.invoke('manage-user', { body });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

const isDuplicateError = (e: any) => /already|exists|registered|duplicate|unique/i.test(e?.message || '');

interface Props {
  open: boolean;
  onClose: () => void;
  onDone?: () => void;
}

let keySeq = 0;
const newKey = () => `r${++keySeq}`;

const ClassAccountsWizard: React.FC<Props> = ({ open, onClose, onDone }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const t = useT();
  const [classes, setClasses] = useState<string[]>([]);
  const [className, setClassName] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [loadingClass, setLoadingClass] = useState(false);
  const [defaultBirthYear, setDefaultBirthYear] = useState<number>(new Date().getFullYear() - 8);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [step, setStep] = useState<'edit' | 'working' | 'done'>('edit');
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [families, setFamilies] = useState<Family[]>([]);
  const [parentsById, setParentsById] = useState<Record<string, any>>({});
  /** أولياء الأمور الموجودون (للمطابقة حتى لا يُنشأ ولي أمر مكرر) */
  const [knownParents, setKnownParents] = useState<KnownParent[]>([]);
  /** صفوف فصلها المعلم من معاينة العائلات */
  const [separated, setSeparated] = useState<Set<string>>(new Set());
  const takenRef = useRef<Set<string>>(new Set());
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://nur-rahman.com';

  // الحلقات: حلقات المعلم أولاً
  useEffect(() => {
    if (!open) return;
    setStep('edit');
    setFamilies([]);
    (async () => {
      const { data } = await supabase.from('classes').select('class_name, teacher_id').order('class_name');
      const mine = new Set<string>([...(user?.classes || [])]);
      (data || []).forEach((c: any) => { if (c.teacher_id === user?.id) mine.add(c.class_name); });
      const all = (data || []).map((c: any) => c.class_name as string);
      const sorted = [...all.filter(c => mine.has(c)), ...all.filter(c => !mine.has(c))];
      setClasses(sorted);
      if (!className && sorted.length) setClassName(sorted[0]);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // طلاب الحلقة الحاليون
  useEffect(() => {
    if (!open || !className) return;
    (async () => {
      setLoadingClass(true);
      try {
        const [{ data: studs }, { data: allParents }, { data: allStudentNames }] = await Promise.all([
          supabase.from('students').select('id, auth_user_id, first_name, last_name, username, password, password_changed, birth_year, parent_id, status').eq('class_name', className).order('first_name'),
          supabase.from('parents').select('id, first_name, username, password, password_changed'),
          supabase.from('students').select('username, parent_id, last_name'),
        ]);
        const pMap: Record<string, any> = {};
        (allParents || []).forEach((p: any) => { pMap[p.id] = p; });
        setParentsById(pMap);
        takenRef.current = new Set([
          ...(allParents || []).map((p: any) => String(p.username || '').toUpperCase()),
          ...(allStudentNames || []).map((s: any) => String(s.username || '').toUpperCase()),
        ]);
        const phones = loadPhones();
        const lastNames: Record<string, Set<string>> = {};
        (allStudentNames || []).forEach((s: { parent_id?: string | null; last_name?: string | null }) => {
          if (s.parent_id) (lastNames[s.parent_id] ||= new Set()).add(String(s.last_name || ''));
        });
        setKnownParents((allParents || []).map((p: { id: string; first_name?: string | null }) => ({
          id: p.id, first_name: p.first_name || '', phone: phones[p.id] || '',
          lastNames: Array.from(lastNames[p.id] || []),
        })));
        setSeparated(new Set());
        const existing: Row[] = (studs || [])
          .filter((s: any) => s.status !== 'archived')
          .map((s: any) => ({
            key: newKey(),
            kind: 'existing',
            studentId: s.id,
            authUserId: s.auth_user_id,
            first_name: s.first_name || '',
            last_name: s.last_name || '',
            birth_year: s.birth_year,
            studentUsername: s.username,
            studentPassword: s.password_changed ? null : (s.password || null),
            parentId: s.parent_id,
            parentName: s.parent_id ? (pMap[s.parent_id]?.first_name || '') : '',
            phone: s.parent_id ? (phones[s.parent_id] || '') : '',
            ownAccount: false,
          }));
        setRows(existing);
      } finally {
        setLoadingClass(false);
      }
    })();
  }, [open, className]);

  const update = (key: string, patch: Partial<Row>) =>
    setRows(rs => rs.map(r => {
      if (r.key !== key) return r;
      const next = { ...r, ...patch };
      return next;
    }));

  /** تعديل هاتف ولي أمر موجود ينعكس على كل إخوته في القائمة */
  const updatePhone = (row: Row, phone: string) =>
    setRows(rs => rs.map(r => (r.key === row.key || (row.parentId && r.parentId === row.parentId)) ? { ...r, phone } : r));

  const addRow = () => setRows(rs => [...rs, {
    key: newKey(), kind: 'new', first_name: '', last_name: '', parentName: '', phone: '', ownAccount: false, birth_year: null,
  }]);

  const applyPaste = () => {
    const parsed = parsePastedList(pasteText);
    if (!parsed.length) { toast({ title: t('wizNoNames'), variant: 'destructive' }); return; }
    setRows(rs => [...rs, ...parsed.map(p => ({
      key: newKey(), kind: 'new' as const, first_name: p.first_name, last_name: p.last_name,
      parentName: p.parent_name, phone: p.phone, ownAccount: false, birth_year: null,
    }))]);
    setPasteText('');
    setPasteOpen(false);
    toast({ title: t('wizAdded', { n: parsed.length }), duration: 2000 });
  };

  const newRows = rows.filter(r => r.kind === 'new');
  const existingRows = rows.filter(r => r.kind === 'existing');
  const missingParent = existingRows.filter(r => !r.parentId).length;
  const toCreateCount = newRows.filter(r => r.first_name.trim()).length;

  /** تجميع العائلات: groupFamilyRows في accountSharing.ts (مختبرة) */
  const groupFamilies = (list: Row[]) => groupFamilyRows(list, knownParents, separated);

  const run = async () => {
    const valid = rows.filter(r => r.first_name.trim());
    const groups = groupFamilies(valid);
    const needParent = Array.from(groups.entries()).filter(([k]) => !k.startsWith('pid:')).length;
    const total = needParent + valid.filter(r => r.kind === 'new').length + valid.filter(r => r.kind === 'existing' && !r.parentId).length;
    setProgress({ done: 0, total });
    setStep('working');
    const tick = () => setProgress(p => ({ ...p, done: p.done + 1 }));
    const result: Family[] = [];
    const phonesToSave: Record<string, string> = {};

    for (const [k, members] of groups.entries()) {
      // ما أُنشئ قبل أي خطأ يبقى ظاهراً ببيانات دخوله، حتى لا يضيع إن فشل طالب في منتصف العائلة
      const done: Row[] = [];
      const fam: Family = {
        key: k, parentName: '', parentUsername: '', parentPassword: null,
        phone: members.find(m => m.phone)?.phone || '', created: false, rows: members,
      };
      try {
        if (k.startsWith('pid:')) {
          const pid = k.slice(4);
          const p = parentsById[pid] || {};
          fam.parentId = pid;
          fam.parentName = p.first_name || members[0].parentName;
          fam.parentUsername = p.username || '';
          fam.parentPassword = p.password_changed ? null : (p.password || null);
        } else {
          const first = members[0];
          const name = members.find(m => m.parentName.trim())?.parentName.trim() || `ولي أمر ${first.first_name} ${first.last_name}`.trim();
          let created: any = null;
          let password = generatePassword();
          let username = '';
          for (let attempt = 0; attempt < 3 && !created; attempt++) {
            username = generateUsername('parent', takenRef.current);
            try {
              const res = await manageUser({
                action: 'create', userType: 'parent',
                userData: { username, password, additionalFields: { first_name: name } },
              });
              created = res?.data;
            } catch (e) {
              if (!isDuplicateError(e) || attempt === 2) throw e;
            }
          }
          tick();
          fam.parentId = created?.id;
          fam.parentName = name;
          fam.parentUsername = created?.username || username;
          fam.parentPassword = password;
          fam.created = true;
        }
        if (fam.parentId && fam.phone) phonesToSave[fam.parentId] = fam.phone;

        // الطلاب
        for (const m of members) {
          if (m.kind === 'new') {
            const sUser = generateUsername('student', takenRef.current);
            const sPass = m.ownAccount ? generatePassword() : longRandom();
            const res = await manageUser({
              action: 'create', userType: 'student',
              userData: {
                username: sUser, password: sPass,
                additionalFields: {
                  first_name: m.first_name.trim(),
                  last_name: m.last_name.trim(),
                  birth_year: Number(m.birth_year || defaultBirthYear),
                  class_name: className,
                  parent_id: fam.parentId || null,
                },
              },
            });
            tick();
            done.push({ ...m, studentId: res?.data?.id, studentUsername: res?.data?.username || sUser, studentPassword: sPass, parentId: fam.parentId });
          } else if (!m.parentId && fam.parentId) {
            await manageUser({
              action: 'update', userType: 'student', recordId: m.studentId, authUserId: m.authUserId,
              userData: { additionalFields: { parent_id: fam.parentId } },
            });
            tick();
            done.push({ ...m, parentId: fam.parentId });
          } else {
            done.push(m);
          }
        }
        fam.rows = done;
      } catch (e: any) {
        console.error('class accounts error', e);
        fam.error = e?.message || t('wizUnknownError');
        const doneKeys = new Set(done.map(d => d.key));
        fam.rows = [...done, ...members.filter(m => !doneKeys.has(m.key) && m.kind === 'existing')];
      }
      result.push(fam);
    }
    savePhones(phonesToSave);
    setFamilies(result);
    setStep('done');
    onDone?.();
    const failed = result.filter(f => f.error).length;
    toast({
      title: failed ? t('wizDoneWithErrors', { n: failed }) : t('wizDone'),
      variant: failed ? 'destructive' : undefined,
    });
  };

  const messageFor = (f: Family) => buildParentMessage({
    origin,
    parentName: '',
    parentUsername: f.parentUsername,
    parentPassword: f.parentPassword,
    children: f.rows.map(r => ({
      name: `${r.first_name} ${r.last_name}`.trim(),
      studentUsername: r.ownAccount ? r.studentUsername : undefined,
      studentPassword: r.ownAccount ? r.studentPassword || undefined : undefined,
    })),
  });

  const copy = async (text: string, label = t('wizCopied')) => {
    try { await navigator.clipboard.writeText(text); toast({ title: label, duration: 1500 }); }
    catch { toast({ title: t('wizCopyFailed'), variant: 'destructive' }); }
  };

  const okFamilies = families.filter(f => f.parentUsername);

  const downloadCsv = () => {
    const lines = [[t('wizColStudent'), t('wizColParent'), t('wizColParentUser'), t('wizColParentPass'), t('wizColPhone'), t('wizColStudentUser'), t('wizColStudentPass')]];
    for (const f of okFamilies) for (const r of f.rows) {
      lines.push([
        `${r.first_name} ${r.last_name}`.trim(), f.parentName, f.parentUsername, f.parentPassword || t('wizPassChangedShort'), f.phone,
        r.ownAccount ? (r.studentUsername || '') : '', r.ownAccount ? (r.studentPassword || '') : '',
      ]);
    }
    const csv = '﻿' + lines.map(l => l.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = t('wizCsvName', { name: className });
    a.click();
  };

  const previewGroups = useMemo(() => {
    const groups = groupFamilies(rows.filter(r => r.first_name.trim()));
    return Array.from(groups.entries());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, knownParents, separated]);
  const familyPreview = previewGroups.filter(([k]) => !k.startsWith('pid:')).length;
  /** المعاينة القابلة للتعديل: العائلات التي فيها صف جديد أو صف بلا ولي أمر */
  const editableGroups = previewGroups.filter(([, rs]) => rs.some(r => !r.parentId));
  const toggleSeparated = (key: string) => setSeparated(prev => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  const RowEditor = (r: Row) => (
    <div key={r.key} className="rounded-2xl border border-border/50 bg-background/50 p-3 space-y-2" data-testid={`row-${r.kind}`}>
      <div className="flex items-center gap-2">
        {r.kind === 'existing' ? (
          <div className="flex-1 font-bold text-base">{r.first_name} {r.last_name}</div>
        ) : (
          <>
            <Input aria-label={t('wizStudentName')} placeholder={t('wizStudentName')} value={r.first_name}
              onChange={e => update(r.key, { first_name: e.target.value })} className="h-11 rounded-xl" />
            <Input aria-label={t('wizFamilyLabel')} placeholder={t('wizFamily')} value={r.last_name}
              onChange={e => update(r.key, { last_name: e.target.value })} className="h-11 rounded-xl" />
            <Button variant="ghost" size="icon" aria-label={t('wizDeleteRow')} onClick={() => setRows(rs => rs.filter(x => x.key !== r.key))}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {r.parentId ? (
          <div className="text-sm text-muted-foreground flex items-center gap-2 px-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            {t('wizParentIs', { name: r.parentName || '—', user: parentsById[r.parentId]?.username || '' })}
          </div>
        ) : (
          <Input aria-label={t('wizParentName')} placeholder={t('wizParentNameHint')} value={r.parentName}
            onChange={e => update(r.key, { parentName: e.target.value })} className="h-11 rounded-xl" />
        )}
        <Input aria-label={t('wizParentPhone')} placeholder={t('wizParentPhoneHint')} value={r.phone} inputMode="tel" dir="ltr"
          onChange={e => updatePhone(r, e.target.value)} className="h-11 rounded-xl text-start" />
      </div>
      <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
        <input type="checkbox" className="w-4 h-4" checked={r.ownAccount} onChange={e => update(r.key, { ownAccount: e.target.checked })} />
        {r.kind === 'new' ? t('wizOwnAccountNew') : t('wizOwnAccountExisting')}
      </label>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={o => { if (!o && step !== 'working') onClose(); }}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Users className="w-6 h-6 text-primary" />
            {t('wizTitle')}
          </DialogTitle>
          <DialogDescription>
            {t('wizDesc')}
          </DialogDescription>
        </DialogHeader>

        {step === 'edit' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-sm font-semibold">{t('wizClass')}</span>
                <select aria-label={t('wizClass')} value={className} onChange={e => setClassName(e.target.value)}
                  className="w-full h-11 rounded-xl border border-border bg-background px-3">
                  {classes.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-sm font-semibold">{t('wizBirthYear')}</span>
                <Input type="number" value={defaultBirthYear} onChange={e => setDefaultBirthYear(Number(e.target.value))} className="h-11 rounded-xl" />
              </label>
            </div>

            {loadingClass ? (
              <div className="flex justify-center py-6"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
              <>
                {existingRows.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="font-bold">
                      {t('wizClassStudents', { n: existingRows.length })}
                      {missingParent > 0 && <span className="text-warning text-sm font-semibold"> · {t('wizWithoutParent', { n: missingParent })}</span>}
                    </h3>
                    {existingRows.map(RowEditor)}
                  </section>
                )}

                <section className="space-y-2">
                  <h3 className="font-bold">{t('wizNewStudents', { n: newRows.length })}</h3>
                  {newRows.map(RowEditor)}
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={addRow} className="rounded-xl"><Plus className="w-4 h-4 me-1" />{t('wizNewStudent')}</Button>
                    <Button variant="outline" onClick={() => setPasteOpen(v => !v)} className="rounded-xl"><ClipboardPaste className="w-4 h-4 me-1" />{t('wizPasteList')}</Button>
                  </div>
                  {pasteOpen && (
                    <div className="space-y-2 rounded-2xl border border-dashed border-border p-3">
                      <p className="text-sm text-muted-foreground">
                        {t('wizPasteHelp')}<br />
                        <span className="font-mono">{t('wizPasteExample')}</span>
                      </p>
                      <textarea aria-label={t('wizList')} value={pasteText} onChange={e => setPasteText(e.target.value)} rows={6}
                        className="w-full rounded-xl border border-border bg-background p-3 text-sm" />
                      <Button onClick={applyPaste} className="rounded-xl">{t('wizAddToList')}</Button>
                    </div>
                  )}
                </section>
              </>
            )}

            {!loadingClass && editableGroups.length > 0 && (
              <section className="space-y-2" data-testid="family-preview">
                <h3 className="font-bold">{t('wizPreviewTitle', { n: editableGroups.length })}</h3>
                <p className="text-sm text-muted-foreground">
                  {t('wizPreviewHint')}
                </p>
                {editableGroups.map(([k, rs]) => {
                  const pid = k.startsWith('pid:') ? k.slice(4) : '';
                  const existing = pid ? parentsById[pid] : null;
                  const title = existing?.first_name || rs.find(r => r.parentName.trim())?.parentName || t('wizParentOf', { name: rs[0].first_name });
                  return (
                    <div key={k} className="rounded-card border border-border bg-surface-2 p-3" data-testid="preview-family">
                      <div className="flex flex-wrap items-center gap-2 font-bold">
                        <span>{title}</span>
                        {existing ? (
                          <span className="text-xs font-semibold text-success" data-testid="preview-existing">{t('wizExistingAccount', { user: existing.username })}</span>
                        ) : (
                          <span className="text-xs font-semibold text-primary">{t('wizNewAccount')}</span>
                        )}
                      </div>
                      <ul className="mt-2 space-y-1">
                        {rs.map(r => (
                          <li key={r.key} className="flex items-center justify-between gap-2 text-sm">
                            <span>{r.first_name} {r.last_name}</span>
                            {!r.parentId && rs.length > 1 && (
                              <Button variant="ghost" size="sm" className="h-9 rounded-xl" onClick={() => toggleSeparated(r.key)}>{t('wizNotTheirs')}</Button>
                            )}
                            {separated.has(r.key) && (
                              <Button variant="ghost" size="sm" className="h-9 rounded-xl" onClick={() => toggleSeparated(r.key)}>{t('wizBackToSiblings')}</Button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </section>
            )}

            <div className="sticky bottom-0 bg-background/95 pt-3 border-t border-border space-y-2">
              <p className="text-sm text-muted-foreground">
                {t('wizWillCreate', { parents: familyPreview, students: toCreateCount })}
                {missingParent > 0 ? t('wizWillLink', { n: missingParent }) : ''}{t('wizThenMessages')}
              </p>
              <Button onClick={run} disabled={loadingClass || !className} className="w-full h-12 rounded-xl text-base font-bold">
                {t('wizCreate')}
              </Button>
            </div>
          </div>
        )}

        {step === 'working' && (
          <div className="py-10 text-center space-y-3" role="status">
            <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto" />
            <p className="text-lg">{t('wizWorking', { done: progress.done, total: progress.total })}</p>
            <p className="text-sm text-muted-foreground">{t('wizDontClose')}</p>
          </div>
        )}

        {step === 'done' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="rounded-xl" onClick={() => copy(okFamilies.map(messageFor).join('\n\n— — —\n\n'), t('wizAllCopied'))}>
                <Copy className="w-4 h-4 me-1" />{t('wizCopyAll')}
              </Button>
              <Button variant="outline" className="rounded-xl" onClick={downloadCsv}>
                <Download className="w-4 h-4 me-1" />{t('wizCsv')}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">{t('wizSaveTable')}</p>
            {families.map(f => {
              const msg = f.error && !f.parentUsername ? '' : messageFor(f);
              return (
                <div key={f.key} className="rounded-2xl border border-border/50 p-4 space-y-3" data-testid="family-result">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-lg">{f.parentName || t('wizParent')} {f.created && <span className="text-xs text-success font-semibold">{t('wizNew')}</span>}</div>
                      <div className="text-sm text-muted-foreground">{f.rows.map(r => r.first_name).join(t('wizNameSep'))}</div>
                    </div>
                    {f.parentUsername && <span className="font-mono text-sm bg-muted rounded-lg px-2 py-1">{f.parentUsername}</span>}
                  </div>
                  {f.error && (
                    <p className="text-sm text-danger flex items-center gap-2" data-testid="family-error"><AlertTriangle className="w-4 h-4" />{f.error}</p>
                  )}
                  {!msg ? null : (
                    <>
                      <textarea readOnly value={msg} rows={6} aria-label={t('wizMessageFor', { name: f.parentName })}
                        className="w-full rounded-xl border border-border bg-muted/40 p-3 text-sm leading-relaxed" />
                      {!f.parentPassword && (
                        <p className="text-xs text-muted-foreground">{t('wizPassChanged')}</p>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <Button className="rounded-xl bg-[#25D366] hover:bg-[#1ebe5a] text-white font-bold"
                          onClick={() => window.open(f.phone && normalizePhone(f.phone) ? whatsappLink(f.phone, msg) : `https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank')}>
                          <MessageCircle className="w-4 h-4 me-1" />{t('wizWhatsapp')}
                        </Button>
                        <Button variant="outline" className="rounded-xl" onClick={() => copy(msg)}>
                          <Copy className="w-4 h-4 me-1" />{t('wizCopy')}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
            <Button variant="secondary" className="w-full rounded-xl" onClick={onClose}>{t('wizClose')}</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ClassAccountsWizard;
