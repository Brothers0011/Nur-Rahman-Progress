import React from 'react';
import { Trophy } from 'lucide-react';
import { useT } from '@/hooks/useLanguage';
import { ParentChildGate } from '@/features/family-home/ParentChildGate';
import StudentPointsList from './StudentPointsList';
import { PageHeader } from '@/components/app';

/** نقاط ابن ولي الأمر ("نقاط ابني"). الابن من الرابط (?child=<id>)، وإلا الأول. */
const ParentPointsList: React.FC<{ parentId: string }> = ({ parentId }) => {
  const t = useT();
  return (
    <div className="space-y-6">
      <PageHeader as="h1" icon={Trophy} title={t('familyChildPoints')} className="mb-2" />
      <ParentChildGate parentId={parentId}>
        {(child, selector) => (
          <StudentPointsList key={child.id} studentId={child.student_number} headerControls={selector} />
        )}
      </ParentChildGate>
    </div>
  );
};

export default ParentPointsList;
