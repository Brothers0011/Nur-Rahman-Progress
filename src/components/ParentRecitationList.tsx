import React from 'react';
import { ParentChildGate } from '@/features/family-home/ParentChildGate';
import StudentRecitationList from './StudentRecitationList';

/** سجل تسميع ابن ولي الأمر. الابن من الرابط (?child=<id>)، وإلا الأول. */
const ParentRecitationList: React.FC<{ parentId: string }> = ({ parentId }) => (
  <ParentChildGate parentId={parentId}>
    {(child, selector) => (
      <StudentRecitationList key={child.id} studentId={child.student_number} headerControls={selector} />
    )}
  </ParentChildGate>
);

export default ParentRecitationList;
