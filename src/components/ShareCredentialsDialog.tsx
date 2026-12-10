import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Copy, Loader2, MessageCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { loginLink } from '@/utils/accountSharing';

/**
 * رسالة جاهزة فيها رابط الدخول واسم المستخدم وكلمة المرور، تُرسل لولي الأمر على واتساب بضغطة.
 * - الطالب الصغير: بيانات ولي الأمر فقط.
 * - الطالب الكبير (له حساب خاص): بيانات ولي الأمر وبيانات الطالب.
 */

export interface ShareTarget {
  studentId: string;
  /** كلمات المرور المعروفة لحظة الإنشاء (لا تُقرأ من قاعدة البيانات) */
  knownStudentPassword?: string;
  knownParentPassword?: string;
}

interface Props {
  target: ShareTarget | null;
  onClose: () => void;
}

interface Creds {
  studentName: string;
  studentUsername: string;
  studentPassword: string | null;
  studentChanged: boolean;
  ownAccount: boolean;
  parentName: string;
  parentUsername: string;
  parentPassword: string | null;
  parentChanged: boolean;
  hasParent: boolean;
}

/** الطالب الذي عمره 10 سنوات أو أكثر يُعطى حساباً خاصاً افتراضياً */
export const OWN_ACCOUNT_MIN_AGE = 10;
export const studentAge = (birthYear: number | string | null | undefined) =>
  birthYear ? new Date().getFullYear() - Number(birthYear) : null;

const ShareCredentialsDialog: React.FC<Props> = ({ target, onClose }) => {
  const { toast } = useToast();
  const [creds, setCreds] = useState<Creds | null>(null);
  const [loading, setLoading] = useState(false);
  const [includeStudent, setIncludeStudent] = useState(false);

  useEffect(() => {
    if (!target) {
      setCreds(null);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const { data: st, error } = await supabase
          .from('students')
          .select('first_name, last_name, username, password, password_changed, birth_year, parent_id')
          .eq('id', target.studentId)
          .single();
        if (error) throw error;
        let parent: any = null;
        if (st.parent_id) {
          const { data } = await supabase
            .from('parents')
            .select('first_name, username, password, password_changed')
            .eq('id', st.parent_id)
            .single();
          parent = data;
        }
        const age = studentAge(st.birth_year);
        const ownAccount = age !== null && age >= OWN_ACCOUNT_MIN_AGE;
        setIncludeStudent(ownAccount || !parent);
        setCreds({
          studentName: `${st.first_name || ''} ${st.last_name || ''}`.trim() || st.username,
          studentUsername: st.username,
          studentPassword: target.knownStudentPassword || (st.password_changed ? null : st.password || null),
          studentChanged: !target.knownStudentPassword && !!st.password_changed,
          ownAccount,
          parentName: parent?.first_name || '',
          parentUsername: parent?.username || '',
          parentPassword: target.knownParentPassword || (parent?.password_changed ? null : parent?.password || null),
          parentChanged: !target.knownParentPassword && !!parent?.password_changed,
          hasParent: !!parent,
        });
      } catch (e: any) {
        toast({ title: 'خطأ', description: e?.message || 'تعذر جلب بيانات الدخول', variant: 'destructive' });
        onClose();
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.studentId]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://nur-rahman.com';

  const buildMessage = (c: Creds) => {
    const lines: string[] = [];
    lines.push('السلام عليكم ورحمة الله وبركاته');
    lines.push(`هذه بيانات الدخول لمتابعة ${c.studentName} في مؤسسة نور الرحمن:`);
    if (c.hasParent) {
      lines.push('');
      lines.push('حساب ولي الأمر (ترى منه تقرير كل أبنائك):');
      lines.push(`الرابط: ${loginLink(origin, 'parent', c.parentUsername)}`);
      lines.push(`اسم المستخدم: ${c.parentUsername}`);
      lines.push(
        c.parentPassword
          ? `كلمة المرور: ${c.parentPassword}`
          : 'كلمة المرور: التي اخترتها سابقاً (إن نسيتها نعيد تعيينها لك)',
      );
    }
    if (includeStudent) {
      lines.push('');
      lines.push(`حساب الطالب ${c.studentName}:`);
      lines.push(`الرابط: ${loginLink(origin, 'student', c.studentUsername)}`);
      lines.push(`اسم المستخدم: ${c.studentUsername}`);
      lines.push(
        c.studentPassword
          ? `كلمة المرور: ${c.studentPassword}`
          : 'كلمة المرور: التي اختارها الطالب سابقاً',
      );
    }
    lines.push('');
    lines.push('اضغط الرابط، ثم اكتب كلمة المرور، واختر "تذكرني" حتى لا تحتاجها مرة أخرى.');
    lines.push('بعد الدخول يظهر لك مباشرة: آخر حصة، ما سمّعه، الواجب، والنقاط.');
    return lines.join('\n');
  };

  const message = creds ? buildMessage(creds) : '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast({ title: 'تم نسخ الرسالة', duration: 2000 });
    } catch {
      toast({ title: 'تعذر النسخ، انسخ النص يدوياً', variant: 'destructive' });
    }
  };

  return (
    <Dialog open={!!target} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-center">مشاركة بيانات الدخول</DialogTitle>
        </DialogHeader>
        {loading || !creds ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-4">
            {!creds.hasParent && (
              <p className="text-sm rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 p-3">
                هذا الطالب غير مربوط بولي أمر. اربطه بولي أمر من "تعديل" ليتمكن ولي الأمر من متابعته.
              </p>
            )}
            {creds.hasParent && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={includeStudent}
                  onChange={e => setIncludeStudent(e.target.checked)}
                  className="w-4 h-4"
                />
                إرسال حساب الطالب أيضاً {creds.ownAccount ? '(طالب كبير)' : '(غير ضروري للأطفال الصغار)'}
              </label>
            )}
            {(creds.parentChanged || (includeStudent && creds.studentChanged)) && (
              <p className="text-xs text-muted-foreground">
                كلمة المرور غيّرها صاحب الحساب بنفسه، فلا تظهر هنا. إن نسيها استخدم زر إعادة تعيين كلمة المرور.
              </p>
            )}
            <textarea
              readOnly
              value={message}
              rows={12}
              className="w-full p-3 text-sm bg-muted/40 border border-border rounded-xl font-mono leading-relaxed"
            />
            <div className="grid grid-cols-2 gap-3">
              <Button
                className="h-11 rounded-xl bg-[#25D366] hover:bg-[#1ebe5a] text-white font-bold"
                onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank')}
              >
                <MessageCircle className="w-4 h-4 me-2" />
                إرسال على واتساب
              </Button>
              <Button variant="outline" className="h-11 rounded-xl font-bold" onClick={copy}>
                <Copy className="w-4 h-4 me-2" />
                نسخ الرسالة
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ShareCredentialsDialog;
