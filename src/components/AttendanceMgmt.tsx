import React, { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { createPortal } from 'react-dom';
import { supabase } from '@/integrations/supabase/client';
import { useSemesters, NO_SEMESTER } from '@/hooks/useSemesters';
import { SemesterSelect } from '@/components/SemesterSelect';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, BookOpen, Book, RefreshCw, Plus, Pencil, Trash2, Filter, X, Trophy, CheckCircle, XCircle, HelpCircle, FileText } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { StudentCardSummaryModal } from '@/components/StudentCardSummaryModal';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { sanitizeInput } from '@/utils/security';
import { createNotification } from '@/hooks/useNotifications';
import { PaginationControl } from '@/components/ui/PaginationControl';

const SURAHS = [
  "الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس",
  "هود", "يوسف", "الرعد", "إبراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه",
  "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم",
  "لقمان", "السجدة", "الأحزاب", "سبأ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر",
  "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق",
  "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة",
  "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج",
  "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الإنسان", "المرسلات", "النبأ", "النازعات", "عبس",
  "التكوير", "الانفطار", "المطففين", "الانشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد",
  "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات",
  "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر",
  "المسد", "الإخلاص", "الفلق", "الناس"
];

const AttendanceMgmt = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [lessons, setLessons] = useState<any[]>([]);
  const [filteredLessons, setFilteredLessons] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [lessonsPage, setLessonsPage] = useState(1);
  
  const { selectedSemesterId, setSelectedSemesterId } = useSemesters();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<any>(null);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [selectedSummaryLesson, setSelectedSummaryLesson] = useState<any>(null);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
  const [attendanceData, setAttendanceData] = useState({
    class_name: '',
    all_students: [] as number[],
    students_here: [] as number[],
    students_absent: [] as number[],
    students_excused: [] as number[],
    lesson_id: null as number | null,
    studentUsernames: {} as Record<string, string> // تخزين أسماء المستخدمين
  });

  const [recitationModalOpen, setRecitationModalOpen] = useState(false);
  const [recitationData, setRecitationData] = useState({
    class_name: '',
    all_students: [] as number[],
    studentUsernames: {} as Record<string, string>,
    lesson_id: null as number | null,
    recitationList: [] as any[]
  });

  const [showRecitationForm, setShowRecitationForm] = useState(false);
  const [editingRecitation, setEditingRecitation] = useState<any>(null);

  const [recitationForm, setRecitationForm] = useState({
    student_number: '',
    recitations_category: 'tilawa',
    recitation_type: 'verses',
    q_start: '',
    q_end: '',
    recitation_mark: '',
    points: '',
    subject_category: 'quran',
    notes: '',
    surah_name: '',
    surah_name_end: '',
    homeworkText: ''
  });

  const [formData, setFormData] = useState({
    lesson_date: '',
    lesson_day: '',
    class_name: ''
  });

  const [studentRecitationHistory, setStudentRecitationHistory] = useState<any[]>([]);

  useEffect(() => {
    const fetchStudentHistory = async () => {
      if (!recitationForm.student_number) {
        setStudentRecitationHistory([]);
        return;
      }
      try {
        const { data, error } = await supabase
          .from('recitations')
          .select('*')
          .eq('student_number', parseInt(recitationForm.student_number))
          .order('created_at', { ascending: false })
          .limit(2);
        
        if (!error && data) {
          setStudentRecitationHistory(data);
        }
      } catch (err) {
        console.error('Error fetching student history:', err);
      }
    };
    fetchStudentHistory();
  }, [recitationForm.student_number]);

  // Filter States
  const [attendanceFilter, setAttendanceFilter] = useState('all');
  const [recitationCategoryFilter, setRecitationCategoryFilter] = useState('all');
  const [recitationTypeFilter, setRecitationTypeFilter] = useState('all');

  // أيام الأسبوع
  const weekDays = [
    'السبت',
    'الأحد',
    'الإثنين',
    'الثلاثاء',
    'الأربعاء',
    'الخميس',
    'الجمعة'
  ];

  const getCategoryLabel = (cat: any) => {
    const labels: any = {
      memorization: 'حفظ',
      revision: 'مراجعة',
      test: 'اختبار',
      tilawa: 'تلاوة',
      preparation: 'تحضير',
      reading: 'قراءة'
    };
    return labels[cat] || cat;
  };

  const buildReason = (rec: any) => {
    let detailText = '';
    if (rec.recitation_type === 'sorah') {
      detailText = `سورة ${rec.surah_name || (rec.verses_quantity?.[0] || '')}${rec.surah_name_end ? ' - ' + rec.surah_name_end : ''}`;
    } else if (rec.recitation_type === 'pages') {
      const q = rec.pages_quanity || [rec.q_start, rec.q_end];
      detailText = `صفحة ${q[0]}${q[1] ? ' - ' + q[1] : ''}`;
    } else if (rec.recitation_type === 'juz') {
      const q = rec.verses_quantity || [rec.q_start, rec.q_end];
      detailText = `جزء ${q[0]}${q[1] ? ' - ' + q[1] : ''}`;
    } else {
      const q = rec.verses_quantity || [rec.q_start, rec.q_end];
      detailText = `الآية ${q[0]}${q[1] ? ' - ' + q[1] : ''}`;
    }
    return `${getCategoryLabel(rec.recitations_category)}: ${detailText}`;
  };

  // جلب بيانات الدروس
  const fetchLessons = async () => {
    if (selectedSemesterId === '') return; // still loading
    setLoading(true);
    try {
      let query = supabase
        .from('attendance_lessons')
        .select('*')
        .order('lesson_date', { ascending: false })
        .order('created_at', { ascending: false });
      
      if (selectedSemesterId !== NO_SEMESTER) {
        query = (query as any).eq('semester_id', selectedSemesterId);
      }

      const { data, error } = await query;
      if (error) throw error;
      setLessons(data || []);
      setFilteredLessons(selectedClass ? (data || []).filter(lesson => lesson.class_name === selectedClass) : data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // جلب الحلقات
  const fetchClasses = async () => {
    try {
      const { data, error } = await supabase
        .from('classes')
        .select('class_name, student_numbers')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setClasses(data || []);
    } catch (err: any) {
      console.log(err?.message || err);
    }
  };

  useEffect(() => {
    fetchLessons();
    fetchClasses();
  }, [selectedSemesterId]);

  // جلب أسماء الطلاب (الاسم الكامل) - يستثني الطلاب المؤرشفين
  const fetchStudentUsernames = async (studentNumbers: any[]) => {
    try {
      if (!studentNumbers || studentNumbers.length === 0) return {};

      const { data, error } = await supabase
        .from('students')
        .select('student_number, username, first_name, last_name')
        .in('student_number', studentNumbers)
        .neq('status', 'archived');

      if (error) throw error;

      // تحويل البيانات إلى كائن برقم الطالب كمفتاح والاسم الكامل كقيمة
      const usernameMap: Record<string, string> = {};
      data?.forEach(student => {
        const fullName = student.first_name ? `${student.first_name} ${student.last_name || ''}`.trim() : student.username;
        usernameMap[student.student_number] = fullName;
      });

      return usernameMap;
    } catch (err) {
      console.error('Error fetching student names:', err);
      return {};
    }
  };

  // حذف الدرس
  const deleteLesson = async (lesson: any) => {
    if (!confirm('هل أنت متأكد من حذف هذا الدرس؟')) return;
    try {
      // 0. جلب سجلات التسميع قبل حذفها لحذف النقاط والواجبات المرتبطة بها
      const { data: recsToDelete } = await supabase
        .from('recitations')
        .select('*')
        .eq('lesson_id', lesson.id);

      if (recsToDelete && recsToDelete.length > 0) {
        for (const rec of recsToDelete) {
          // حذف النقاط المرتبطة بكل تسميع
          const reason = buildReason(rec);
          await (supabase
            .from('student_points' as any) as any)
            .delete()
            .eq('student_number', rec.student_number)
            .eq('reason', reason);
        }
      }

      // 1. حذف كل الواجبات المرتبطة بهذا الدرس تحديداً باستخدام معرف الدرس المخزن في بيانات الواجب
      await (supabase
        .from('homeworks' as any) as any)
        .delete()
        .filter('description', 'ilike', `%lesson_id%${lesson.id}%`);

      // 2. حذف سجلات التسميع
      const { error: recitationError } = await supabase
        .from('recitations')
        .delete()
        .eq('lesson_id', lesson.id);

      if (recitationError) throw recitationError;

      // 3. حذف الدرس نفسه
      const { error } = await supabase
        .from('attendance_lessons')
        .delete()
        .eq('id', lesson.id);

      if (error) throw error;
      fetchLessons();
    } catch (err: any) {
      alert(err?.message || 'حدث خطأ في حذف الدرس');
    }
  };

  const openEditModal = (lesson: any) => {
    setEditingLesson(lesson);
    setFormData({
      lesson_date: lesson.lesson_date ? lesson.lesson_date.split('T')[0] : '',
      lesson_day: lesson.lesson_day || '',
      class_name: lesson.class_name || ''
    });
    setModalOpen(true);
  };

  const openAddModal = () => {
    setEditingLesson(null);
    setFormData({
      lesson_date: '',
      lesson_day: '',
      class_name: ''
    });
    setModalOpen(true);
  };

  const openRecitationModal = async (lesson: any) => {
    try {
      // جلب طلاب الحلقة
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('student_numbers')
        .eq('class_name', lesson.class_name)
        .single();

      if (classError) throw classError;

      const studentNumbers = classData?.student_numbers || [];
      const studentUsernames = await fetchStudentUsernames(studentNumbers);

      // جلب سجلات التسميع لهذا الدرس
      const { data: recitations, error: recitationsError } = await supabase
        .from('recitations')
        .select('*')
        .eq('lesson_id', lesson.id)
        .order('created_at', { ascending: false });

      if (recitationsError) throw recitationsError;

      const validStudentNumbers = studentNumbers.filter(num => studentUsernames[num]);

      setRecitationData({
        class_name: lesson.class_name,
        all_students: validStudentNumbers,
        studentUsernames: studentUsernames,
        lesson_id: lesson.id,
        recitationList: (recitations || []).filter(rec => rec.student_number && studentUsernames[rec.student_number])
      });

      setRecitationForm({
        student_number: '',
        recitations_category: 'tilawa',
        recitation_type: 'verses',
        q_start: '',
        q_end: '',
        recitation_mark: '',
        points: '',
        subject_category: 'quran',
        notes: '',
        surah_name: '',
        surah_name_end: '',
        homeworkText: ''
      });

      setShowRecitationForm(false);
      setRecitationModalOpen(true);
    } catch (err) {
      console.error('Error fetching recitation data:', err);
      alert('حدث خطأ في جلب بيانات الطلاب');
    }
  };

  const handleFormChange = (e: any) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleClassFilter = (e: any) => {
    const value = e.target.value;
    setSelectedClass(value);
    setLessonsPage(1);
    setFilteredLessons(value === '' ? lessons : lessons.filter(lesson => lesson.class_name === value));
  };

  // حفظ بيانات الدرس (إضافة / تعديل)
  const handleSubmit = async (e: any) => {
    e.preventDefault();
    try {
      if (editingLesson) {
        // تحديث الدرس
        const { error } = await supabase
          .from('attendance_lessons')
          .update({
            lesson_date: formData.lesson_date,
            lesson_day: formData.lesson_day,
            class_name: formData.class_name
          })
          .eq('id', editingLesson.id);

        if (error) throw error;
      } else {
        // إضافة درس جديد
        const insertData: any = {
          lesson_date: formData.lesson_date,
          lesson_day: formData.lesson_day,
          class_name: formData.class_name
        };
        if (selectedSemesterId !== NO_SEMESTER) insertData.semester_id = selectedSemesterId;
        
        const { error } = await supabase
          .from('attendance_lessons')
          .insert([insertData]);

        if (error) throw error;
      }

      setModalOpen(false);
      fetchLessons();
    } catch (err: any) {
      alert(err?.message || 'حدث خطأ في حذف الدرس');
    }
  };

  // دالة لفتح سجل الحضور
  const openAttendanceRecord = async (lesson: any) => {
    try {
      // جلب طلاب الحلقة
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('student_numbers')
        .eq('class_name', lesson.class_name)
        .single();

      if (classError) throw classError;

      // جلب بيانات الحضور من جدول attendance_lessons
      const { data: lessonData, error: lessonError } = await supabase
        .from('attendance_lessons')
        .select('students_here, students_absent, students_excused')
        .eq('id', lesson.id)
        .single();

      // جلب أسماء المستخدمين للطلاب
      const studentNumbers = classData?.student_numbers || [];
      const studentUsernames = await fetchStudentUsernames(studentNumbers);

      const validStudentNumbers = studentNumbers.filter(num => studentUsernames[num]);

      setAttendanceData({
        class_name: lesson.class_name,
        all_students: validStudentNumbers,
        students_here: (lessonData?.students_here || []).filter(id => studentUsernames[id]),
        students_absent: (lessonData?.students_absent || []).filter(id => studentUsernames[id]),
        students_excused: (lessonData?.students_excused || []).filter(id => studentUsernames[id]),
        lesson_id: lesson.id,
        studentUsernames: studentUsernames
      });

      setAttendanceModalOpen(true);
    } catch (err) {
      console.error('Error fetching attendance data:', err);
      alert('حدث خطأ في جلب بيانات الحضور');
    }
  };

  // دالة للتعامل مع إجراءات الحضور
  const handleAttendanceAction = async (studentId: number, action: 'present' | 'absent' | 'excused') => {
    try {
      if (!attendanceData.lesson_id) return;

      let updatedPresent = [...attendanceData.students_here];
      let updatedAbsent = [...attendanceData.students_absent];
      let updatedExcused = [...attendanceData.students_excused];

      if (action === 'present') {
        if (!updatedPresent.includes(studentId)) {
          updatedPresent = [...updatedPresent, studentId];
          updatedAbsent = updatedAbsent.filter(id => id !== studentId);
          updatedExcused = updatedExcused.filter(id => id !== studentId);
        }
      } else if (action === 'absent') {
        if (!updatedAbsent.includes(studentId)) {
          updatedAbsent = [...updatedAbsent, studentId];
          updatedPresent = updatedPresent.filter(id => id !== studentId);
          updatedExcused = updatedExcused.filter(id => id !== studentId);
        }
      } else if (action === 'excused') {
        if (!updatedExcused.includes(studentId)) {
          updatedExcused = [...updatedExcused, studentId];
          updatedPresent = updatedPresent.filter(id => id !== studentId);
          updatedAbsent = updatedAbsent.filter(id => id !== studentId);
        }
      }

      // تحديث البيانات المحلية
      setAttendanceData(prev => ({
        ...prev,
        students_here: updatedPresent,
        students_absent: updatedAbsent,
        students_excused: updatedExcused
      }));

      // حفظ في قاعدة البيانات بدون حقل updated_at
      const { error } = await supabase
        .from('attendance_lessons')
        .update({
          students_here: updatedPresent,
          students_absent: updatedAbsent,
          students_excused: updatedExcused
        })
        .eq('id', attendanceData.lesson_id);

      if (error) throw error;

      // Send notifications to student and parent
      try {
        const { data: studentInfo } = await supabase
          .from('students')
          .select('id, parent_id, first_name, last_name')
          .eq('student_number', studentId)
          .single();

        if (studentInfo) {
          const statusMap = {
            present: { Ar: 'حاضر', En: 'Present', Tr: 'Hazır', De: 'Anwesend', Ru: 'Присутствует' },
            absent: { Ar: 'غائب', En: 'Absent', Tr: 'Yok', De: 'Abwesend', Ru: 'Отсутствует' },
            excused: { Ar: 'معذور', En: 'Excused', Tr: 'İzinli', De: 'Entschuldigt', Ru: 'Уважительная причина' }
          };
          
          const statusTranslations = statusMap[action as keyof typeof statusMap];
          
          const titleTranslations = {
            Ar: 'تسجيل حضور',
            En: 'Attendance Recorded',
            Tr: 'Yoklama Kaydedildi',
            De: 'Anwesenheit erfasst',
            Ru: 'Посещаемость зафиксирована'
          };

          const messageTranslations = {
            Ar: `تم تسجيل حالة الحضور: ${statusTranslations.Ar}`,
            En: `Attendance recorded: ${statusTranslations.En}`,
            Tr: `Yoklama durumu: ${statusTranslations.Tr}`,
            De: `Anwesenheitsstatus: ${statusTranslations.De}`,
            Ru: `Статус посещаемости: ${statusTranslations.Ru}`
          };
          
          // To Student
          await createNotification({
            user_id: studentInfo.id,
            title: titleTranslations,
            message: messageTranslations,
            type: 'attendance',
            section_id: 'attendance'
          });
          
          // To Parent
          if (studentInfo.parent_id) {
            await createNotification({
              user_id: studentInfo.parent_id,
              title: {
                Ar: `حضور الابن: ${studentInfo.first_name}`,
                En: `Attendance for: ${studentInfo.first_name}`,
                Tr: `${studentInfo.first_name} için yoklama`,
                De: `Anwesenheit für: ${studentInfo.first_name}`,
                Ru: `Посещаемость для: ${studentInfo.first_name}`
              },
              message: messageTranslations,
              type: 'attendance',
              section_id: 'attendance'
            });
          }
        }
      } catch (notifErr) {
        console.error('Error sending attendance notification:', notifErr);
      }

    } catch (err: any) {
      console.error('Error updating attendance:', err);
      alert('حدث خطأ في تحديث الحضور: ' + err.message);
    }
  };

  // تعبئة النموذج عند التعديل
  const handleEditRecitation = async (recitation: any) => {
    setEditingRecitation(recitation);
    const isVerses = recitation.recitation_type === 'verses';
    const isPages = recitation.recitation_type === 'pages';
    // Use verses_quantity for both 'verses' and 'juz' types
    const quantity = isPages ? recitation.pages_quanity : recitation.verses_quantity;

    // Fetch existing points if any
    const reason = buildReason(recitation);
    const { data: pointsData } = await (supabase
      .from('student_points' as any) as any)
      .select('points')
      .eq('student_number', recitation.student_number)
      .eq('reason', reason)
      .order('created_at', { ascending: false })
      .limit(1);

    setRecitationForm({
      student_number: recitation.student_number.toString(),
      recitations_category: recitation.recitations_category || 'memorization',
      recitation_type: recitation.recitation_type,
      q_start: quantity?.[0] || '',
      q_end: quantity?.[1] || '',
      recitation_mark: recitation.recitation_mark || '',
      points: pointsData && pointsData.length > 0 ? pointsData[0].points.toString() : '',
      subject_category: recitation.subject_category || 'quran',
      notes: recitation.notes || '',
      surah_name: recitation.surah_name || '',
      surah_name_end: recitation.surah_name_end || '',
      homeworkText: ''
    });
    setShowRecitationForm(true);
  };

  // حذف سجل التسميع
  const deleteRecitation = async (id: any) => {
    if (!confirm('هل أنت متأكد من حذف هذا السجل؟')) return;
    try {
      // جلب بيانات السجل قبل حذفه للتمكن من حذف الواجب المتعلق به
      const { data: recitation } = await supabase
        .from('recitations')
        .select('*')
        .eq('id', id)
        .single();

      if (recitation && recitation.student_number) {
        // Fetch student UUID to ensure we only delete homework for this specific student
        const { data: studentObj } = await supabase
          .from('students')
          .select('id')
          .eq('student_number', recitation.student_number)
          .single();

        if (studentObj) {
          await (supabase
            .from('homeworks' as any) as any)
            .delete()
            .eq('target_student_id', studentObj.id)
            .filter('description', 'ilike', `%recitation_id%${recitation.id}%`);
        }

        // حذف النقاط المرتبطة بهذا التسميع
        const reason = buildReason(recitation);
        await (supabase
          .from('student_points' as any) as any)
          .delete()
          .eq('student_number', recitation.student_number)
          .eq('reason', reason);
      }

      const { error } = await supabase.from('recitations').delete().eq('id', id);
      if (error) throw error;

      // تحديث القائمة
      const { data: updatedRecitations } = await supabase
        .from('recitations')
        .select('*')
        .eq('lesson_id', recitationData.lesson_id as number)
        .order('created_at', { ascending: false });

      setRecitationData(prev => ({ ...prev, recitationList: updatedRecitations || [] }));
    } catch (err: any) {
      alert(err?.message || 'حدث خطأ في حذف التسميع');
    }
  };

  // حفظ سجل التسميع
  const submitRecitation = async (e: any) => {
    e.preventDefault();
    try {
      if (!recitationForm.student_number) {
        alert('الرجاء اختيار الطالب');
        return;
      }

      if (recitationForm.recitation_type !== 'sorah' && !recitationForm.q_start) {
        alert('يجب إدخال القيمة الأولى على الأقل');
        return;
      }

      if (recitationForm.recitation_type === 'sorah' && !recitationForm.surah_name) {
        alert('يجب اختيار السورة');
        return;
      }

      const qStart = recitationForm.q_start ? parseInt(recitationForm.q_start) : 0;
      const qEnd = recitationForm.q_end ? parseInt(recitationForm.q_end) : null;

      // Validation: Positive numbers only (skip for sorah)
      if (recitationForm.recitation_type !== 'sorah') {
        if (qStart < 1 || (qEnd !== null && qEnd < 1)) {
          alert('يجب أن تكون الأرقام أكبر من 0');
          return;
        }
      }

      // Validation: Juz limit
      if (recitationForm.recitation_type === 'juz') {
        if (qStart > 30 || (qEnd !== null && qEnd > 30)) {
          alert('رقم الجزء لا يمكن أن يتجاوز 30');
          return;
        }
      }

      // Validation: Recitation Mark (0-10) - No longer needed for text phrases

      const isSorah = recitationForm.recitation_type === 'sorah';
      const quantityArray = isSorah ? null : (qEnd !== null ? [qStart, qEnd] : [qStart]);

      const payload: any = {
        lesson_id: recitationData.lesson_id,
        student_number: parseInt(recitationForm.student_number),
        recitations_category: recitationForm.recitations_category,
        recitation_type: recitationForm.recitation_type,
        // Save to verses_quantity if type is 'verses' OR 'juz' (NOT sorah - that goes to surah_name)
        verses_quantity: (recitationForm.recitation_type === 'verses' || recitationForm.recitation_type === 'juz') ? quantityArray : null,
        pages_quanity: recitationForm.recitation_type === 'pages' ? quantityArray : null,
        surah_name: (isSorah || recitationForm.recitation_type === 'verses') ? recitationForm.surah_name : null,
        surah_name_end: isSorah ? (recitationForm.surah_name_end || null) : null,
        recitation_mark: recitationForm.recitation_mark,
        subject_category: recitationForm.subject_category,
        notes: sanitizeInput(recitationForm.notes)
      };
      // Only attach semester_id when semesters table exists
      if (selectedSemesterId !== NO_SEMESTER) (payload as any).semester_id = selectedSemesterId;

      if (editingRecitation) {
        // Construct ORIGINAL reason to find the old points record
        const oldReason = buildReason(editingRecitation);

        const { error } = await supabase
          .from('recitations')
          .update(payload)
          .eq('id', editingRecitation.id);

        if (error) throw error;

        // Update Points if provided
        if (recitationForm.points && parseInt(recitationForm.points) >= 0) {
          const newPoints = parseInt(recitationForm.points);
          const newReason = buildReason({
            ...payload,
            q_start: qStart,
            q_end: qEnd
          });

          // Try to find the existing points record (approximate match by student and old reason)
          const { data: existingPoints } = await (supabase
            .from('student_points' as any) as any)
            .select('id')
            .eq('student_number', editingRecitation.student_number)
            .eq('reason', oldReason)
            .order('created_at', { ascending: false })
            .limit(1);

          if (existingPoints && existingPoints.length > 0) {
            const { error: pUpdateError } = await (supabase
              .from('student_points' as any) as any)
              .update({
                points: newPoints,
                reason: newReason
              })
              .eq('id', existingPoints[0].id);
            if (pUpdateError) throw pUpdateError;
          } else if (newPoints > 0) {
            const pointsInsert: any = {
                student_number: parseInt(recitationForm.student_number),
                points: newPoints,
                reason: newReason,
                teacher_id: user?.id
              };
              if (selectedSemesterId !== NO_SEMESTER) pointsInsert.semester_id = selectedSemesterId;
              const { error: pAddError } = await (supabase
              .from('student_points' as any) as any)
              .insert([pointsInsert]);
            if (pAddError) throw pAddError;
          }
        }
      } else {
        const { data: insertedRecitation, error: recitationError } = await supabase
          .from('recitations')
          .insert([payload])
          .select()
          .single();

        if (recitationError) throw recitationError;

        // إضافة النقاط تلقائياً إذا وجدت
        if (recitationForm.points && parseInt(recitationForm.points) > 0 && insertedRecitation) {
          const pointsCount = parseInt(recitationForm.points);
          const autoReason = buildReason({
            ...payload,
            q_start: qStart,
            q_end: qEnd
          });

          const { error: pointsError } = await (supabase
            .from('student_points' as any) as any)
            .insert([{
              student_number: parseInt(recitationForm.student_number),
              points: pointsCount,
              reason: autoReason,
              teacher_id: user?.id
            }]);

          if (pointsError) throw pointsError;

        }

        // إضافة واجب للطالب إذا تم إدخال نص الواجب
        if (recitationForm.homeworkText && recitationForm.homeworkText.trim() !== '' && insertedRecitation) {
          try {
            const today = new Date();
            const formattedDate = today.toLocaleDateString('en-GB'); // DD/MM/YYYY
            const homeworkTitle = `واجب يوم (${formattedDate})`;
            
            // Get student UUID from student_number
            const { data: studentObj } = await supabase
              .from('students')
              .select('id')
              .eq('student_number', parseInt(recitationForm.student_number))
              .single();

            if (studentObj) {
              const taskData = {
                type: 'task',
                text: sanitizeInput(recitationForm.homeworkText),
                images: [],
                source: 'recitation_module',
                recitation_id: insertedRecitation.id,
                lesson_id: recitationData.lesson_id
              };

              const { error: hwInsertError } = await (supabase
                .from('homeworks' as any) as any)
                .insert([{
                  title: homeworkTitle,
                  description: JSON.stringify(taskData),
                  target_class: recitationData.class_name,
                  target_student_id: studentObj.id,
                  teacher_id: user?.id
                }]);
              
              if (hwInsertError) throw hwInsertError;
            }
          } catch (hwError) {
            console.error('Error adding homework from recitation:', hwError);
          }
        }

        // Send notifications for new recitation
        try {
          const { data: studentInfo } = await supabase
            .from('students')
            .select('id, parent_id, first_name')
            .eq('student_number', parseInt(recitationForm.student_number))
            .single();

          if (studentInfo) {
            const reason = buildReason({
              ...payload,
              q_start: qStart,
              q_end: qEnd
            });
            const msg = language === 'Ar' ? `تم تسجيل التسميع: ${reason}` : `Recitation recorded: ${reason}`;
            
            // To Student
            await createNotification({
              user_id: studentInfo.id,
              title: language === 'Ar' ? 'تسجيل تسميع جديد' : 'New Recitation Recorded',
              message: msg,
              type: 'recitation',
              section_id: 'recitation'
            });
            
            // To Parent
            if (studentInfo.parent_id) {
              await createNotification({
                user_id: studentInfo.parent_id,
                title: language === 'Ar' ? `تسميع الابن: ${studentInfo.first_name}` : `Recitation for: ${studentInfo.first_name}`,
                message: msg,
                type: 'recitation',
                section_id: 'recitation'
              });
            }
          }
        } catch (notifErr) {
          console.error('Error sending recitation notification:', notifErr);
        }
      }

      // تحديث القائمة
      const { data: updatedRecitations, error: fetchError } = await supabase
        .from('recitations')
        .select('*')
        .eq('lesson_id', recitationData.lesson_id as number)
        .order('created_at', { ascending: false });

      if (!fetchError) {
        setRecitationData(prev => ({ ...prev, recitationList: updatedRecitations || [] }));
      }

      // العودة للقائمة وتفريغ النموذج
      setShowRecitationForm(false);
      setEditingRecitation(null);
      setRecitationForm({
        student_number: '',
        recitations_category: 'tilawa',
        recitation_type: 'verses',
        q_start: '',
        q_end: '',
        recitation_mark: '',
        points: '',
        subject_category: 'quran',
        notes: '',
        surah_name: '',
        surah_name_end: '',
        homeworkText: ''
      });

    } catch (err: any) {
      console.error('Error saving recitation:', err);
      alert('حدث خطأ في حفظ السجل: ' + (err?.message || ''));
    }
  };

  // الحصول على اسم المستخدم للطالب
  const getStudentUsername = (studentId: any) => {
    return attendanceData.studentUsernames[studentId] || `طالب ${studentId}`;
  };

  const LESSONS_PAGE_SIZE = 20;
  const lessonsTotalPages = Math.ceil(filteredLessons.length / LESSONS_PAGE_SIZE);
  const paginatedLessons = filteredLessons.slice((lessonsPage - 1) * LESSONS_PAGE_SIZE, lessonsPage * LESSONS_PAGE_SIZE);

  return (
    <div className="space-y-6">
      <Card className="bg-card/40 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden rounded-2xl md:rounded-[2.5rem]">
        <CardContent className="p-4 md:p-8">
          <div className="flex flex-col gap-6 mb-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-3 md:gap-4">
                <div className="p-2 md:p-3 bg-primary/10 rounded-xl md:rounded-2xl">
                  <Calendar className="w-6 h-6 md:w-8 md:h-8 text-primary" />
                </div>
                <h2 className="text-xl md:text-3xl font-extrabold font-ibm text-foreground">{t('attendanceManagement')}</h2>
              </div>

              <Button
                variant="outline"
                className="rounded-xl md:rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 h-10 md:h-11 px-3 md:px-4 ml-auto"
                onClick={fetchLessons}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  className="flex-1 sm:flex-none bg-primary hover:bg-primary/90 text-white font-bold rounded-xl md:rounded-2xl px-4 md:px-6 h-10 md:h-11 shadow-lg shadow-primary/20 transition-all text-sm md:text-base"
                  onClick={openAddModal}
                >
                  <Plus className="w-4 h-4 md:w-5 md:h-5 me-2" />
                  {t('addNewLesson')}
                </Button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
              <SemesterSelect 
                selectedSemesterId={selectedSemesterId} 
                onSemesterChange={setSelectedSemesterId} 
              />
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl md:rounded-2xl px-3 py-2 md:py-1.5 focus-within:border-primary/50 transition-all flex-1 sm:max-w-xs">
                <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
                <select
                  className="bg-transparent border-none text-sm text-foreground focus:ring-0 outline-none cursor-pointer w-full"
                  value={selectedClass}
                  onChange={handleClassFilter}
                >
                  <option value="" className="bg-background">جميع الحلقات</option>
                  {classes.map((cls, idx) => (
                    <option key={idx} value={cls.class_name} className="bg-background">{cls.class_name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
              <p className="text-muted-foreground animate-pulse">{t('loading')}</p>
            </div>
          ) : error ? (
            <div className="text-center p-8 bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">{error}</div>
          ) : filteredLessons.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground bg-white/5 rounded-3xl border border-dashed border-white/10">
              <p className="text-xl">لا يوجد دروس مسجلة حالياً</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Desktop View Table */}
              <div className="hidden md:block rounded-3xl border border-white/10 overflow-hidden bg-white/5 backdrop-blur-sm">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-white/5">
                      <TableRow className="hover:bg-transparent border-white/10">
                        <TableHead className="text-center px-6 py-4 font-bold text-foreground/70">{t('register')} & {t('curriculum')}</TableHead>
                        <TableHead className="text-center px-6 py-4 font-bold text-foreground/70">{t('classLabel')}</TableHead>
                        <TableHead className="text-center px-6 py-4 font-bold text-foreground/70">{t('day')}</TableHead>
                        <TableHead className="text-center px-6 py-4 font-bold text-foreground/70">{t('actions')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedLessons.map(lesson => (
                        <TableRow key={lesson.id} className="border-white/10 transition-colors group">
                          <TableCell className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-9 rounded-xl border-purple-500/30 text-purple-500 bg-purple-500/5 hover:bg-purple-600 hover:text-white hover:border-purple-600 hover:shadow-lg hover:shadow-purple-500/20 active:scale-95 transition-all duration-300 font-bold px-4 group/btn"
                                onClick={() => openAttendanceRecord(lesson)}
                              >
                                <BookOpen className="w-4 h-4 me-2 group-hover/btn:scale-110 transition-transform" />
                                {t('register')}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-9 rounded-xl border-orange-500/30 text-orange-500 bg-orange-500/5 hover:bg-orange-600 hover:text-white hover:border-orange-600 hover:shadow-lg hover:shadow-orange-500/20 active:scale-95 transition-all duration-300 font-bold px-4 group/btn"
                                onClick={() => openRecitationModal(lesson)}
                              >
                                <Book className="w-4 h-4 me-2 group-hover/btn:scale-110 transition-transform" />
                                {t('curriculum')}
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="text-center px-6 py-4">
                            <span className="bg-primary/10 text-primary text-xs font-bold px-3 py-1.5 rounded-full border border-primary/20">
                              {lesson.class_name || '-'}
                            </span>
                          </TableCell>
                          <TableCell className="text-center px-6 py-4 font-semibold text-foreground">{lesson.lesson_day || '-'}</TableCell>
                          <TableCell className="px-6 py-4">
                            <div className="flex justify-center items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                              <Button
                                variant="ghost"
                                size="icon"
                                title="ملخص بطاقات الطلاب"
                                className="w-10 h-10 rounded-xl hover:text-emerald-500 hover:bg-emerald-500/10 text-emerald-600"
                                onClick={() => {
                                  setSelectedSummaryLesson(lesson);
                                  setSummaryModalOpen(true);
                                }}
                              >
                                <FileText className="w-5 h-5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-xl hover:text-blue-500 hover:bg-blue-500/10"
                                onClick={() => openEditModal(lesson)}
                              >
                                <Pencil className="w-5 h-5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-xl hover:text-red-500 hover:bg-red-500/10"
                                onClick={() => deleteLesson(lesson)}
                              >
                                <Trash2 className="w-5 h-5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Mobile View - Card Layout */}
              <div className="grid md:hidden grid-cols-1 gap-4">
                {paginatedLessons.map(lesson => (
                  <div key={lesson.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-4 animate-fade-in">
                    <div className="flex justify-between items-start">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="bg-primary/20 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                            {lesson.class_name || '-'}
                          </span>
                          <span className="text-xs text-muted-foreground font-medium">
                            {lesson.lesson_day}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {lesson.lesson_date ? new Date(lesson.lesson_date).toLocaleDateString(language === 'Ar' ? 'ar-EG' : 'en-US') : '-'}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="ملخص بطاقات الطلاب"
                          className="w-8 h-8 rounded-lg hover:text-emerald-500 hover:bg-emerald-500/10 text-emerald-600"
                          onClick={() => {
                            setSelectedSummaryLesson(lesson);
                            setSummaryModalOpen(true);
                          }}
                        >
                          <FileText className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-8 h-8 rounded-lg hover:text-blue-500 hover:bg-blue-500/10"
                          onClick={() => openEditModal(lesson)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-8 h-8 rounded-lg hover:text-red-500 hover:bg-red-500/10"
                          onClick={() => deleteLesson(lesson)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        className="h-10 rounded-xl border-purple-500/30 text-purple-500 bg-purple-500/5 active:scale-95 transition-all text-xs font-bold"
                        onClick={() => openAttendanceRecord(lesson)}
                      >
                        <BookOpen className="w-3.5 h-3.5 me-2" />
                        {t('register')}
                      </Button>
                      <Button
                        variant="outline"
                        className="h-10 rounded-xl border-orange-500/30 text-orange-500 bg-orange-500/5 active:scale-95 transition-all text-xs font-bold"
                        onClick={() => openRecitationModal(lesson)}
                      >
                        <Book className="w-3.5 h-3.5 me-2" />
                        {t('curriculum')}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {!loading && filteredLessons.length > 0 && (
                <PaginationControl
                  currentPage={lessonsPage}
                  totalPages={lessonsTotalPages}
                  totalItems={filteredLessons.length}
                  pageSize={LESSONS_PAGE_SIZE}
                  onPageChange={setLessonsPage}
                />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal إضافة / تعديل — always mounted portal */}
      {createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center z-50"
          style={{
            opacity: modalOpen ? 1 : 0,
            pointerEvents: modalOpen ? 'auto' : 'none',
            transition: 'opacity 0.18s ease',
          }}
        >
          <div className="absolute inset-0 bg-black/50" />
          <div
            className="relative bg-background rounded-xl shadow-xl w-full max-w-lg p-6"
            style={{
              transform: modalOpen ? 'translateY(0) scale(1)' : 'translateY(14px) scale(0.97)',
              transition: 'transform 0.18s ease',
            }}
          >
            <h3 className="text-2xl font-bold mb-4 text-center text-foreground">
              {editingLesson ? 'تعديل بيانات الدرس' : 'إضافة درس جديد'}
            </h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
              <div className="flex flex-col">
                <label className="mb-1 font-medium text-foreground text-right">تاريخ الحلقة</label>
                <input
                  type="date"
                  name="lesson_date"
                  value={formData.lesson_date}
                  onChange={handleFormChange}
                  className="border border-border rounded px-3 py-2 bg-background text-foreground text-right"
                  required
                />
              </div>

              <div className="flex flex-col">
                <label className="mb-1 font-medium text-foreground text-right">يوم الدرس</label>
                <select
                  name="lesson_day"
                  value={formData.lesson_day}
                  onChange={handleFormChange}
                  className="select-radio-style text-sm"
                  required
                >
                  <option value="">اختر يوم الدرس</option>
                  {weekDays.map((day, index) => (
                    <option key={index} value={day}>{day}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label className="mb-1 font-medium text-foreground text-right">الحلقة</label>
                <select
                  name="class_name"
                  value={formData.class_name || ''}
                  onChange={handleFormChange}
                  className="select-radio-style text-sm"
                  required
                >
                  <option value="" disabled>اختر الحلقة</option>
                  {classes.map((cls, idx) => (
                    <option key={idx} value={cls.class_name}>{cls.class_name}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-start gap-3 mt-2 flex-row-reverse">
                <Button type="submit" className="bg-green-500 hover:bg-green-600 text-white">
                  حفظ
                </Button>
                <Button
                  type="button"
                  className="bg-gray-400 hover:bg-gray-500 text-white"
                  onClick={() => setModalOpen(false)}
                >
                  إلغاء
                </Button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Modal سجل الحضور — always mounted portal */}
      {createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center z-[100] p-4"
          style={{
            opacity: attendanceModalOpen ? 1 : 0,
            pointerEvents: attendanceModalOpen ? 'auto' : 'none',
            transition: 'opacity 0.18s ease',
          }}
        >
          <div className="absolute inset-0 bg-black/60" />
          <div
            className="relative bg-card/95 border border-white/10 rounded-2xl md:rounded-[2rem] shadow-2xl w-full max-w-4xl p-4 md:p-8 flex flex-col max-h-[95vh] md:max-h-[90vh]"
            style={{
              transform: attendanceModalOpen ? 'translateY(0) scale(1)' : 'translateY(14px) scale(0.97)',
              transition: 'transform 0.18s ease',
            }}
          >
            <div className="flex items-center justify-between mb-4 md:mb-8 relative">
              <h3 className="text-xl md:text-3xl font-bold font-ibm text-primary text-center flex-1 pr-8">
                سجل الحضور - <span className="text-foreground">{attendanceData.class_name}</span>
              </h3>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full hover:bg-destructive/10 hover:text-destructive shrink-0"
                onClick={() => setAttendanceModalOpen(false)}
              >
                <X className="w-5 h-5 md:w-6 md:h-6" />
              </Button>
            </div>

            <div className="flex justify-end mb-4 md:mb-6">
              <div className="relative w-full sm:w-auto sm:min-w-[200px]">
                <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={attendanceFilter}
                  onChange={(e) => setAttendanceFilter(e.target.value)}
                  className="select-radio-style text-sm py-2 px-4"
                >
                  <option value="all">كل الحالات</option>
                  <option value="present">حاضر</option>
                  <option value="absent">غائب</option>
                  <option value="excused">غائب بعذر</option>
                  <option value="not_recorded">غير مسجل</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl md:rounded-2xl border border-white/10 overflow-hidden bg-white/5 backdrop-blur-sm flex-1 overflow-y-auto custom-scrollbar">
              <Table>
                <TableHeader className="bg-primary/10 sticky top-0 z-10 backdrop-blur-md">
                  <TableRow className="border-white/10 hover:bg-transparent">
                    <TableHead className="text-center py-3 md:py-4 font-bold text-primary text-sm md:text-lg">اسم الطالب</TableHead>
                    <TableHead className="text-center py-3 md:py-4 font-bold text-primary text-sm md:text-lg">الحالة</TableHead>
                    <TableHead className="text-center py-3 md:py-4 font-bold text-primary text-sm md:text-lg">الإجراء</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendanceData.all_students
                    ?.filter(studentId => {
                      const isPresent = attendanceData.students_here?.includes(studentId);
                      const isAbsent = attendanceData.students_absent?.includes(studentId);
                      const isExcused = attendanceData.students_excused?.includes(studentId);

                      if (attendanceFilter === 'present') return isPresent;
                      if (attendanceFilter === 'absent') return isAbsent;
                      if (attendanceFilter === 'excused') return isExcused;
                      if (attendanceFilter === 'not_recorded') return !isPresent && !isAbsent && !isExcused;
                      return true;
                    })
                    .map((studentId, index) => {
                      const isPresent = attendanceData.students_here?.includes(studentId);
                      const isAbsent = attendanceData.students_absent?.includes(studentId);
                      const isExcused = attendanceData.students_excused?.includes(studentId);
                      const username = getStudentUsername(studentId);

                      return (
                        <TableRow key={index} className="border-white/10 transition-colors">
                          <TableCell className="text-center font-medium text-lg">
                            {username}
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold border ${isPresent
                              ? 'bg-green-500/10 text-green-500 border-green-500/20'
                              : isAbsent
                                ? 'bg-red-500/10 text-red-500 border-red-500/20'
                                : isExcused
                                  ? 'bg-orange-500/10 text-orange-500 border-orange-500/20'
                                  : 'bg-gray-500/10 text-gray-400 border-gray-500/20'
                              }`}>
                              {isPresent ? 'حاضر' : isAbsent ? 'غائب' : isExcused ? 'غائب بعذر' : 'غير مسجل'}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex gap-2 md:gap-3 justify-center">
                              <button
                                title="حاضر"
                                className={`w-10 h-10 md:w-auto md:px-4 md:py-1.5 rounded-xl text-sm font-bold transition-all duration-300 border flex items-center justify-center ${isPresent
                                  ? 'bg-green-500 text-white border-green-500 shadow-lg shadow-green-500/20 scale-105'
                                  : 'bg-transparent text-green-500 border-green-500/30 hover:bg-green-500/10 hover:border-green-500'
                                  }`}
                                onClick={() => !isPresent && handleAttendanceAction(studentId, 'present')}
                              >
                                <span className="hidden md:inline">حاضر</span>
                                <CheckCircle className="w-5 h-5 md:hidden" />
                              </button>
                              <button
                                title="غائب"
                                className={`w-10 h-10 md:w-auto md:px-4 md:py-1.5 rounded-xl text-sm font-bold transition-all duration-300 border flex items-center justify-center ${isAbsent
                                  ? 'bg-red-500 text-white border-red-500 shadow-lg shadow-red-500/20 scale-105'
                                  : 'bg-transparent text-red-500 border-red-500/30 hover:bg-red-500/10 hover:border-red-500'
                                  }`}
                                onClick={() => !isAbsent && handleAttendanceAction(studentId, 'absent')}
                              >
                                <span className="hidden md:inline">غائب</span>
                                <XCircle className="w-5 h-5 md:hidden" />
                              </button>
                              <button
                                title="غائب بعذر"
                                className={`w-10 h-10 md:w-auto md:px-4 md:py-1.5 rounded-xl text-sm font-bold transition-all duration-300 border flex items-center justify-center ${isExcused
                                  ? 'bg-orange-500 text-white border-orange-500 shadow-lg shadow-orange-500/20 scale-105'
                                  : 'bg-transparent text-orange-500 border-orange-500/30 hover:bg-orange-500/10 hover:border-orange-500'
                                  }`}
                                onClick={() => !isExcused && handleAttendanceAction(studentId, 'excused')}
                              >
                                <span className="hidden md:inline">بعذر</span>
                                <HelpCircle className="w-5 h-5 md:hidden" />
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </div>

            <div className="flex justify-center mt-8">
              <Button
                variant="outline"
                className="min-w-[120px] rounded-xl border-white/10 hover:bg-white/10"
                onClick={() => setAttendanceModalOpen(false)}
              >
                إغلاق
              </Button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal سجل التسميع — always mounted portal */}
      {createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center z-[100] p-4"
          style={{
            opacity: recitationModalOpen ? 1 : 0,
            pointerEvents: recitationModalOpen ? 'auto' : 'none',
            transition: 'opacity 0.18s ease',
          }}
        >
          <div className="absolute inset-0 bg-black/60" />
          <div
            className="relative bg-card/95 border border-white/10 rounded-[2rem] shadow-2xl w-full max-w-5xl flex flex-col max-h-[90vh] overflow-hidden"
            style={{
              transform: recitationModalOpen ? 'translateY(0) scale(1)' : 'translateY(14px) scale(0.97)',
              transition: 'transform 0.18s ease',
            }}
          >

            {/* Header - Sticky */}
            <div className="flex items-center justify-between p-8 pb-4 bg-card/50 backdrop-blur-md z-20 border-b border-white/5 sticky top-0">
              <h3 className="text-3xl font-bold font-ibm text-primary text-center flex-1">
                سجل التسميع - <span className="text-foreground">{recitationData.class_name}</span>
              </h3>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full hover:bg-destructive/10 hover:text-destructive absolute top-6 left-6"
                onClick={() => {
                  if (showRecitationForm) {
                    setShowRecitationForm(false);
                    setEditingRecitation(null);
                  } else {
                    setRecitationModalOpen(false);
                  }
                }}
              >
                <span className="text-xl">×</span>
              </Button>
            </div>

            {/* Content with Fade Mask */}
            <div
              className="flex-1 overflow-y-auto custom-scrollbar p-8 pt-6 relative"
              style={{
                maskImage: 'linear-gradient(to bottom, transparent, black 40px, black calc(100% - 40px), transparent)',
                WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 40px, black calc(100% - 40px), transparent)'
              }}
            >

              {!showRecitationForm ? (
                <div className="flex flex-col h-full overflow-hidden">
                  <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
                    <div className="flex gap-3 w-full sm:w-auto">
                      <div className="relative">
                        <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                        <select
                          value={recitationCategoryFilter}
                          onChange={(e) => setRecitationCategoryFilter(e.target.value)}
                          className="select-radio-style text-sm py-2 px-4"
                        >
                          <option value="all">كل الفئات</option>
                          <option value="memorization">حفظ</option>
                          <option value="revision">مراجعة</option>
                          <option value="test">اختبار</option>
                        </select>
                      </div>

                      <div className="relative">
                        <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                        <select
                          value={recitationTypeFilter}
                          onChange={(e) => setRecitationTypeFilter(e.target.value)}
                          className="select-radio-style text-sm py-2 px-4"
                        >
                          <option value="all">كل الأنواع</option>
                          <option value="verses">آية</option>
                          <option value="pages">صفحة</option>
                          <option value="juz">جزء</option>
                        </select>
                      </div>
                    </div>

                    <Button
                      className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white font-bold rounded-xl px-6 shadow-lg shadow-primary/20 transition-all"
                      onClick={() => {
                        setEditingRecitation(null);
                        setRecitationForm({
                          student_number: '',
                          recitations_category: 'tilawa',
                          recitation_type: 'verses',
                          q_start: '',
                          q_end: '',
                          recitation_mark: '',
                          points: '',
                          subject_category: 'quran',
                          notes: '',
                          surah_name: '',
                          surah_name_end: '',
                          homeworkText: ''
                        });
                        setShowRecitationForm(true);
                      }}
                    >
                      <Plus className="w-5 h-5 me-2" />
                      إضافة مقرر جديد
                    </Button>
                  </div>

                  <div className="rounded-2xl border border-white/10 overflow-hidden bg-white/5 backdrop-blur-sm flex-1 overflow-y-auto custom-scrollbar">
                    <Table className="min-w-[700px] md:min-w-full">
                      <TableHeader className="bg-primary/10 sticky top-0 z-10 backdrop-blur-md">
                        <TableRow className="border-white/10 hover:bg-transparent">
                          <TableHead className="text-center py-4 font-bold text-primary">اسم الطالب</TableHead>
                          <TableHead className="text-center py-4 font-bold text-primary">الفئة</TableHead>
                          <TableHead className="text-center py-4 font-bold text-primary">المقرر</TableHead>
                          <TableHead className="text-center py-4 font-bold text-primary">العلامة</TableHead>
                          <TableHead className="text-center py-4 font-bold text-primary">الإجراءات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recitationData.recitationList
                          .filter(rec => {
                            if (recitationCategoryFilter !== 'all' && rec.recitations_category !== recitationCategoryFilter) return false;
                            if (recitationTypeFilter !== 'all' && rec.recitation_type !== recitationTypeFilter) return false;
                            return true;
                          })
                          .length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                              <div className="flex flex-col items-center gap-3">
                                <BookOpen className="w-12 h-12 opacity-20" />
                                <p>لا يوجد سجلات تسميع مطابقة للبحث</p>
                              </div>
                            </TableCell>
                          </TableRow>
                        ) : (
                          recitationData.recitationList
                            .filter(rec => {
                              if (recitationCategoryFilter !== 'all' && rec.recitations_category !== recitationCategoryFilter) return false;
                              if (recitationTypeFilter !== 'all' && rec.recitation_type !== recitationTypeFilter) return false;
                              return true;
                            })
                            .map((rec, idx) => (
                              <TableRow key={idx} className="border-white/10 transition-colors">
                                <TableCell className="text-center font-medium">
                                  {recitationData.studentUsernames[rec.student_number] || `طالب ${rec.student_number}`}
                                </TableCell>
                                <TableCell className="text-center">
                                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${rec.recitations_category === 'memorization' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                                    rec.recitations_category === 'revision' ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' :
                                      rec.recitations_category === 'test' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' :
                                        rec.recitations_category === 'tilawa' ? 'bg-pink-500/10 text-pink-500 border-pink-500/20' :
                                          rec.recitations_category === 'preparation' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                                            'bg-cyan-500/10 text-cyan-500 border-cyan-500/20'
                                    }`}>
                                    {rec.recitations_category === 'memorization' ? 'حفظ' :
                                      (rec.recitations_category === 'revision' ? 'مراجعة' :
                                        (rec.recitations_category === 'test' ? 'اختبار' :
                                          (rec.recitations_category === 'tilawa' ? 'تلاوة' :
                                            (rec.recitations_category === 'preparation' ? 'تحضير' : 'قراءة'))))}
                                  </span>
                                </TableCell>
                                <TableCell className="text-center font-bold text-lg" dir="rtl">
                                  {rec.recitation_type === 'sorah'
                                    ? `سورة ${rec.surah_name || '?'}${rec.surah_name_end ? ' - ' + rec.surah_name_end : ''}`
                                    : rec.recitation_type === 'pages'
                                      ? `صفحة ${rec.pages_quanity?.[0] || '?'} ${rec.pages_quanity?.[1] ? '- ' + rec.pages_quanity[1] : ''}`
                                      : rec.recitation_type === 'juz'
                                        ? `جزء ${rec.verses_quantity?.[0] || '?'} ${rec.verses_quantity?.[1] ? '- ' + rec.verses_quantity[1] : ''}`
                                        : `${rec.surah_name ? 'سورة ' + rec.surah_name + ' | ' : ''}الآية ${rec.verses_quantity?.[0] || '?'} ${rec.verses_quantity?.[1] ? '- ' + rec.verses_quantity[1] : ''}`
                                  }
                                </TableCell>
                                <TableCell className="text-center">
                                  <span className={`font-bold px-3 py-1 rounded-lg text-xs border ${rec.recitation_mark === 'ممتاز' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                                    (rec.recitation_mark === 'جيد جدًا' || rec.recitation_mark === 'جيد جدا') ? 'bg-green-500/10 text-green-500/80 border-green-500/20' :
                                      (rec.recitation_mark === 'جيد' || rec.recitation_mark === 'مقبول') ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                                        rec.recitation_mark === 'إعادة' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                                          'text-muted-foreground'
                                    }`}>
                                    {rec.recitation_mark || '-'}
                                  </span>
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex justify-center gap-2">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 rounded-lg hover:bg-blue-500/10 hover:text-blue-500 transition-colors"
                                      onClick={() => handleEditRecitation(rec)}
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 rounded-lg hover:bg-red-500/10 hover:text-red-500 transition-colors"
                                      onClick={() => deleteRecitation(rec.id)}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              ) : (
                <form onSubmit={submitRecitation} className="space-y-6 animate-fade-in max-w-2xl mx-auto w-full py-4">

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col space-y-2 order-1">
                      <label className="text-sm font-medium text-foreground">اسم الطالب</label>
                      <select
                        value={recitationForm.student_number}
                        onChange={(e) => setRecitationForm({ ...recitationForm, student_number: e.target.value })}
                        className="select-radio-style text-sm"
                        required
                      >
                        <option value="">اختر الطالب</option>
                        {recitationData.all_students?.map((studentId) => (
                          <option key={studentId} value={studentId}>
                            {recitationData.studentUsernames[studentId] || `طالب ${studentId}`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col space-y-2 order-3 md:order-2">
                      <label className="text-sm font-medium text-foreground">فئة المقرر</label>
                      <select
                        value={recitationForm.subject_category}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRecitationForm({
                            ...recitationForm,
                            subject_category: val,
                            recitations_category: val === 'rashidi' ? 'reading' : 'memorization',
                            recitation_type: val === 'rashidi' ? 'pages' : 'verses'
                          });
                        }}
                        className="select-radio-style text-sm"
                        required
                      >
                        <option value="quran">القرآن الكريم</option>
                        <option value="rashidi">الرشيدي</option>
                      </select>
                    </div>

                    {recitationForm.student_number && (
                      <div className="md:col-span-2 flex flex-col space-y-3 bg-white/5 border border-white/10 rounded-2xl p-5 shadow-sm mt-2 mb-2 order-2 md:order-3">
                        <label className="text-sm font-bold text-primary flex items-center gap-2">
                          <BookOpen className="w-4 h-4" />
                          المقررات السابقة
                        </label>
                        {(() => {
                          const studentRecs = studentRecitationHistory;
                          
                          if (studentRecs.length === 0) {
                            return <span className="text-xs text-muted-foreground font-medium">لا توجد مقررات سابقة مسجلة لهذا الطالب في المنصة بعد.</span>;
                          }

                          return (
                            <div className="flex flex-col gap-3">
                              {studentRecs.map((rec, idx) => (
                                <div key={idx} className="flex items-start gap-3 bg-black/20 p-3 rounded-xl border border-white/5">
                                  <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1.5 shadow-[0_0_8px_rgba(59,130,246,0.8)]"></div>
                                  <div className="flex flex-col flex-1 gap-1">
                                    <span className="font-bold text-foreground text-sm leading-relaxed">
                                      {rec.recitation_type === 'sorah' 
                                        ? `سورة ${rec.surah_name || '?'}${rec.surah_name_end ? ' - ' + rec.surah_name_end : ''}` 
                                        : rec.recitation_type === 'pages' 
                                          ? `صفحة ${rec.pages_quanity?.[0] || '?'} ${rec.pages_quanity?.[1] ? '- ' + rec.pages_quanity[1] : ''}` 
                                          : rec.recitation_type === 'juz' 
                                            ? `جزء ${rec.verses_quantity?.[0] || '?'} ${rec.verses_quantity?.[1] ? '- ' + rec.verses_quantity[1] : ''}` 
                                            : `${rec.surah_name ? 'سورة ' + rec.surah_name + ' | ' : ''}الآية ${rec.verses_quantity?.[0] || '?'} ${rec.verses_quantity?.[1] ? '- ' + rec.verses_quantity[1] : ''}`
                                      } 
                                      <span className="text-muted-foreground mr-1">
                                        ({rec.recitation_mark || 'بدون تقييم'})
                                      </span>
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    <div className="flex flex-col space-y-2 order-4">
                      <label className="text-sm font-medium text-foreground">نوع المقرر</label>
                      <select
                        value={recitationForm.recitations_category}
                        onChange={(e) => setRecitationForm({ ...recitationForm, recitations_category: e.target.value })}
                        className="select-radio-style text-sm"
                        required
                      >
                        {recitationForm.subject_category === 'quran' ? (
                          <>
                            <option value="tilawa">تلاوة</option>
                            <option value="memorization">حفظ</option>
                            <option value="revision">مراجعة</option>
                            <option value="test">اختبار</option>
                          </>
                        ) : (
                          <>
                            <option value="reading">قراءة</option>
                          </>
                        )}
                      </select>
                    </div>

                    <div className="flex flex-col space-y-2 order-5">
                      <label className="text-sm font-medium text-foreground">فئة الحفظ</label>
                      <select
                        value={recitationForm.recitation_type}
                        onChange={(e) => setRecitationForm({ ...recitationForm, recitation_type: e.target.value })}
                        className="select-radio-style text-sm"
                        required
                      >
                        {recitationForm.subject_category === 'quran' ? (
                          <>
                            <option value="verses">آية</option>
                            <option value="pages">صفحة</option>
                            <option value="juz">جزء</option>
                            <option value="sorah">سورة</option>
                          </>
                        ) : (
                          <option value="pages">صفحة</option>
                        )}
                      </select>
                    </div>
                  </div>

                  <div className="p-6 bg-white/5 border border-white/10 rounded-2xl space-y-4">
                    <h4 className="text-lg font-bold text-primary mb-4 flex items-center gap-2">
                      <BookOpen className="w-5 h-5" />
                      {recitationForm.recitation_type === 'verses' ? 'عدد الآيات' :
                        (recitationForm.recitation_type === 'pages' ? 'عدد الصفحات' :
                          (recitationForm.recitation_type === 'juz' ? 'عدد الأجزاء' : 'اسم السورة'))}
                    </h4>
                    {recitationForm.recitation_type === 'sorah' ? (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col space-y-2">
                          <label className="text-sm font-medium text-foreground">اختر السورة</label>
                          <select
                            value={recitationForm.surah_name}
                            onChange={(e) => setRecitationForm({ ...recitationForm, surah_name: e.target.value })}
                            className="select-radio-style text-sm"
                            required={recitationForm.recitation_type === 'sorah'}
                          >
                            <option value="">من السورة</option>
                            {[...SURAHS].reverse().map((surah, idx) => (
                              <option key={idx} value={surah}>{surah}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-col space-y-2">
                          <label className="text-sm font-medium text-foreground">إلى السورة <span className="text-xs text-muted-foreground">(اختياري)</span></label>
                          <select
                            value={recitationForm.surah_name_end}
                            onChange={(e) => setRecitationForm({ ...recitationForm, surah_name_end: e.target.value })}
                            className="select-radio-style text-sm"
                          >
                            <option value="">إلى السورة</option>
                            {[...SURAHS].reverse().map((surah, idx) => (
                              <option key={idx} value={surah}>{surah}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                     ) : (
                      <div className="space-y-4">
                        {recitationForm.recitation_type === 'verses' && (
                          <div className="flex flex-col space-y-2">
                            <label className="text-sm font-medium text-foreground">اسم السورة</label>
                            <select
                              value={recitationForm.surah_name}
                              onChange={(e) => setRecitationForm({ ...recitationForm, surah_name: e.target.value })}
                              className="select-radio-style text-sm"
                              required={recitationForm.recitation_type === 'verses'}
                            >
                              <option value="">اختر السورة</option>
                              {[...SURAHS].reverse().map((surah, idx) => (
                                <option key={idx} value={surah}>{surah}</option>
                              ))}
                            </select>
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-4">
                          <div className="flex flex-col space-y-2">
                            <label className="text-sm font-medium text-foreground">
                              {recitationForm.recitation_type === 'verses' ? 'من الآية' : (recitationForm.recitation_type === 'pages' ? 'من الصفحة' : 'من الجزء')}
                            </label>
                            <input
                              type="number"
                              min="1"
                              max={recitationForm.recitation_type === 'juz' ? "30" : undefined}
                              value={recitationForm.q_start}
                              onChange={(e) => setRecitationForm({ ...recitationForm, q_start: e.target.value })}
                              className="w-full p-3 bg-background/50 border border-border rounded-xl text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-center font-mono text-lg"
                              placeholder="البداية"
                              required={recitationForm.recitation_type !== 'sorah'}
                            />
                          </div>
                          <div className="flex flex-col space-y-2">
                            <label className="text-sm font-medium text-foreground">
                              {recitationForm.recitation_type === 'verses' ? 'إلى الآية' : (recitationForm.recitation_type === 'pages' ? 'إلى الصفحة' : 'إلى الجزء')} <span className="text-xs text-muted-foreground">(اختياري)</span>
                            </label>
                            <input
                              type="number"
                              min="1"
                              max={recitationForm.recitation_type === 'juz' ? "30" : undefined}
                              value={recitationForm.q_end}
                              onChange={(e) => setRecitationForm({ ...recitationForm, q_end: e.target.value })}
                              className="w-full p-3 bg-background/50 border border-border rounded-xl text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-center font-mono text-lg"
                              placeholder="النهاية"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col space-y-2">
                      <label className="text-sm font-medium text-foreground">العلامة</label>
                      <select
                        value={recitationForm.recitation_mark}
                        onChange={(e) => setRecitationForm({ ...recitationForm, recitation_mark: e.target.value })}
                        className="select-radio-style text-sm"
                      >
                        <option value="">اختر التقييم</option>
                        <option value="ممتاز">ممتاز</option>
                        <option value="جيد جدًا">جيد جدًا</option>
                        <option value="جيد">جيد</option>
                        <option value="مقبول">مقبول</option>
                        <option value="إعادة">إعادة</option>
                      </select>
                    </div>

                    <div className="flex flex-col space-y-2">
                      <label className="text-sm font-medium text-foreground">النقاط</label>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          value={recitationForm.points}
                          onChange={(e) => setRecitationForm({ ...recitationForm, points: e.target.value })}
                          className="w-full p-3 bg-background/50 border border-border rounded-xl text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all pl-12"
                          placeholder="أدخل النقاط"
                        />
                        <Trophy className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col space-y-2">
                    <label className="text-sm font-medium text-foreground">ملاحظات</label>
                    <textarea
                      value={recitationForm.notes}
                      onChange={(e) => setRecitationForm({ ...recitationForm, notes: e.target.value })}
                      className="w-full p-3 bg-background/50 border border-border rounded-xl text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all min-h-[100px]"
                      placeholder="اكتب ملاحظات الشيخ هنا..."
                    />
                  </div>

                  {/* إضافة قسم الواجب - ميزة جديدة */}
                  {!editingRecitation && (
                    <div className="flex flex-col space-y-2 p-6 bg-primary/5 border border-primary/10 rounded-2xl">
                      <label className="text-sm font-bold text-primary flex items-center gap-2">
                        <Book className="w-4 h-4" />
                        إضافة واجب جديد (اختياري)
                      </label>
                      <textarea
                        value={recitationForm.homeworkText}
                        onChange={(e) => setRecitationForm({ ...recitationForm, homeworkText: e.target.value })}
                        className="w-full p-3 bg-background/50 border border-primary/20 rounded-xl text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all min-h-[100px] placeholder:text-muted-foreground/40"
                        placeholder="إذا أردت إضافة واجب للطالب، اكتب نص الواجب هنا..."
                      />
                      <p className="text-[10px] text-muted-foreground mt-1">
                        * سيتم تسمية الواجب تلقائياً "واجب يوم" مع تاريخ اليوم الميلادي.
                      </p>
                    </div>
                  )}

                  <div className="flex justify-center gap-4 pt-4">
                    <Button
                      type="submit"
                      size="lg"
                      className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl h-12 shadow-lg shadow-green-500/20"
                    >
                      {editingRecitation ? 'تحديث السجل' : 'حفظ السجل'}
                    </Button>
                    <Button
                      type="button"
                      size="lg"
                      variant="outline"
                      className="flex-1 border-white/10 hover:bg-white/10 rounded-xl h-12"
                      onClick={() => {
                        setShowRecitationForm(false);
                        setEditingRecitation(null);
                      }}
                    >
                      إلغاء الأمر
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
      {/* Modal ملخص كروت الطلاب وتنزيل الـ PDF */}
      <StudentCardSummaryModal
        isOpen={summaryModalOpen}
        onClose={() => {
          setSummaryModalOpen(false);
          setSelectedSummaryLesson(null);
        }}
        lesson={selectedSummaryLesson}
      />
    </div>
  );
};

export default AttendanceMgmt;
