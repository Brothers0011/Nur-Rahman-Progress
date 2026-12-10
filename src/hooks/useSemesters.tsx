import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Semester {
  id: string;
  name: string;
  is_current: boolean;
  created_at: string;
}

// Sentinel value meaning "no semesters table yet - skip filter"
export const NO_SEMESTER = '__NO_SEMESTER__';

export function useSemesters() {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [currentSemester, setCurrentSemester] = useState<Semester | null>(null);
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>(NO_SEMESTER);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchSemesters();
  }, []);

  const fetchSemesters = async () => {
    setIsLoading(true);
    try {
      // @ts-ignore
      const { data, error } = await supabase
        .from('semesters')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        // Table might not exist yet – fall back to NO_SEMESTER so pages still load
        console.warn('Semesters table not found, running without semester filter:', error.message);
        setSelectedSemesterId(NO_SEMESTER);
        return;
      }

      if (data && data.length > 0) {
        setSemesters(data as Semester[]);
        const current = (data as Semester[]).find(s => s.is_current) || data[0];
        setCurrentSemester(current);
        setSelectedSemesterId(prev => (prev && prev !== NO_SEMESTER) ? prev : current.id);
      } else {
        // Table exists but empty – still allow pages to load
        setSelectedSemesterId(NO_SEMESTER);
      }
    } catch (err) {
      console.error('Exception fetching semesters:', err);
      setSelectedSemesterId(NO_SEMESTER);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    semesters,
    currentSemester,
    selectedSemesterId,
    setSelectedSemesterId,
    isLoading,
    hasSemesters: semesters.length > 0,
    refreshSemesters: fetchSemesters
  };
}
