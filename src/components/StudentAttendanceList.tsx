import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Calendar, CheckCircle, XCircle, HelpCircle } from 'lucide-react';
import { useLanguage, Language } from '@/hooks/useLanguage';
import { useSemesters, NO_SEMESTER } from '@/hooks/useSemesters';
import { SemesterSelect } from '@/components/SemesterSelect';
import { PaginationControl } from '@/components/ui/PaginationControl';

interface AttendanceRecord {
    id: number;
    lesson_date: string | null;
    lesson_day: string | null;
    class_name: string | null;
    students_here: number[] | null;
    students_absent: number[] | null;
    students_excused: number[] | null;
    created_at: string;
}

interface StudentInfo {
    class_name: string;
}

interface StudentAttendanceListProps {
    studentId: number;
    className?: string;
    headerControls?: React.ReactNode;
}

// Translation helper for all languages
const translations = {
    Ar: {
        attendanceRecord: 'سجل الحضور',
        noRecords: 'لا توجد سجلات حضور حتى الآن',
        daysPresent: 'أيام الحضور',
        daysAbsent: 'أيام الغياب',
        attendanceRate: 'نسبة الحضور',
        present: 'حاضر',
        absent: 'غائب',
        excused: 'غائب بعذر',
        daysExcused: 'أيام الغياب بعذر',
        undefined: 'غير محدد',
        notSpecified: 'غير محدد',
        sunday: 'الأحد',
        monday: 'الاثنين',
        tuesday: 'الثلاثاء',
        wednesday: 'الأربعاء',
        thursday: 'الخميس',
        friday: 'الجمعة',
        saturday: 'السبت',
    },
    En: {
        attendanceRecord: 'Attendance Record',
        noRecords: 'No attendance records yet',
        daysPresent: 'Days Present',
        daysAbsent: 'Days Absent',
        attendanceRate: 'Attendance Rate',
        present: 'Present',
        absent: 'Absent',
        excused: 'Absent with excuse',
        daysExcused: 'Days Excused',
        undefined: 'Undefined',
        notSpecified: 'Not specified',
        sunday: 'Sunday',
        monday: 'Monday',
        tuesday: 'Tuesday',
        wednesday: 'Wednesday',
        thursday: 'Thursday',
        friday: 'Friday',
        saturday: 'Saturday',
    },
    Tr: {
        attendanceRecord: 'Devam Kaydı',
        noRecords: 'Henüz devam kaydı yok',
        daysPresent: 'Mevcut Günler',
        daysAbsent: 'Devamsız Günler',
        attendanceRate: 'Devam Oranı',
        present: 'Mevcut',
        absent: 'Devamsız',
        undefined: 'Belirsiz',
        notSpecified: 'Belirtilmemiş',
        sunday: 'Pazar',
        monday: 'Pazartesi',
        tuesday: 'Salı',
        wednesday: 'Çarşamba',
        thursday: 'Perşembe',
        friday: 'Cuma',
        saturday: 'Cumartesi',
    },
    De: {
        attendanceRecord: 'Anwesenheitsprotokoll',
        noRecords: 'Noch keine Anwesenheitsaufzeichnungen',
        daysPresent: 'Anwesende Tage',
        daysAbsent: 'Abwesende Tage',
        attendanceRate: 'Anwesenheitsrate',
        present: 'Anwesend',
        absent: 'Abwesend',
        undefined: 'Undefiniert',
        notSpecified: 'Nicht angegeben',
        sunday: 'Sonntag',
        monday: 'Montag',
        tuesday: 'Dienstag',
        wednesday: 'Mittwoch',
        thursday: 'Donnerstag',
        friday: 'Freitag',
        saturday: 'Samstag',
    },
    Ru: {
        attendanceRecord: 'Запись посещаемости',
        noRecords: 'Записей посещаемости пока нет',
        daysPresent: 'Дни присутствия',
        daysAbsent: 'Дни отсутствия',
        attendanceRate: 'Процент посещаемости',
        present: 'Присутствует',
        absent: 'Отсутствует',
        undefined: 'Не определено',
        notSpecified: 'Не указано',
        sunday: 'Воскресенье',
        monday: 'Понедельник',
        tuesday: 'Вторник',
        wednesday: 'Среда',
        thursday: 'Четверг',
        friday: 'Пятница',
        saturday: 'Суббота',
    },
};

const StudentAttendanceList: React.FC<StudentAttendanceListProps> = ({ studentId, className, headerControls }) => {
    const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [recordsPage, setRecordsPage] = useState(1);
    const { language } = useLanguage();
    const { selectedSemesterId, setSelectedSemesterId } = useSemesters();

    const t = (key: keyof typeof translations.Ar) => {
        return translations[language as keyof typeof translations]?.[key] || translations.En[key];
    };

    useEffect(() => {
        setRecordsPage(1);
        fetchAttendance();
    }, [studentId, className, selectedSemesterId]);

    const fetchAttendance = async () => {
        if (selectedSemesterId === '') return; // wait for semesters to load
        
        try {
            setLoading(true);

            let query = supabase
                .from('attendance_lessons')
                .select('*')
                .order('lesson_date', { ascending: false });

            if (className) {
                query = query.eq('class_name', className);
            }

            if (selectedSemesterId !== NO_SEMESTER) {
                // @ts-ignore
                query = query.eq('semester_id', selectedSemesterId);
            }

            const { data, error } = await query;

            if (error) throw error;
            setAttendanceRecords(data || []);
        } catch (error) {
            console.error('Error fetching attendance:', error);
        } finally {
            setLoading(false);
        }
    };

    const getAttendanceStatus = (record: AttendanceRecord): 'present' | 'absent' | 'excused' | 'undefined' => {
        if (record.students_here?.includes(studentId)) {
            return 'present';
        } else if (record.students_absent?.includes(studentId)) {
            return 'absent';
        } else if (record.students_excused?.includes(studentId)) {
            return 'excused';
        }
        return 'undefined';
    };

    const getStatusLabel = (status: 'present' | 'absent' | 'excused' | 'undefined') => {
        return t(status as any);
    };

    const getStatusIcon = (status: 'present' | 'absent' | 'excused' | 'undefined') => {
        switch (status) {
            case 'present':
                return <CheckCircle className="w-5 h-5 text-green-500" />;
            case 'absent':
                return <XCircle className="w-5 h-5 text-red-500" />;
            case 'excused':
                return <HelpCircle className="w-5 h-5 text-orange-500" />;
            case 'undefined':
                return <HelpCircle className="w-5 h-5 text-yellow-500" />;
        }
    };

    const getStatusColor = (status: 'present' | 'absent' | 'excused' | 'undefined') => {
        switch (status) {
            case 'present':
                return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-300 dark:border-green-700';
            case 'absent':
                return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-300 dark:border-red-700';
            case 'excused':
                return 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 border-orange-300 dark:border-orange-700';
            case 'undefined':
                return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 border-yellow-300 dark:border-yellow-700';
        }
    };

    const getDateLocale = () => {
        switch (language) {
            case 'Ar': return 'ar-SA';
            case 'Tr': return 'tr-TR';
            case 'De': return 'de-DE';
            case 'Ru': return 'ru-RU';
            default: return 'en-US';
        }
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return t('notSpecified');
        const date = new Date(dateString);
        return date.toLocaleDateString(getDateLocale(), {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            calendar: 'gregory',
        });
    };

    const getDayLabel = (day: string | null) => {
        if (!day) return '';

        // Map Arabic day names to English keys
        const arabicToEnglish: { [key: string]: string } = {
            'الأحد': 'sunday',
            'الاحد': 'sunday',
            'الاثنين': 'monday',
            'الإثنين': 'monday',
            'الثلاثاء': 'tuesday',
            'الأربعاء': 'wednesday',
            'الاربعاء': 'wednesday',
            'الخميس': 'thursday',
            'الجمعة': 'friday',
            'السبت': 'saturday',
        };

        // Try to find the day key
        let dayKey = day.toLowerCase();

        // If it's Arabic, convert to English key
        if (arabicToEnglish[day]) {
            dayKey = arabicToEnglish[day];
        }

        const translatedDay = translations[language as keyof typeof translations]?.[dayKey as keyof typeof translations.Ar];
        return translatedDay || day;
    };

    // Filter records that include this student
    const relevantRecords = attendanceRecords.filter(record =>
        record.students_here?.includes(studentId) ||
        record.students_absent?.includes(studentId) ||
        record.students_excused?.includes(studentId)
    );

    // Calculate attendance statistics
    const presentCount = relevantRecords.filter(r => getAttendanceStatus(r) === 'present').length;
    const absentCount = relevantRecords.filter(r => getAttendanceStatus(r) === 'absent').length;
    const excusedCount = relevantRecords.filter(r => getAttendanceStatus(r) === 'excused').length;
    const attendanceRate = relevantRecords.length > 0
        ? Math.round((presentCount / relevantRecords.length) * 100)
        : 0;

    const RECORDS_PAGE_SIZE = 20;
    const recordsTotalPages = Math.ceil(relevantRecords.length / RECORDS_PAGE_SIZE);
    const paginatedRecords = relevantRecords.slice((recordsPage - 1) * RECORDS_PAGE_SIZE, recordsPage * RECORDS_PAGE_SIZE);

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-4 md:space-y-6">
            <h2 className="text-xl md:text-3xl font-bold text-foreground mb-4 md:mb-6 text-center flex items-center justify-center gap-2 md:gap-3">
                <Calendar className="w-6 h-6 md:w-8 md:h-8 text-primary" />
                {t('attendanceRecord')}
            </h2>



            {/* Statistics Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-4 md:mb-6">
                <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 col-span-1">
                    <CardContent className="p-3 md:p-4 text-center">
                        <div className="flex flex-col items-center justify-center gap-1 mb-1">
                            <CheckCircle className="w-5 h-5 md:w-6 md:h-6 text-green-600" />
                            <span className="text-lg md:text-2xl font-bold text-green-700 dark:text-green-400">{presentCount}</span>
                        </div>
                        <p className="text-[10px] md:text-sm text-green-600 dark:text-green-400">{t('daysPresent')}</p>
                    </CardContent>
                </Card>
                <Card className="bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 col-span-1">
                    <CardContent className="p-3 md:p-4 text-center">
                        <div className="flex flex-col items-center justify-center gap-1 mb-1">
                            <XCircle className="w-5 h-5 md:w-6 md:h-6 text-red-600" />
                            <span className="text-lg md:text-2xl font-bold text-red-700 dark:text-red-400">{absentCount}</span>
                        </div>
                        <p className="text-[10px] md:text-sm text-red-600 dark:text-red-400">{t('daysAbsent')}</p>
                    </CardContent>
                </Card>
                <Card className="bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800 col-span-1">
                    <CardContent className="p-3 md:p-4 text-center">
                        <div className="flex flex-col items-center justify-center gap-1 mb-1">
                            <HelpCircle className="w-5 h-5 md:w-6 md:h-6 text-orange-600" />
                            <span className="text-lg md:text-2xl font-bold text-orange-700 dark:text-orange-400">{excusedCount}</span>
                        </div>
                        <p className="text-[10px] md:text-sm text-orange-600 dark:text-orange-400">{t('daysExcused') as string}</p>
                    </CardContent>
                </Card>
                <Card className="bg-primary/10 border-primary/20 col-span-1">
                    <CardContent className="p-3 md:p-4 text-center">
                        <div className="flex items-center justify-center gap-2 mb-1">
                            <span className="text-xl md:text-2xl font-bold text-primary">{attendanceRate}%</span>
                        </div>
                        <p className="text-[10px] md:text-sm text-primary">{t('attendanceRate')}</p>
                    </CardContent>
                </Card>
            </div>

            <div className="flex flex-col gap-3 w-full mb-4 md:mb-6">
                {headerControls}
                <SemesterSelect 
                    selectedSemesterId={selectedSemesterId} 
                    onSemesterChange={setSelectedSemesterId} 
                />
            </div>

            {relevantRecords.length === 0 ? (
                <Card className="bg-card/90 backdrop-blur-sm border-border/30">
                    <CardContent className="p-8 text-center">
                        <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <p className="text-muted-foreground text-lg">{t('noRecords')}</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-3 md:gap-4">
                    {paginatedRecords.map((record) => {
                        const status = getAttendanceStatus(record);
                        return (
                            <Card
                                key={record.id}
                                className={`border transition-all hover:shadow-md ${getStatusColor(status)}`}
                            >
                                <CardContent className="p-3 md:p-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-3 md:gap-4 overflow-hidden">
                                            <div className="shrink-0">{getStatusIcon(status)}</div>
                                            <div className="overflow-hidden">
                                                <p className="font-semibold text-sm md:text-lg truncate">
                                                    {formatDate(record.lesson_date)}
                                                </p>
                                                {record.lesson_day && (
                                                    <p className="text-[10px] md:text-sm opacity-75">
                                                        {getDayLabel(record.lesson_day)}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="text-end shrink-0">
                                            <span className={`inline-flex items-center px-2 md:px-3 py-0.5 md:py-1 rounded-full text-[10px] md:text-sm font-medium ${status === 'present'
                                                ? 'bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200'
                                                : status === 'absent'
                                                    ? 'bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200'
                                                    : status === 'excused'
                                                        ? 'bg-orange-200 dark:bg-orange-800 text-orange-800 dark:text-orange-200'
                                                        : 'bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-200'
                                                }`}>
                                                {getStatusLabel(status)}
                                            </span>
                                            {record.class_name && (
                                                <p className="text-[10px] mt-1 opacity-75 md:hidden lg:block truncate max-w-[80px] md:max-w-none">
                                                    {record.class_name}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {!loading && relevantRecords.length > 0 && (
                <PaginationControl
                    currentPage={recordsPage}
                    totalPages={recordsTotalPages}
                    totalItems={relevantRecords.length}
                    pageSize={RECORDS_PAGE_SIZE}
                    onPageChange={setRecordsPage}
                />
            )}
        </div>
    );
};

export default StudentAttendanceList;
