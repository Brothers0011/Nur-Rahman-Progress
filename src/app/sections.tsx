/**
 * سجل أقسام لوحة التحكم: مكان واحد يحدد لكل قسم ما يُعرض فيه، وعرضه، وموضعه في القائمة.
 *
 * كل قسم يُحمَّل عند فتحه فقط (React.lazy)، فلا ينزّل ولي الأمر على هاتفه برامج المعلم،
 * ولا تنزّل شاشة المعلم مكتبات PDF حتى يفتح القسم الذي يحتاجها.
 *
 * من يفتح أي قسم: src/lib/permissions.ts (canAccess)، ويطبقه Dashboard.tsx قبل العرض. هذا الملف لا يقرر الصلاحيات.
 *
 * لإضافة قسم (الموجة 2): سطر في SECTIONS، وإن كان له زر في القائمة فسطر في MENU للدور المناسب،
 * وسطر في SECTION_PERMISSION في permissions.ts. لا تستورد المكوّن مباشرة: استعمل lazy كما في الأسطر أدناه.
 */
import { lazy, type ComponentType, type ReactNode } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  FileText,
  GraduationCap,
  Layers,
  Radio,
  Send,
  Server,
  StickyNote,
  Trophy,
  Users,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const AnnouncementsMgmt = lazy(() => import('@/components/AnnouncementsMgmt'));
const AnnouncementsList = lazy(() => import('@/components/AnnouncementsList'));
const StudentsMgmt = lazy(() => import('@/components/StudentsMgmt'));
const ClassesMgmt = lazy(() => import('@/components/ClassesMgmt'));
const ParentsMgmt = lazy(() => import('@/components/ParentsMgmt'));
const ReportsMgmt = lazy(() => import('@/components/reportsMgmt'));
const TeachersMgmt = lazy(() => import('@/components/TeachersMgmt'));
const StudentRecitationList = lazy(() => import('@/components/StudentRecitationList'));
const StudentAttendanceList = lazy(() => import('@/components/StudentAttendanceList'));
const ParentAttendanceList = lazy(() => import('@/components/ParentAttendanceList'));
const ParentRecitationList = lazy(() => import('@/components/ParentRecitationList'));
const PointsMgmt = lazy(() => import('@/components/PointsMgmt'));
const StudentPointsList = lazy(() => import('@/components/StudentPointsList'));
const ParentPointsList = lazy(() => import('@/components/ParentPointsList'));
const SemestersMgmt = lazy(() => import('@/components/SemestersMgmt'));
const PermissionListmgmt = lazy(() => import('@/components/PermissionListmgmt'));
const PermissionForm = lazy(() => import('@/components/PermissionForm'));
const JumaaSermonsMgmt = lazy(() => import('@/components/JumaaSermonsMgmt'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const MessagesCenter = lazy(() => import('@/components/MessagesCenter'));
// [م6] يوم المعلم: الحلقة، وطلابي وملف الطالب، والسجل (التبويبات في Dashboard.tsx)
const HalaqaRoute = lazy(() => import('@/features/teacher-home/HalaqaRoute'));
const MyStudents = lazy(() => import('@/features/teacher-students/MyStudents'));
const StudentProfileRoute = lazy(() => import('@/features/teacher-students/StudentProfileRoute'));
const LessonsLog = lazy(() => import('@/features/teacher-home/LessonsLog'));
/** رئيسية المعلم "اليوم" */
export const TodayHome = lazy(() => import('@/features/teacher-home/TodayHome'));
const ChildDetails = lazy(() => import('@/features/family-home/ChildDetails'));
/** ملخص الأسرة في رئيسية ولي الأمر والطالب */
export const ParentHome = lazy(() => import('@/components/ParentHome'));

/* eslint-disable @typescript-eslint/no-explicit-any -- user من useAuth بلا نوع ثابت بعد (يُضبط مع م0/م5) */
export interface SectionContext {
  user: any;
  t: (key: string) => string;
  onBack: () => void;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export interface SectionDef {
  /** أقصى عرض للمحتوى (صنف Tailwind) */
  maxWidth?: string;
  /**
   * 'page' (الافتراضي): داخل الإطار المشترك مع زر الرجوع. 'bare': القسم يرسم إطاره بنفسه.
   * 'teacher-tab': شاشة من تبويبات المعلم (اليوم، طلابي، السجل، المزيد) مع الشريط السفلي.
   * 'teacher-focus': شاشة الحلقة: بعرض كامل وبلا الشريط السفلي.
   */
  layout?: 'page' | 'bare' | 'teacher-tab' | 'teacher-focus';
  render: (ctx: SectionContext) => ReactNode;
}

const isParent = (u: SectionContext['user']) => u.type === 'parent';

export const SECTIONS: Record<string, SectionDef> = {
  'announcements-mgmt': { maxWidth: 'max-w-6xl', render: ({ user }) => <AnnouncementsMgmt teacherId={user.id} /> },
  announcements: { maxWidth: 'max-w-6xl', render: () => <AnnouncementsList /> },
  recitation: {
    maxWidth: 'max-w-6xl',
    render: ({ user }) =>
      isParent(user) ? <ParentRecitationList parentId={user.id} /> : <StudentRecitationList studentId={user.student_number || 0} />,
  },
  attendance: {
    maxWidth: 'max-w-6xl',
    render: ({ user }) =>
      isParent(user) ? (
        <ParentAttendanceList parentId={user.id} />
      ) : (
        <StudentAttendanceList studentId={user.student_number || 0} className={user.class_name} />
      ),
  },
  permissions: {
    maxWidth: 'max-w-3xl',
    render: ({ user, t }) => (
      <div className="space-y-4">
        <h2 className="text-xl md:text-3xl font-bold text-foreground mb-4 md:mb-6 text-center flex items-center justify-center gap-2 md:gap-3">
          <FileText className="w-6 h-6 md:w-8 md:h-8 text-primary" />
          {t('permissions')}
        </h2>
        <Card className="bg-card/90 backdrop-blur-sm border-border/30">
          <CardContent className="p-6">
            <PermissionForm user={user} />
          </CardContent>
        </Card>
      </div>
    ),
  },
  PermissionFormmgmt: { maxWidth: 'max-w-7xl', render: () => <PermissionListmgmt /> },
  'students-mgmt': { render: () => <StudentsMgmt /> },
  'classes-mgmt': { render: () => <ClassesMgmt /> },
  // [م6] يوم المعلم. "المزيد" يرسمه Dashboard.tsx (يحتاج أزرار القائمة والخروج)
  halaqa: { layout: 'teacher-focus', render: () => <HalaqaRoute /> },
  'my-students': { layout: 'teacher-tab', render: () => <MyStudents /> },
  student: { layout: 'teacher-tab', render: () => <StudentProfileRoute /> },
  'lessons-log': { layout: 'teacher-tab', render: () => <LessonsLog /> },
  ParentsMgmt: { render: () => <ParentsMgmt /> },
  reports: { render: () => <ReportsMgmt /> },
  TeachersMgmt: { render: () => <TeachersMgmt /> },
  'points-mgmt': { maxWidth: 'max-w-[1200px]', render: () => <PointsMgmt /> },
  'semesters-mgmt': { maxWidth: 'max-w-4xl', render: () => <SemestersMgmt /> },
  'jumaa-sermons': { maxWidth: 'max-w-6xl', render: () => <JumaaSermonsMgmt /> },
  'points-record': {
    maxWidth: 'max-w-6xl',
    render: ({ user }) =>
      isParent(user) ? <ParentPointsList parentId={user.id} /> : <StudentPointsList studentId={user.student_number || 0} />,
  },
  messages: { maxWidth: 'max-w-5xl', render: () => <MessagesCenter /> },
  // تفاصيل ابن واحد، تُفتح من صفحة ولي الأمر (م7)
  child: { maxWidth: 'max-w-3xl', render: ({ user }) => <ChildDetails user={user} /> },
  settings: { layout: 'bare', render: ({ user, onBack }) => <SettingsPage user={user} onBack={onBack} /> },
};

export interface MenuItem {
  id: string;
  /** مفتاح الترجمة لعنوان الزر */
  titleKey: string;
  /** عنوان بلا مفتاح ترجمة بعد (يُنقل إلى t() في م4/م8) */
  title?: (language: string) => string;
  icon: ComponentType<{ className?: string }>;
}

// "نقاطي" للطالب و"نقاط ابني" لولي الأمر: للقراءة فقط، لا "إدارة" (غ3)
const familyMenu = (pointsKey: string): MenuItem[] => [
  { id: 'attendance', titleKey: 'attendanceRecord', icon: Calendar },
  { id: 'recitation', titleKey: 'recitationRecord', icon: BookOpen },
  { id: 'points-record', titleKey: pointsKey, icon: Trophy },
  { id: 'announcements', titleKey: 'announcements', icon: Bell },
  { id: 'permissions', titleKey: 'permissions', icon: FileText },
];

/** أزرار الرئيسية لكل دور، بترتيبها */
export const MENU: Record<'teacher' | 'student' | 'parent', MenuItem[]> = {
  student: familyMenu('familyMyPoints'),
  parent: familyMenu('familyChildPoints'),
  teacher: [
    { id: 'points-mgmt', titleKey: 'pointsManagement', icon: Trophy },
    { id: 'students-mgmt', titleKey: 'studentsManagement', icon: Users },
    { id: 'classes-mgmt', titleKey: 'classesManagement', icon: BookOpen },
    { id: 'PermissionFormmgmt', titleKey: 'permissionsManagement', icon: FileText },
    { id: 'ParentsMgmt', titleKey: 'parentsManagement', icon: StickyNote },
    { id: 'messages', titleKey: 'msgCenterTitle', icon: Send },
    { id: 'TeachersMgmt', titleKey: 'TeachersManagement', icon: GraduationCap },
    { id: 'announcements-mgmt', titleKey: 'announcementsManagement', icon: Bell },
    { id: 'reports', titleKey: 'reports', icon: Server },
    {
      id: 'semesters-mgmt',
      titleKey: 'semestersManagement',
      title: (language) => (language === 'Ar' ? 'إدارة الفصول الدراسية' : 'Semesters Management'),
      icon: Layers,
    },
    { id: 'jumaa-sermons', titleKey: 'jumaaSermons', icon: Radio },
  ],
};
