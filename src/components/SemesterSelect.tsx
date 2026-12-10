import React from 'react';
import { useSemesters, NO_SEMESTER } from '@/hooks/useSemesters';
import { useLanguage } from '@/hooks/useLanguage';
import { Filter } from 'lucide-react';

interface SemesterSelectProps {
  selectedSemesterId: string;
  onSemesterChange: (id: string) => void;
}

export const SemesterSelect: React.FC<SemesterSelectProps> = ({ selectedSemesterId, onSemesterChange }) => {
  const { semesters, isLoading } = useSemesters();
  const { language } = useLanguage();

  // Render the component always so "All" is visible even during loading or when empty

  return (
    <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl md:rounded-2xl px-3 py-2 md:py-1.5 focus-within:border-primary/50 transition-all">
      <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
      <select
        className="bg-transparent border-none text-sm text-foreground focus:ring-0 outline-none cursor-pointer w-full"
        value={selectedSemesterId}
        onChange={(e) => onSemesterChange(e.target.value)}
      >
        {/* "All" option — shows data from every semester */}
        <option value={NO_SEMESTER} className="bg-background">
          {language === 'Ar' ? 'الكل' : 'All'}
        </option>

        {semesters.map((sem) => (
          <option key={sem.id} value={sem.id} className="bg-background">
            {sem.name}{sem.is_current ? (language === 'Ar' ? ' (الحالي)' : ' (Current)') : ''}
          </option>
        ))}
      </select>
    </div>
  );
};
