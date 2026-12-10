/* eslint-disable @typescript-eslint/no-explicit-any -- user من useAuth بلا نوع ثابت بعد */
import * as React from 'react';
import { AtSign, CalendarDays, GraduationCap, Hash, KeyRound, School, UserRound } from 'lucide-react';
import { ErrorState } from '@/components/app';
import { useToast } from '@/hooks/use-toast';
import { useFormat, useT } from '@/hooks/useLanguage';
import { fetchParent, updateChildPassword, updateOwnPassword, type ChildRow } from './api';
import { InfoRow, PasswordDialog, SettingsFrame, SettingsSection } from './parts';
import { ageOf } from './StudentSettings';

const fullName = (c: ChildRow) => `${c.first_name || ''} ${c.last_name || ''}`.trim();

export const ParentSettings = ({ user, onBack }: { user: any; onBack: () => void }) => {
  const t = useT();
  const fmt = useFormat();
  const { toast } = useToast();
  const [data, setData] = React.useState<{ name: string; username: string; children: ChildRow[] } | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [ownOpen, setOwnOpen] = React.useState(false);
  const [child, setChild] = React.useState<ChildRow | null>(null);

  const load = React.useCallback(async () => {
    setFailed(false);
    try {
      setData(await fetchParent(user.id));
    } catch (err) {
      console.error('settings: parent', err);
      setFailed(true);
    }
  }, [user.id]);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <SettingsFrame description={t('manageYourAccountAndChildren')} onBack={onBack}>
      {failed && <ErrorState title={t('setLoadError')} onRetry={load} />}

      <SettingsSection title={t('parentInformation')} icon={UserRound} testId="settings-account">
        <InfoRow icon={UserRound} label={t('name')} value={data?.name ?? user.name} />
        <InfoRow icon={AtSign} label={t('username')} value={<span dir="ltr">{data?.username ?? user.username}</span>} />
        <InfoRow icon={KeyRound} label={t('uPassword')} value="••••••••" action={{ label: t('edit'), onClick: () => setOwnOpen(true), testId: 'settings-edit-password' }} />
      </SettingsSection>

      {(data?.children || []).map(c => {
        const age = ageOf(c.birth_year);
        return (
          <SettingsSection key={c.id} title={fullName(c)} icon={GraduationCap} testId="settings-child">
            <InfoRow icon={School} label={t('classLabel')} value={c.class_name} />
            <InfoRow icon={AtSign} label={t('username')} value={c.username ? <span dir="ltr">{c.username}</span> : null} />
            <InfoRow icon={Hash} label={t('studentNumberLabel')} value={c.student_number != null ? fmt.number(c.student_number) : null} />
            <InfoRow icon={CalendarDays} label={t('ageLabel')} value={age != null ? t('setAgeYears', { n: age }) : null} />
            {c.auth_user_id ? (
              <InfoRow
                icon={KeyRound}
                label={t('setChildPassword', { name: c.first_name || fullName(c) })}
                value="••••••••"
                action={{ label: t('edit'), onClick: () => setChild(c), testId: 'settings-child-password' }}
              />
            ) : (
              <InfoRow icon={KeyRound} label={t('uPassword')} value={t('setChildNoAccount')} />
            )}
          </SettingsSection>
        );
      })}

      <PasswordDialog
        open={ownOpen}
        onOpenChange={setOwnOpen}
        title={t('changePasswordLabel')}
        icon={KeyRound}
        onSubmit={async pw => {
          await updateOwnPassword('parent', user.id, pw);
          toast({ title: t('passwordUpdatedSuccessfully') });
        }}
      />

      <PasswordDialog
        open={!!child}
        onOpenChange={o => !o && setChild(null)}
        title={child ? t('setChildPassword', { name: child.first_name || fullName(child) }) : ''}
        icon={KeyRound}
        onSubmit={async pw => {
          if (!child?.auth_user_id) return;
          await updateChildPassword(child.auth_user_id, pw);
          toast({ title: t('setChildPasswordDone', { name: child.first_name || fullName(child) }) });
        }}
      />
    </SettingsFrame>
  );
};
