/**
 * غلاف واحد لقوائم الأسرة (التسميع، والحضور، والنقاط): يحمّل أبناء ولي الأمر،
 * ويعرض الابن المختار في الرابط (?child=<id>) مع قائمة اختيار الابن.
 * يفرّق بين "تعذر التحميل" و"لا أبناء" (ظ6).
 */
import React from 'react';
import { Loader2, Users } from 'lucide-react';
import { EmptyState, ErrorState } from '@/components/app';
import { useT } from '@/hooks/useLanguage';
import type { Child } from './summary';
import { useParentChildren } from './useParentChildren';

interface Props {
  parentId: string;
  children: (child: Child, selector: React.ReactNode) => React.ReactNode;
}

export const ParentChildGate: React.FC<Props> = ({ parentId, children: render }) => {
  const t = useT();
  const { children, selectedChild, selectChild, loading, failed, reload } = useParentChildren(parentId);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12" role="status" aria-label={t('loading')}>
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  if (failed) {
    return <ErrorState title={t('familyLoadError')} description={t('familyLoadErrorHint')} onRetry={reload} retryLabel={t('familyRetry')} />;
  }
  if (!selectedChild) {
    return <EmptyState icon={Users} title={t('noChildren')} description={t('familyNoChildrenHint')} />;
  }

  const selector = (
    <label className="flex items-center gap-2 rounded-control border border-border bg-surface-2 px-3 py-2 focus-within:border-primary/50 w-full">
      <Users className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden />
      <span className="sr-only">{t('familyChooseChild')}</span>
      <select
        value={selectedChild.id}
        onChange={e => selectChild(e.target.value)}
        data-testid="child-select"
        className="bg-transparent border-none text-body text-foreground focus:ring-0 outline-none cursor-pointer w-full"
      >
        {children.map(c => (
          <option key={c.id} value={c.id} className="bg-background">
            {c.first_name} {c.last_name}{c.class_name ? ` - ${c.class_name}` : ''}
          </option>
        ))}
      </select>
    </label>
  );

  return <>{render(selectedChild, selector)}</>;
};

export default ParentChildGate;
