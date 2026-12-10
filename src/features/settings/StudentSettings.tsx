/* eslint-disable @typescript-eslint/no-explicit-any -- user من useAuth بلا نوع ثابت بعد */
import * as React from 'react';
import { AtSign, CalendarDays, Hash, KeyRound, School, UserRound } from 'lucide-react';
import { ErrorState } from '@/components/app';
import { useToast } from '@/hooks/use-toast';
import { useFormat, useT } from '@/hooks/useLanguage';
import { fetchStudent, updateOwnPassword, type ChildRow } from './api';
import { InfoRow, PasswordDialog, SettingsFrame, SettingsSection } from './parts';

/** العمر من سنة الميلاد، أو لا شيء */
export const ageOf = (birthYear: number | null | undefined) => (birthYear ? new Date().getFullYear() - birthYear : null);

export const StudentSettings = ({ user, onBack }: { user: any; onBack: () => void }) => {
  const t = useT();
  const fmt = useFormat();
  const { toast } = useToast();
  const [s, setS] = React.useState<ChildRow | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  const load = React.useCallback(async () => {
    setFailed(false);
    try {
      setS(await fetchStudent(user.id));
    } catch (err) {
      console.error('settings: student', err);
      setFailed(true);
    }
  }, [user.id]);

  React.useEffect(() => {
    load();
  }, [load]);

  const age = ageOf(s?.birth_year);

  return (
    <SettingsFrame description={t('viewYourAccountInfo')} onBack={onBack}>
      {failed && <ErrorState title={t('setLoadError')} onRetry={load} />}
      <SettingsSection title={t('setYourAccount')} icon={UserRound} testId="settings-account">
        <InfoRow icon={UserRound} label={t('fullNameLabel')} value={s ? `${s.first_name || ''} ${s.last_name || ''}`.trim() : user.name} />
        <InfoRow icon={School} label={t('classLabel')} value={s?.class_name} />
        <InfoRow icon={AtSign} label={t('username')} value={<span dir="ltr">{s?.username || user.username}</span>} />
        <InfoRow icon={Hash} label={t('studentNumberLabel')} value={s?.student_number != null ? fmt.number(s.student_number) : null} />
        <InfoRow icon={CalendarDays} label={t('ageLabel')} value={age != null ? t('setAgeYears', { n: age }) : null} />
        <InfoRow icon={KeyRound} label={t('uPassword')} value="••••••••" action={{ label: t('edit'), onClick: () => setOpen(true), testId: 'settings-edit-password' }} />
      </SettingsSection>

      <PasswordDialog
        open={open}
        onOpenChange={setOpen}
        title={t('changePasswordLabel')}
        icon={KeyRound}
        onSubmit={async pw => {
          await updateOwnPassword('student', user.id, pw);
          toast({ title: t('passwordUpdatedSuccessfully') });
        }}
      />
    </SettingsFrame>
  );
};
