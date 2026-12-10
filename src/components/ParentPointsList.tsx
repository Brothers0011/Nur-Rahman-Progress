import React from 'react';
import { Trophy } from 'lucide-react';
import { useT } from '@/hooks/useLanguage';
import { ParentChildGate } from '@/features/family-home/ParentChildGate';
import StudentPointsList from './StudentPointsList';

/** نقاط ابن ولي الأمر ("نقاط ابني"). الابن من الرابط (?child=<id>)، وإلا الأول. */
const ParentPointsList: React.FC<{ parentId: string }> = ({ parentId }) => {
  const t = useT();
  return (
    <div className="space-y-6">
      <h2 className="text-h1 font-bold text-foreground mb-6 text-center flex items-center justify-center gap-3">
        <Trophy className="w-8 h-8 text-primary" aria-hidden />
        {t('familyChildPoints')}
      </h2>
      <ParentChildGate parentId={parentId}>
        {(child, selector) => (
          <StudentPointsList key={child.id} studentId={child.student_number} headerControls={selector} />
        )}
      </ParentChildGate>
    </div>
  );
};

export default ParentPointsList;
