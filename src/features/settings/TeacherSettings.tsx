/* eslint-disable @typescript-eslint/no-explicit-any -- user من useAuth بلا نوع ثابت بعد */
import * as React from 'react';
import { BookOpen, KeyRound, UserRound, AtSign } from 'lucide-react';
import { Chip, ErrorState } from '@/components/app';
import { useToast } from '@/hooks/use-toast';
import { useT } from '@/hooks/useLanguage';
import { fetchTeacher, updateOwnPassword, updateTeacherName, updateTeacherUsername } from './api';
import { InfoRow, PasswordDialog, SettingsFrame, SettingsSection, TextFieldDialog } from './parts';

type Dialog = 'name' | 'username' | 'password' | null;

export const TeacherSettings = ({ user, onBack }: { user: any; onBack: () => void }) => {
  const t = useT();
  const { toast } = useToast();
  const [data, setData] = React.useState<{ name: string; username: string; classes: string[] } | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [dialog, setDialog] = React.useState<Dialog>(null);

  const load = React.useCallback(async () => {
    setFailed(false);
    try {
      setData(await fetchTeacher(user.id));
    } catch (err) {
      console.error('settings: teacher', err);
      setFailed(true);
    }
  }, [user.id]);

  React.useEffect(() => {
    load();
  }, [load]);

  const name = data?.name ?? user.name ?? '';
  const username = data?.username ?? user.username ?? '';
  const close = (o: boolean) => !o && setDialog(null);

  return (
    <SettingsFrame description={t('settingsDescription')} onBack={onBack}>
      {failed && <ErrorState title={t('setLoadError')} onRetry={load} />}

      <SettingsSection title={t('setYourAccount')} icon={UserRound} testId="settings-account">
        <InfoRow icon={UserRound} label={t('name')} value={name} action={{ label: t('edit'), onClick: () => setDialog('name'), testId: 'settings-edit-name' }} />
        <InfoRow icon={AtSign} label={t('username')} value={<span dir="ltr">{username}</span>} action={{ label: t('edit'), onClick: () => setDialog('username') }} />
        <InfoRow icon={KeyRound} label={t('uPassword')} value="••••••••" action={{ label: t('edit'), onClick: () => setDialog('password'), testId: 'settings-edit-password' }} />
      </SettingsSection>

      <SettingsSection title={t('setMyClasses')} icon={BookOpen} testId="settings-classes">
        <div className="py-3">
          {data && data.classes.length === 0 ? (
            <p className="text-body text-muted-foreground">{t('setNoClasses')}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {(data?.classes || []).map(c => (
                <Chip key={c} tone="primary" size="md">
                  {c}
                </Chip>
              ))}
            </div>
          )}
          <p className="mt-3 text-label font-medium text-muted-foreground">{t('setClassesByAdmin')}</p>
        </div>
      </SettingsSection>

      <TextFieldDialog
        open={dialog === 'name'}
        onOpenChange={close}
        title={t('setEditName')}
        icon={UserRound}
        label={t('name')}
        initial={name}
        onSubmit={async value => {
          if (!value) return t('validNameError');
          try {
            await updateTeacherName(user.id, value);
          } catch (err: any) {
            return `${t('error')}: ${err?.message || ''}`;
          }
          user.name = value;
          setData(d => (d ? { ...d, name: value } : d));
          toast({ title: t('nameUpdatedSuccessfully') });
        }}
      />

      <TextFieldDialog
        open={dialog === 'username'}
        onOpenChange={close}
        title={t('setEditUsername')}
        icon={AtSign}
        label={t('username')}
        initial={username}
        uppercase
        note={t('usernameUpdateNote')}
        onSubmit={async raw => {
          const value = raw.toUpperCase();
          if (!value) return t('validUsernameError');
          if (value === username) return t('usernameSameAsCurrent');
          try {
            if ((await updateTeacherUsername(user.id, username, value)) === 'taken') return t('usernameTaken');
          } catch (err: any) {
            return `${t('error')}: ${err?.message || ''}`;
          }
          user.username = value;
          setData(d => (d ? { ...d, username: value } : d));
          toast({ title: t('usernameUpdatedSuccessfully') });
        }}
      />

      <PasswordDialog
        open={dialog === 'password'}
        onOpenChange={close}
        title={t('changePasswordLabel')}
        icon={KeyRound}
        onSubmit={async pw => {
          await updateOwnPassword('teacher', user.id, pw);
          toast({ title: t('passwordUpdatedSuccessfully') });
        }}
      />
    </SettingsFrame>
  );
};
