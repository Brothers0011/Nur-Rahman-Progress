/**
 * إعدادات الحلقة (المعايير ودرجاتها، ونقاط التقديرات، والأتمتة) من خارج شاشة الحلقة.
 * يفتحها المعلم من صفحة "إدارة الحلقات" بزر بجانب كل حلقة (طلب المعلم، 2026-12-10)،
 * وهي النافذة نفسها التي في الحلقة (⋮ ← إعدادات الحلقة)، وتحفظ في المكان نفسه (القاعدة إن كانت جاهزة، وإلا الجهاز)، فتظهر في الحلقة حين تُفتح.
 */
import { useEffect, useState } from 'react';
import { HalaqaSettings } from './HalaqaSettings';
import { defaultCriteria } from './criteria';
import { deviceSettings, loadClassSettings, saveClassSettings, type HalaqaClassSettings, type SettingsSource } from './classSettings';

interface Props {
  className: string;
  onClose: () => void;
}

export const ClassSettingsDialog = ({ className, onClose }: Props) => {
  // تبدأ من نسخة الجهاز فوراً، ثم تُستبدل بما في القاعدة إن وُجد (classSettings.ts)
  const [s, setS] = useState<HalaqaClassSettings>(() => deviceSettings(className));
  const [source, setSource] = useState<SettingsSource>('device');
  useEffect(() => {
    let alive = true;
    loadClassSettings(className).then(r => {
      if (!alive) return;
      setS(r.settings);
      setSource(r.source);
    });
    return () => {
      alive = false;
    };
  }, [className]);
  const update = (patch: Partial<HalaqaClassSettings>) => {
    const next = { ...s, ...patch };
    setS(next);
    saveClassSettings(className, next).then(setSource);
  };

  return (
    <HalaqaSettings
      open
      onOpenChange={open => !open && onClose()}
      className={className}
      automation={s.automation}
      onAutomation={automation => update({ automation })}
      pointsMap={s.pointsMap}
      onPointsMap={pointsMap => update({ pointsMap })}
      criteria={s.criteria}
      onCriteria={criteria => update({ criteria })}
      defaults={() => defaultCriteria()}
      source={source}
    />
  );
};

export default ClassSettingsDialog;
