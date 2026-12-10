import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, BookOpen, MessageSquareText } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { useSemesters, NO_SEMESTER } from '@/hooks/useSemesters';
import { SemesterSelect } from '@/components/SemesterSelect';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface RecitationRecord {
    id: string;
    student_number: number;
    lesson_id: number;
    recitations_category: string;
    recitation_type: string;
    verses_quantity: number[];
    pages_quanity: number[];
    recitation_mark?: string | null;
    surah_name?: string | null;
    surah_name_end?: string | null;
    created_at: string;
    notes?: string | null;
    attendance_lessons?: {
        lesson_date: string | null;
    } | null;
}

interface StudentInfo {
    class_name: string;
}

interface StudentRecitationListProps {
    studentId: number;
    headerControls?: React.ReactNode;
}

// Translation helper for all languages
const translations = {
    Ar: {
        recitationRecord: 'سجل التسميع',
        noRecords: 'لا توجد سجلات تسميع حتى الآن',
        class: 'الحلقة',
        category: 'الفئة',
        quantity: 'الكمية',
        type: 'النوع',
        grade: 'العلامة',
        date: 'التاريخ',
        memorization: 'حفظ',
        revision: 'مراجعة',
        test: 'اختبار',
        verses: 'آيات',
        pages: 'صفحات',
        juz: 'أجزاء',
        reading: 'قراءة',
        tilawa: 'تلاوة',
        preparation: 'تحضير',
        notes: 'الملاحظات',
        noteDetails: 'تفاصيل الملاحظة',
        close: 'إغلاق',
        noNotes: 'لا توجد ملاحظات لهذ المقرر',
    },
    En: {
        recitationRecord: 'Recitation Record',
        noRecords: 'No recitation records yet',
        class: 'Class',
        category: 'Category',
        quantity: 'Quantity',
        type: 'Type',
        grade: 'Grade',
        date: 'Date',
        memorization: 'Memorization',
        revision: 'Revision',
        test: 'Test',
        verses: 'Verses',
        pages: 'Pages',
        juz: 'Juz',
        reading: 'Reading',
        tilawa: 'Recitation',
        preparation: 'Preparation',
        notes: 'Notes',
        noteDetails: 'Note Details',
        close: 'Close',
        noNotes: 'No notes for this recitation',
    },
    Tr: {
        recitationRecord: 'Ezberleme Kaydı',
        noRecords: 'Henüz ezberleme kaydı yok',
        class: 'Sınıf',
        category: 'Kategori',
        quantity: 'Miktar',
        type: 'Tür',
        grade: 'Not',
        date: 'Tarih',
        memorization: 'Ezberleme',
        revision: 'Tekrar',
        test: 'Sınav',
        verses: 'Ayetler',
        pages: 'Sayfalar',
        juz: 'Cüzler',
        reading: 'Okuma',
        notes: 'Notlar',
        noteDetails: 'Not Detayları',
        close: 'Kapat',
    },
    De: {
        recitationRecord: 'Rezitationsprotokoll',
        noRecords: 'Noch keine Rezitationsaufzeichnungen',
        class: 'Klasse',
        category: 'Kategorie',
        quantity: 'Menge',
        type: 'Typ',
        grade: 'Note',
        date: 'Datum',
        memorization: 'Auswendiglernen',
        revision: 'Wiederholung',
        test: 'Prüfung',
        verses: 'Verse',
        pages: 'Seiten',
        juz: 'Juz',
        reading: 'Lesen',
        notes: 'Notizen',
        noteDetails: 'Notizdetails',
        close: 'Schließen',
    },
    Ru: {
        recitationRecord: 'Запись чтения',
        noRecords: 'Записей чтения пока нет',
        class: 'Класс',
        category: 'Категория',
        quantity: 'Количество',
        type: 'Тип',
        grade: 'Оценка',
        date: 'Дата',
        memorization: 'Заучивание',
        revision: 'Повторение',
        test: 'Экзамен',
        verses: 'Аяты',
        pages: 'Страницы',
        juz: 'Джузы',
        reading: 'Чтение',
        notes: 'Заметки',
        noteDetails: 'Детали заметки',
        close: 'Закрыть',
    },
};

const StudentRecitationList: React.FC<StudentRecitationListProps> = ({ studentId, headerControls }) => {
    const [recitations, setRecitations] = useState<RecitationRecord[]>([]);
    const [studentInfo, setStudentInfo] = useState<StudentInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedNote, setSelectedNote] = useState<string | null>(null);
    const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
    const { language } = useLanguage();
    const { selectedSemesterId, setSelectedSemesterId } = useSemesters();

    const t = (key: keyof typeof translations.Ar) => {
        return translations[language as keyof typeof translations]?.[key] || translations.En[key];
    };

    useEffect(() => {
        fetchData();
    }, [studentId, selectedSemesterId]);

    const fetchData = async () => {
        if (selectedSemesterId === '') return; // wait for semesters to load
        try {
            setLoading(true);

            // Fetch student info to get class name
            const { data: studentData, error: studentError } = await supabase
                .from('students')
                .select('class_name')
                .eq('student_number', studentId)
                .single();

            if (studentError && studentError.code !== 'PGRST116') {
                console.error('Error fetching student:', studentError);
            } else if (studentData) {
                setStudentInfo(studentData);
            }

            // Fetch recitations with lesson date from attendance_lessons
            let query = supabase
                .from('recitations')
                .select('*, attendance_lessons(lesson_date)')
                .eq('student_number', studentId);

            if (selectedSemesterId !== NO_SEMESTER) {
                // @ts-ignore
                query = query.eq('semester_id', selectedSemesterId);
            }

            const { data, error } = await query;

            if (error) throw error;
            
            // Sort client-side to ensure newest first based on lesson_date
            const sortedData = (data || []).sort((a, b) => {
                const dateA = a.attendance_lessons?.lesson_date || a.created_at;
                const dateB = b.attendance_lessons?.lesson_date || b.created_at;
                return new Date(dateB).getTime() - new Date(dateA).getTime();
            });

            setRecitations(sortedData);
        } catch (error) {
            console.error('Error fetching recitations:', error);
        } finally {
            setLoading(false);
        }
    };

    const getCategoryLabel = (category: string) => {
        switch (category) {
            case 'memorization':
                return t('memorization');
            case 'revision':
                return t('revision');
            case 'test':
                return t('test');
            case 'reading':
                return t('reading');
            case 'tilawa':
                return t('tilawa');
            case 'preparation':
                return t('preparation');
            default:
                return category;
        }
    };

    const getCategoryColor = (category: string) => {
        switch (category) {
            case 'memorization':
                return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
            case 'revision':
                return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
            case 'test':
                return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
            case 'tilawa':
                return 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400';
            case 'preparation':
                return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
            case 'reading':
                return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400';
            default:
                return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
        }
    };

    const getTypeLabel = (type: string) => {
        switch (type) {
            case 'verses':
                return t('verses');
            case 'pages':
                return t('pages');
            case 'juz':
                return t('juz');
            default:
                return type;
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

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString(getDateLocale(), {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    const formatQuantity = (recitation: RecitationRecord) => {
        let quantity = '';

        if (recitation.verses_quantity && recitation.verses_quantity.length > 0) {
            const filtered = recitation.verses_quantity.filter(n => n > 0);
            if (filtered.length === 2) {
                quantity = `${filtered[0]} - ${filtered[1]}`;
            } else if (filtered.length > 0) {
                quantity = filtered.join('، ');
            }
        } else if (recitation.pages_quanity && recitation.pages_quanity.length > 0) {
            const filtered = recitation.pages_quanity.filter(n => n > 0);
            if (filtered.length === 2) {
                quantity = `${filtered[0]} - ${filtered[1]}`;
            } else if (filtered.length > 0) {
                quantity = filtered.join('، ');
            }
        }

        return quantity || '-';
    };

    const getGradeColor = (mark: any) => {
        if (!mark) return 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400';

        if (typeof mark === 'string') {
            if (mark === 'ممتاز') return 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20';
            if (mark === 'جيد جدًا' || mark === 'جيد جدا') return 'bg-green-500/10 text-green-500 border border-green-500/20';
            if (mark === 'جيد' || mark === 'مقبول') return 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20';
            if (mark === 'إعادة') return 'bg-red-500/10 text-red-500 border border-red-500/20';
        }

        const grade = Number(mark);
        if (isNaN(grade)) return 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400';
        if (grade >= 8) return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
        if (grade >= 5) return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <h2 className="text-xl md:text-3xl font-bold text-foreground mb-4 md:mb-6 text-center flex items-center justify-center gap-2 md:gap-3">
                <BookOpen className="w-6 h-6 md:w-8 md:h-8 text-primary" />
                {t('recitationRecord')}
            </h2>

            <div className="flex flex-col gap-3 w-full mb-4 md:mb-6">
                {headerControls}
                <SemesterSelect 
                    selectedSemesterId={selectedSemesterId} 
                    onSemesterChange={setSelectedSemesterId} 
                />
            </div>

            {recitations.length === 0 ? (
                <Card className="bg-card/90 backdrop-blur-sm border-border/30">
                    <CardContent className="p-8 text-center">
                        <BookOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <p className="text-muted-foreground text-lg">{t('noRecords')}</p>
                    </CardContent>
                </Card>
            ) : (
                <Card className="bg-card/90 backdrop-blur-sm border-border/30 overflow-hidden rounded-xl md:rounded-2xl shadow-lg">
                    <div className="overflow-x-auto">
                        <Table className="min-w-[600px] md:min-w-full">
                        <TableHeader>
                            <TableRow className="bg-muted/50">
                                <TableHead className="text-start font-bold py-3 md:py-4 px-3 md:px-4 text-xs md:text-sm">{t('class')}</TableHead>
                                <TableHead className="text-start font-bold py-3 md:py-4 px-3 md:px-4 text-xs md:text-sm">{t('category')}</TableHead>
                                <TableHead className="text-start font-bold py-3 md:py-4 px-3 md:px-4 text-xs md:text-sm whitespace-nowrap">{language === 'Ar' ? 'المقرر' : t('quantity')}</TableHead>
                                <TableHead className="text-start font-bold py-3 md:py-4 px-3 md:px-4 text-xs md:text-sm">{t('date')}</TableHead>
                                <TableHead className="text-center font-bold py-3 md:py-4 px-3 md:px-4 text-xs md:text-sm whitespace-nowrap">{t('grade')}</TableHead>
                                <TableHead className="text-center font-bold py-3 md:py-4 px-3 md:px-4 text-xs md:text-sm">{t('notes')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {recitations.map((recitation) => (
                                <TableRow key={recitation.id} className="transition-colors whitespace-nowrap border-b border-border/10 last:border-0">
                                    <TableCell className="font-medium text-primary py-3 md:py-4 px-3 md:px-4 text-xs md:text-sm">
                                        {studentInfo?.class_name || '-'}
                                    </TableCell>
                                    <TableCell className="py-3 md:py-4 px-3 md:px-4">
                                        <span className={`inline-flex items-center px-1.5 md:px-2.5 py-0.5 md:py-1 rounded-full text-[10px] md:text-xs font-semibold ${getCategoryColor(recitation.recitations_category)}`}>
                                            {getCategoryLabel(recitation.recitations_category)}
                                        </span>
                                    </TableCell>
                                    <TableCell className="font-bold text-sm md:text-lg py-3 md:py-4 px-3 md:px-4" dir="rtl">
                                        {recitation.recitation_type === 'sorah'
                                            ? (language === 'Ar'
                                                ? `سورة ${recitation.surah_name || recitation.verses_quantity?.[0] || '?'}${recitation.surah_name_end ? ' - ' + recitation.surah_name_end : ''}`
                                                : `Surah ${recitation.surah_name || recitation.verses_quantity?.[0] || '?'}${recitation.surah_name_end ? ' - ' + recitation.surah_name_end : ''}`)
                                            : recitation.recitation_type === 'pages'
                                                ? (language === 'Ar' ? `صفحة ` : t('pages') + ' ') + formatQuantity(recitation)
                                                : recitation.recitation_type === 'juz'
                                                    ? (language === 'Ar' ? `جزء ` : t('juz') + ' ') + formatQuantity(recitation)
                                                    : (language === 'Ar' 
                                                        ? `${recitation.surah_name ? 'سورة ' + recitation.surah_name + ' | ' : ''}الآيات ` 
                                                        : (recitation.surah_name ? 'Surah ' + recitation.surah_name + ' | ' : '') + t('verses') + ' ') + formatQuantity(recitation)
                                        }
                                    </TableCell>
                                    <TableCell className="text-[10px] md:text-xs text-muted-foreground py-3 md:py-4 px-3 md:px-4">
                                        {formatDate(recitation.attendance_lessons?.lesson_date || recitation.created_at)}
                                    </TableCell>
                                    <TableCell className="py-3 md:py-4 px-3 md:px-4 text-center">
                                        <div className="flex justify-center items-center">
                                            <span className={`inline-flex items-center justify-center min-w-[32px] md:min-w-[40px] px-2 md:px-4 py-1.5 md:py-2 rounded-full text-xs md:text-sm font-bold shadow-sm ${getGradeColor(recitation.recitation_mark)}`}>
                                                {recitation.recitation_mark != null ? recitation.recitation_mark : '-'}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center py-3 md:py-4 px-3 md:px-4">
                                        {recitation.notes ? (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                    setSelectedNote(recitation.notes || '');
                                                    setIsNoteModalOpen(true);
                                                }}
                                                className="h-8 w-8 md:h-9 md:w-9 p-0 rounded-full bg-primary/10 hover:bg-primary/20 text-primary transition-all duration-300"
                                            >
                                                <MessageSquareText className="w-4 h-4 md:w-5 md:h-5" />
                                            </Button>
                                        ) : (
                                            <span className="text-muted-foreground/30">—</span>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </Card>
            )}

            <Dialog open={isNoteModalOpen} onOpenChange={setIsNoteModalOpen}>
                <DialogContent className="sm:max-w-[425px] bg-card border-primary/20 shadow-2xl rounded-2xl md:rounded-3xl p-6 md:p-8 backdrop-blur-xl">
                    <DialogHeader className="mb-4">
                        <DialogTitle className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2 md:gap-3">
                            <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                <MessageSquareText className="w-5 h-5 md:w-6 md:h-6" />
                            </div>
                            {t('noteDetails')}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="py-4 md:py-6">
                        <div className="bg-muted/30 rounded-xl md:rounded-2xl p-4 md:p-6 border border-border/50 text-foreground leading-relaxed text-sm md:text-base whitespace-pre-wrap font-medium">
                            {selectedNote}
                        </div>
                    </div>
                    <DialogFooter className="mt-4">
                        <Button 
                            onClick={() => setIsNoteModalOpen(false)}
                            className="w-full md:w-auto rounded-xl px-8 py-2 md:py-3 font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300 active:scale-95"
                        >
                            {t('close')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default StudentRecitationList;
