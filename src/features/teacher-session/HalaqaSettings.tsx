/**
 * إعدادات الحلقة (نافذة من زر "المزيد"): مفاتيح الأتمتة، ونقاط كل تقدير، ومعايير هذه الحلقة.
 *
 * المعايير قابلة للتعديل كلها (طلب المعلم 2026-12-09: "automated, efficient and customizable"):
 * اسم المعيار، وظهوره، وهل يُعطى للحاضر تلقائياً، ودرجاته بأسمائها ونقاطها، وإضافة معيار أو حذفه.
 * تُحفظ في القاعدة (class_settings) إن طبّق المسؤول 0002 و0013، وإلا على جهاز المعلم (classSettings.ts).
 * سطر صغير أعلى النافذة يقول أين حُفظت، حتى يعرف المعلم هل يراها المساعد.
 */
import { useState } from 'react';
import { ChevronDown, Cloud, ListChecks, Plus, RotateCcw, Smartphone, Sparkles, Star, Trash2, X } from 'lucide-react';
import { AppDialog, Segmented, useConfirm } from '@/components/app';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { gradeLabel } from '@/components/app/gradeLabel';
import { GRADES } from '@/lib/grades';
import { useLanguage, useT } from '@/hooks/useLanguage';
import {
  MAX_CRITERIA,
  MAX_LEVELS,
  MAX_NAME,
  MIN_LEVELS,
  criteriaWarnings,
  isBuiltin,
  newCriterion,
  newLevel,
  topLevelOf,
  type CriterionDef,
  type HalaqaAutomation,
  type LevelDef,
} from './criteria';
import { CRITERION_LABEL_KEY, LEVEL_LABEL_KEY, criterionLabel, levelLabel } from './criteriaLabels';
import { inputCls } from './EntryFields';
import type { Mark } from './model';
import { flushClassSettings, type SettingsSource } from './classSettings';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className: string;
  automation: HalaqaAutomation;
  onAutomation: (next: HalaqaAutomation) => void;
  pointsMap: Record<Mark, number>;
  onPointsMap: (next: Record<Mark, number>) => void;
  criteria: CriterionDef[];
  onCriteria: (next: CriterionDef[]) => void;
  /** المعايير الافتراضية لزر "رجوع إلى الافتراضي" */
  defaults: () => CriterionDef[];
  /** أين تُحفظ: في الموقع لكل الأجهزة، أو على هذا الجهاز فقط */
  source?: SettingsSource;
}

const num = (v: string) => Math.max(0, parseInt(v) || 0);

export const HalaqaSettings = ({ open, onOpenChange, className, automation, onAutomation, pointsMap, onPointsMap, criteria, onCriteria, defaults, source }: Props) => {
  const t = useT();
  const { t: tAny } = useLanguage();
  const [confirm, confirmDialog] = useConfirm();
  const row = 'flex min-h-11 cursor-pointer items-center justify-between gap-3 text-body';
  const autoRow = 'flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-control border border-border/70 bg-surface-2 px-3 py-2 text-body';
  const warnings = criteriaWarnings(criteria);
  // ثلاثة أقسام واضحة بدل صفحة طويلة واحدة، ومعيار واحد مفتوح للتعديل في كل مرة
  const [tab, setTab] = useState<'auto' | 'points' | 'criteria'>('auto');
  const [openId, setOpenId] = useState<string | null>(null);

  const patch = (id: string, change: Partial<CriterionDef>) => onCriteria(criteria.map(c => (c.id === id ? { ...c, ...change } : c)));
  const patchLevel = (c: CriterionDef, levelId: string, change: Partial<LevelDef>) =>
    patch(c.id, { levels: c.levels.map(l => (l.id === levelId ? { ...l, ...change } : l)) });

  /** الاسم المكتوب. إن طابق الاسم المترجم لمعيار افتراضي لا يُحفظ، فيبقى باسمه القديم في القاعدة */
  const setName = (c: CriterionDef, value: string) => {
    const name = value.slice(0, MAX_NAME);
    const builtinName = isBuiltin(c.id) ? t(CRITERION_LABEL_KEY[c.id]) : null;
    patch(c.id, { name: builtinName && name.trim() === builtinName ? undefined : name });
  };
  const setLevelLabel = (c: CriterionDef, l: LevelDef, value: string) => {
    const label = value.slice(0, MAX_NAME);
    const builtinLabel = l.id in LEVEL_LABEL_KEY ? t(LEVEL_LABEL_KEY[l.id as keyof typeof LEVEL_LABEL_KEY]) : null;
    patchLevel(c, l.id, { label: builtinLabel && label.trim() === builtinLabel ? undefined : label });
  };

  const reset = async () => {
    if (!(await confirm({ title: t('critResetConfirm'), confirmLabel: t('critReset') }))) return;
    onCriteria(defaults());
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={o => {
        if (!o) flushClassSettings();
        onOpenChange(o);
      }}
      title={t('halaqaSettings')}
      description={
        <span className="inline-flex items-center gap-1.5" data-testid="settings-source" data-source={source}>
          {className}
          {source && (
            <span title={source === 'db' ? t('settingsSavedSite') : t('settingsSavedDevice')} className={source === 'db' ? 'text-primary' : 'text-muted-foreground'}>
              {source === 'db' ? <Cloud className="h-4 w-4" aria-label={t('settingsSavedSite')} /> : <Smartphone className="h-4 w-4" aria-label={t('settingsSavedDevice')} />}
            </span>
          )}
        </span>
      }
      size="lg"
      footer={
        <Button className="h-11 sm:min-w-32" onClick={() => {
          flushClassSettings();
          onOpenChange(false);
        }}>
          {t('settingsDone')}
        </Button>
      }
    >
      <div className="min-h-[min(420px,60dvh)] space-y-4" data-testid="halaqa-settings">
        <div className="sticky top-0 z-10 -mx-1 bg-card px-1 pb-1">
          <Segmented
            fullWidth
            label={t('halaqaSettings')}
            value={tab}
            onChange={setTab}
            options={[
              { value: 'auto', label: t('settingsTabAuto'), icon: Sparkles },
              { value: 'points', label: t('settingsTabPoints'), icon: Star },
              { value: 'criteria', label: t('settingsTabCriteria'), icon: ListChecks },
            ]}
          />
        </div>

        {tab === 'auto' && (
        <section className="space-y-2">
          <label className={autoRow}>
            <span>{t('autoHomework')}</span>
            <Switch checked={automation.autoHomework} onCheckedChange={v => onAutomation({ ...automation, autoHomework: v })} />
          </label>
          <label className={autoRow}>
            <span>{t('autoNext')}</span>
            <Switch checked={automation.autoNext} onCheckedChange={v => onAutomation({ ...automation, autoNext: v })} />
          </label>
          <label className={autoRow}>
            <span>{t('autoIndividualPoints')}</span>
            <Switch
              data-testid="individual-points-switch"
              checked={automation.individualPoints}
              onCheckedChange={v => onAutomation({ ...automation, individualPoints: v })}
            />
          </label>
        </section>
        )}

        {tab === 'points' && (
        <section className="space-y-3">
          <p className="rounded-control bg-primary/5 px-3 py-2 text-meta text-muted-foreground">{t('pointsPerMark')}</p>
          <div className="grid grid-cols-5 gap-2">
            {GRADES.map(g => (
              <label key={g.key} className="flex flex-col items-center gap-1.5 rounded-control border border-border/70 bg-surface-2 p-2 text-center text-meta font-semibold">
                <span className="max-w-full truncate">{gradeLabel(tAny, g)}</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  className={cn(inputCls, 'bg-background px-1 text-center')}
                  value={pointsMap[g.stored] ?? 0}
                  onChange={ev => onPointsMap({ ...pointsMap, [g.stored]: num(ev.target.value) })}
                />
              </label>
            ))}
          </div>
        </section>
        )}

        {tab === 'criteria' && (
        <section className="space-y-2" data-testid="criteria-settings">
          {criteria.map(c => {
            const label = criterionLabel(t, c);
            const warn = warnings.filter(w => w.id === c.id);
            const isOpen = openId === c.id;
            return (
              <div
                key={c.id}
                data-testid="criterion-card"
                className={cn('overflow-hidden rounded-control border', isOpen ? 'border-primary/40 bg-surface-2' : 'border-border/70 bg-surface-2', !c.enabled && !isOpen && 'opacity-70')}
              >
                {/* سطر الملخص: الاسم وحالته بنظرة، والضغط يفتح التعديل */}
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : c.id)}
                  aria-expanded={isOpen}
                  className="flex min-h-14 w-full items-center gap-2 px-3 text-start transition-colors hover:bg-muted/50"
                >
                  <span className="min-w-0 flex-1 truncate text-body font-semibold">{label}</span>
                  {!c.enabled ? (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-meta text-muted-foreground">{t('critHiddenBadge')}</span>
                  ) : (
                    <>
                      {c.auto && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-meta font-semibold text-primary">{t('critAutoBadge')}</span>}
                      <span className="text-meta text-muted-foreground">{t('critLevelsCount', { n: c.levels.length })}</span>
                    </>
                  )}
                  {warn.length > 0 && <span className="h-2 w-2 rounded-full bg-danger" aria-hidden />}
                  <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200', isOpen && 'rotate-180')} aria-hidden />
                </button>
                {isOpen && (
                <div className="space-y-2 border-t border-border/70 p-3">
                <div className="flex items-center gap-2">
                  <label className="min-w-0 flex-1 space-y-1">
                    <span className="block text-meta text-muted-foreground">{t('critName')}</span>
                    <input
                      aria-label={t('critName')}
                      className={cn(inputCls, 'bg-background font-semibold')}
                      value={c.name ?? label}
                      maxLength={MAX_NAME}
                      onChange={ev => setName(c, ev.target.value)}
                    />
                  </label>
                  {!isBuiltin(c.id) && (
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      aria-label={t('critDelete')}
                      className="text-danger"
                      onClick={async () => {
                        if (!(await confirm({ title: t('critDeleteConfirm', { name: label }), tone: 'danger', confirmLabel: t('critDelete') }))) return;
                        onCriteria(criteria.filter(x => x.id !== c.id));
                      }}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  )}
                </div>
                <label className={row}>
                  <span>{t('critShown')}</span>
                  <Switch checked={c.enabled} onCheckedChange={v => patch(c.id, { enabled: v })} />
                </label>
                {c.enabled && (
                  <>
                    <label className={row}>
                      <span>{t('critAuto', { level: levelLabel(t, topLevelOf(c)) })}</span>
                      <Switch checked={c.auto} onCheckedChange={v => patch(c.id, { auto: v })} />
                    </label>
                    <div className="space-y-1.5">
                      <div className="flex gap-2 text-meta text-muted-foreground">
                        <span className="flex-1">{t('critLevelName')}</span>
                        <span className="w-20 text-center">{t('critLevelPoints')}</span>
                        <span className="w-11" />
                      </div>
                      {c.levels.map(l => (
                        <div key={l.id} className="flex items-center gap-2" data-testid="criterion-level">
                          <div className="min-w-0 flex-1">
                            <input
                              aria-label={t('critLevelName')}
                              className={cn(inputCls, 'bg-background')}
                              value={l.label ?? levelLabel(t, l)}
                              maxLength={MAX_NAME}
                              onChange={ev => setLevelLabel(c, l, ev.target.value)}
                            />
                          </div>
                          <div className="w-20 shrink-0">
                            <input
                              aria-label={t('critLevelPoints')}
                              type="number"
                              min={0}
                              inputMode="numeric"
                              className={cn(inputCls, 'bg-background px-1 text-center')}
                              value={l.points}
                              onChange={ev => patchLevel(c, l.id, { points: num(ev.target.value) })}
                            />
                          </div>
                          <Button
                            variant="ghost"
                            size="icon-lg"
                            aria-label={t('critRemoveLevel')}
                            disabled={c.levels.length <= MIN_LEVELS}
                            onClick={() => patch(c.id, { levels: c.levels.filter(x => x.id !== l.id) })}
                          >
                            <X aria-hidden />
                          </Button>
                        </div>
                      ))}
                      {c.levels.length < MAX_LEVELS && (
                        <Button variant="secondary" className="h-11" onClick={() => patch(c.id, { levels: [...c.levels, newLevel(c, t('critNewLevel'))] })}>
                          <Plus aria-hidden />
                          {t('critAddLevel')}
                        </Button>
                      )}
                    </div>
                  </>
                )}
                {warn.map(w => (
                  <p key={w.kind} className="text-meta text-danger" role="alert">
                    {t(w.kind === 'sameName' ? 'critWarnSameName' : 'critWarnSamePoints')}
                  </p>
                ))}
                </div>
                )}
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2">
            {criteria.length < MAX_CRITERIA && (
              <Button
                variant="secondary"
                className="h-11"
                data-testid="add-criterion"
                onClick={() => {
                  const created = newCriterion(t('critUntitled'), [t('lvlDone'), t('lvlNotDone')]);
                  onCriteria([...criteria, created]);
                  setOpenId(created.id);
                }}
              >
                <Plus aria-hidden />
                {t('critAdd')}
              </Button>
            )}
            <Button variant="ghost" className="h-11 text-muted-foreground" onClick={reset}>
              <RotateCcw aria-hidden />
              {t('critReset')}
            </Button>
          </div>
        </section>
        )}
      </div>
      {confirmDialog}
    </AppDialog>
  );
};

export default HalaqaSettings;
