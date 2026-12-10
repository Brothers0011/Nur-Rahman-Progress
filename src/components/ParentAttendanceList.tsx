import React from 'react';
import { ParentChildGate } from '@/features/family-home/ParentChildGate';
import StudentAttendanceList from './StudentAttendanceList';

/** سجل حضور ابن ولي الأمر. الابن من الرابط (?child=<id>)، وإلا الأول. */
const ParentAttendanceList: React.FC<{ parentId: string }> = ({ parentId }) => (
  <ParentChildGate parentId={parentId}>
    {(child, selector) => (
      <StudentAttendanceList key={child.id} studentId={child.student_number} className={child.class_name} headerControls={selector} />
    )}
  </ParentChildGate>
);

export default ParentAttendanceList;
