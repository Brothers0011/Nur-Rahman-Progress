/* eslint-disable @typescript-eslint/no-explicit-any -- user من useAuth بلا نوع ثابت بعد (يُضبط مع م0/م5) */
/**
 * صفحة الإعدادات (?section=settings): صفحة لكل دور بدل ملف واحد من 1700 سطر (م8).
 * المعلم: الاسم واسم المستخدم وكلمة المرور، وحلقاته للعرض فقط (يسندها المدير، ق13).
 * الطالب: بياناته للعرض وكلمة المرور. ولي الأمر: حسابه، وكل ابن في لوحته مع كلمة مروره.
 */
import * as React from 'react';
import { Settings } from 'lucide-react';
import { EmptyState } from '@/components/app';
import { useT } from '@/hooks/useLanguage';
import { SettingsFrame } from './parts';
import { TeacherSettings } from './TeacherSettings';
import { StudentSettings } from './StudentSettings';
import { ParentSettings } from './ParentSettings';

interface Props {
  user: any;
  onBack: () => void;
}

const SettingsPage = ({ user, onBack }: Props) => {
  const t = useT();
  if (user?.type === 'teacher') return <TeacherSettings user={user} onBack={onBack} />;
  if (user?.type === 'student') return <StudentSettings user={user} onBack={onBack} />;
  if (user?.type === 'parent') return <ParentSettings user={user} onBack={onBack} />;
  return (
    <SettingsFrame description={t('settingsDescription')} onBack={onBack}>
      <EmptyState icon={Settings} title={t('noSettingsAvailable')} />
    </SettingsFrame>
  );
};

export default SettingsPage;
