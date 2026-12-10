/**
 * أبناء ولي الأمر لقوائم الأسرة (التسميع، والحضور، والنقاط)، مع الابن المختار من الرابط (?child=<id>).
 * كان كل زر في صفحة ولي الأمر يفتح سجل الابن الأول دائماً، لأن القائمة تختار الأول. الآن تقرأ الرابط.
 */
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Child } from './summary';
import { loadParentChildren } from './load';

export const CHILD_PARAM = 'child';

export const useParentChildren = (parentId: string) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const wanted = searchParams.get(CHILD_PARAM);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setChildren(await loadParentChildren(parentId));
    } catch (e) {
      console.error('family children load failed', e);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [parentId]);

  useEffect(() => { load(); }, [load]);

  const selectedChild = children.find(c => c.id === wanted) || children[0] || null;

  const selectChild = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set(CHILD_PARAM, id);
    setSearchParams(next, { replace: true });
  };

  return { children, selectedChild, selectChild, loading, failed, reload: load };
};
