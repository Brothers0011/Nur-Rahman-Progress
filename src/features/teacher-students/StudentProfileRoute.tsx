/** ملف الطالب من الرابط: ?section=student&id=<رقم الطالب> */
import { useSearchParams } from 'react-router-dom';
import { StudentProfile } from './StudentProfile';
import MyStudents from './MyStudents';

const StudentProfileRoute = () => {
  const [params] = useSearchParams();
  const id = Number(params.get('id'));
  return id ? <StudentProfile studentNumber={id} /> : <MyStudents />;
};

export default StudentProfileRoute;
