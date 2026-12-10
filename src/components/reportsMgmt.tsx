import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/hooks/useLanguage';
import { supabase } from '@/integrations/supabase/client';
import { Calendar, CalendarRange, Download, FileText, Loader2, Send, X, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import RTLArabic from 'rtl-arabic';
import { useSemesters, NO_SEMESTER } from '@/hooks/useSemesters';
import { SemesterSelect } from '@/components/SemesterSelect';
import { useConfirm } from '@/components/app';


interface Class {
    id: string;
    class_name: string | null;
}

interface Student {
    id: string;
    username: string;
    first_name: string;
    last_name: string;
    class_name: string;
    student_number: number;
}

interface Report {
    id: number;
    students_name: string;
    recitation_type: string;
    verses_quantity: number[];
    pages_quantity: number[];
    homework: string;
    points: number;
    teacher_name: string;
    note: string;
    created_at: string;
}

const ReportsMgmt = () => {
    const { t, language } = useLanguage();
    const [confirm, confirmDialog] = useConfirm();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [reportType, setReportType] = useState<'weekly' | 'monthly'>('weekly');

    const { selectedSemesterId, setSelectedSemesterId } = useSemesters();

    // Download Feature States
    const [showDownloadPopup, setShowDownloadPopup] = useState(false);
    const [reports, setReports] = useState<Report[]>([]);
    const [loadingReports, setLoadingReports] = useState(false);

    // State for form fields
    const [classes, setClasses] = useState<Class[]>([]);
    const [students, setStudents] = useState<Student[]>([]);
    const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);

    const [selectedClass, setSelectedClass] = useState('');
    const [selectedStudent, setSelectedStudent] = useState('');
    const [selectedStudentNumber, setSelectedStudentNumber] = useState<number | null>(null);
    const [homework, setHomework] = useState('');
    const [points, setPoints] = useState('');
    const [notes, setNotes] = useState('');
    // State for multiple curriculums
    interface RecitationEntry {
        subject: 'quran' | 'rashidi';
        category: string; // memorization, revision, test, reading, tilawa, etc.
        type: 'verses' | 'pages' | 'juz';
        quantity: string;
    }
    const [recitationEntries, setRecitationEntries] = useState<RecitationEntry[]>([]);

    // Legacy single entry states (for backward compatibility in form submission)
    const [recitationType, setRecitationType] = useState('');
    const [recitationQuantity, setRecitationQuantity] = useState('');
    const [recitationUnit, setRecitationUnit] = useState<'verses' | 'pages'>('verses');

    // Fetch classes on component mount
    useEffect(() => {
        fetchClasses();
        fetchStudents();
    }, []);

    const fetchClasses = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('classes')
                .select('id, class_name')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setClasses(data || []);
        } catch (error: any) {
            console.error('Error fetching classes:', error);
            toast({
                title: language === 'Ar' ? 'خطأ' : 'Error',
                description: language === 'Ar' ? 'فشل في تحميل الحلقات' : 'Failed to load classes',
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    const fetchStudents = async () => {
        try {
            const { data, error } = await supabase
                .from('students')
                .select('id, username, first_name, last_name, class_name, student_number')
                .order('first_name');

            if (error) throw error;
            setStudents(data || []);
        } catch (error: any) {
            console.error('Error fetching students:', error);
            toast({
                title: language === 'Ar' ? 'خطأ' : 'Error',
                description: language === 'Ar' ? 'فشل في تحميل الطلاب' : 'Failed to load students',
                variant: 'destructive',
            });
        }
    };

    // Filter students when class is selected
    useEffect(() => {
        if (selectedClass) {
            const filtered = students.filter(student => student.class_name === selectedClass);
            setFilteredStudents(filtered);
            setSelectedStudent('');
            setSelectedStudentNumber(null);
        } else {
            setFilteredStudents([]);
            setSelectedStudent('');
            setSelectedStudentNumber(null);
        }
    }, [selectedClass, students]);

    // Fetch last recitation when student is selected or report type changes
    useEffect(() => {
        if (selectedStudentNumber) {
            fetchLastRecitation(selectedStudentNumber);
        }
    }, [selectedStudentNumber, reportType]);

    const fetchLastRecitation = async (studentNumber: number) => {
        try {
            const daysAgo = new Date();
            const days = reportType === 'weekly' ? 7 : 30;
            daysAgo.setDate(daysAgo.getDate() - days);

            // 1. Fetch ALL recitations for the student in the period
            const { data, error } = await supabase
                .from('recitations')
                .select('recitations_category, recitation_type, verses_quantity, pages_quanity, created_at, attendance_lessons(id)')
                .eq('student_number', studentNumber)
                .gte('created_at', daysAgo.toISOString())
                .order('created_at', { ascending: false });

            if (error && error.code !== 'PGRST116') {
                throw error;
            }

            // 2. Fetch points for the student in the period
            const { data: pointsData, error: pointsError } = await (supabase
                .from('student_points' as any) as any)
                .select('points')
                .eq('student_number', studentNumber)
                .gte('created_at', daysAgo.toISOString());

            if (!pointsError && pointsData) {
                const totalPoints = pointsData.reduce((sum: number, p: any) => sum + (p.points || 0), 0);
                setPoints(totalPoints.toString());
            } else {
                setPoints('0');
            }

            if (data && data.length > 0) {
                // Group by subject, category and aggregate quantities
                const entriesMap: Map<string, RecitationEntry> = new Map();

                data.forEach(record => {
                    const category = record.recitations_category || 'memorization';
                    const subject = category === 'reading' ? 'rashidi' : 'quran';
                    const type = record.recitation_type as 'verses' | 'pages' | 'juz' || 'verses';

                    // Get quantity based on type
                    let quantity = '';
                    if (type === 'pages' && record.pages_quanity && record.pages_quanity.length > 0) {
                        const filtered = record.pages_quanity.filter(p => p !== 0);
                        quantity = filtered.length === 2 ? `${filtered[0]}-${filtered[1]}` : filtered.join(', ');
                    } else if ((type === 'verses' || type === 'juz') && record.verses_quantity && record.verses_quantity.length > 0) {
                        const filtered = record.verses_quantity.filter(v => v !== 0);
                        quantity = filtered.length === 2 ? `${filtered[0]}-${filtered[1]}` : filtered.join(', ');
                    }

                    const key = `${subject}_${category}_${type}`;
                    if (!entriesMap.has(key)) {
                        entriesMap.set(key, { subject, category, type, quantity });
                    } else {
                        // Append quantity if there are more records of the same type
                        const existing = entriesMap.get(key)!;
                        if (quantity && !existing.quantity.includes(quantity)) {
                            existing.quantity = existing.quantity ? `${existing.quantity}، ${quantity}` : quantity;
                        }
                    }
                });

                const entries = Array.from(entriesMap.values());
                setRecitationEntries(entries);

                // Also set legacy single values for backward compatibility
                if (entries.length > 0) {
                    setRecitationType(entries[0].category);
                    setRecitationUnit(entries[0].type === 'pages' ? 'pages' : 'verses');
                    setRecitationQuantity(entries[0].quantity);
                }

                toast({
                    title: language === 'Ar' ? 'تم التحميل' : 'Loaded',
                    description: language === 'Ar'
                        ? `تم تحميل ${entries.length} مقرر ونقاط الطالب (${reportType === 'weekly' ? 'آخر 7 أيام' : 'آخر 30 يوم'})`
                        : `Loaded ${entries.length} curriculum(s) and student points (last ${reportType === 'weekly' ? '7 days' : '30 days'})`,
                });
            } else {
                setRecitationEntries([]);
                setRecitationType('');
                setRecitationQuantity('');
                setRecitationUnit('verses');
            }
        } catch (error: any) {
            console.error('Error fetching last recitation or points:', error);
            setRecitationEntries([]);
            setRecitationType('');
            setRecitationQuantity('');
            setRecitationUnit('verses');
            setPoints('0');
        }
    };

    const handleStudentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const username = e.target.value;
        setSelectedStudent(username);
        const student = filteredStudents.find(s => s.username === username);
        if (student) {
            setSelectedStudentNumber(student.student_number);
        } else {
            setSelectedStudentNumber(null);
        }
    };

    const handleSubmit = async () => {
        // Validation - support multiple entries
        const hasValidEntries = recitationEntries.length > 0 &&
            recitationEntries.some(entry => entry.quantity.trim() !== '');
        const hasLegacyEntry = recitationType && recitationQuantity;

        if (!selectedClass || !selectedStudent || !homework || !points || (!hasValidEntries && !hasLegacyEntry)) {
            toast({
                title: language === 'Ar' ? 'خطأ' : 'Error',
                description: language === 'Ar' ? 'الرجاء ملء جميع الحقول المطلوبة' : 'Please fill all required fields',
                variant: 'destructive',
            });
            return;
        }

        const pointsNum = parseInt(points);
        if (isNaN(pointsNum) || pointsNum < 0 || pointsNum > 1000) {
            toast({
                title: language === 'Ar' ? 'خطأ' : 'Error',
                description: language === 'Ar' ? 'النقاط يجب أن تكون بين 0 و 1000' : 'Points must be between 0 and 1000',
                variant: 'destructive',
            });
            return;
        }

        setSubmitting(true);

        try {
            // Get teacher username from students table using selected student
            const { data: studentData, error: studentError } = await supabase
                .from('students')
                .select('class_name')
                .eq('username', selectedStudent)
                .single();

            if (studentError) throw studentError;

            // Get teacher from class
            const { data: classData, error: classError } = await supabase
                .from('classes')
                .select('teacher_id')
                .eq('class_name', studentData.class_name)
                .single();

            if (classError) throw classError;

            // Get teacher username
            const { data: teacherData, error: teacherError } = await supabase
                .from('teachers')
                .select('username, name')
                .eq('id', classData.teacher_id)
                .single();

            if (teacherError) throw teacherError;

            if (!teacherData) {
                throw new Error('Teacher not found');
            }

            // Process and aggregate all recitation entries
            const parseQuantity = (q: string) => q.split(',')
                .map(v => parseInt(v.trim()))
                .filter(v => !isNaN(v) && v > 0);

            let versesArray: number[] = [];
            let pagesArray: number[] = [];

            // Determine main type (fallback to recitationType or first entry's category)
            let mainType = recitationType;

            if (recitationEntries.length > 0) {
                mainType = recitationEntries[0].category;

                recitationEntries.forEach(entry => {
                    const parsed = parseQuantity(entry.quantity);
                    if (parsed.length === 0) return;

                    if (entry.type === 'verses') {
                        if (versesArray.length > 0) versesArray.push(-1); // Separator for multiple entries
                        versesArray.push(...parsed);
                    } else {
                        if (pagesArray.length > 0) pagesArray.push(-1); // Separator
                        pagesArray.push(...parsed);
                    }
                });
            } else if (recitationQuantity) {
                // Single entry fallback
                const parsed = parseQuantity(recitationQuantity);
                if (parsed.length > 0) {
                    if (recitationUnit === 'verses') versesArray = parsed;
                    else pagesArray = parsed;
                }
            }

            if (versesArray.length === 0 && pagesArray.length === 0) {
                toast({
                    title: language === 'Ar' ? 'خطأ' : 'Error',
                    description: language === 'Ar' ? 'الرجاء إدخال كمية التسميع بشكل صحيح' : 'Please enter recitation quantity correctly',
                    variant: 'destructive',
                });
                return;
            }

            // Get teacher full name
            const teacherFullName = teacherData.name || teacherData.username;

            // Insert report
            const insertData: any = {
                    students_name: selectedStudent,
                    recitation_type: mainType,
                    verses_quantity: versesArray.length > 0 ? versesArray : [0],
                    pages_quantity: pagesArray.length > 0 ? pagesArray : [0],
                    homework: homework,
                    points: pointsNum,
                    teacher_name: teacherFullName,
                    note: notes || '',
            };
            if (selectedSemesterId !== NO_SEMESTER) insertData.semester_id = selectedSemesterId;

            const { error: insertError } = await supabase
                .from('reports')
                .insert(insertData);

            if (insertError) throw insertError;

            toast({
                title: language === 'Ar' ? 'نجح' : 'Success',
                description: language === 'Ar' ? 'تم إضافة التقرير بنجاح' : 'Report added successfully',
            });

            // Reset form
            setSelectedClass('');
            setSelectedStudent('');
            setSelectedStudentNumber(null);
            setHomework('');
            setPoints('');
            setNotes('');
            setRecitationEntries([]);
            setRecitationType('');
            setRecitationQuantity('');
            setRecitationUnit('verses');

        } catch (error: any) {
            console.error('Error submitting report:', error);
            toast({
                title: language === 'Ar' ? 'خطأ' : 'Error',
                description: language === 'Ar' ? `فشل في إضافة التقرير: ${error.message}` : `Failed to add report: ${error.message}`,
                variant: 'destructive',
            });
        } finally {
            setSubmitting(false);
        }
    };

    // Fetch all reports
    const fetchReports = async () => {
        try {
            setLoadingReports(true);
            let query = supabase
                .from('reports')
                .select('*')
                .order('created_at', { ascending: false });
            
            if (selectedSemesterId !== NO_SEMESTER) {
                query = query.eq('semester_id', selectedSemesterId);
            }
            
            const { data, error } = await query;

            if (error) throw error;
            setReports(data || []);
            setShowDownloadPopup(true);
        } catch (error: any) {
            console.error('Error fetching reports:', error);
            toast({
                title: language === 'Ar' ? 'خطأ' : 'Error',
                description: error.message,
                variant: 'destructive',
            });
        } finally {
            setLoadingReports(false);
        }
    };

    const deleteReport = async (id: any) => {
        if (!(await confirm({ title: t('dlgDeleteReport'), description: t('dlgCannotUndo'), tone: 'danger', confirmLabel: t('delete') }))) return;

        try {
            const { error } = await supabase
                .from('reports')
                .delete()
                .eq('id', id);

            if (error) throw error;

            toast({
                title: language === 'Ar' ? 'تم بنجاح' : 'Success',
                description: language === 'Ar' ? 'تم حذف التقرير بنجاح' : 'Report deleted successfully',
            });

            setReports(prev => prev.filter(r => r.id !== id));
        } catch (error: any) {
            console.error('Error deleting report:', error);
            toast({
                title: language === 'Ar' ? 'خطأ' : 'Error',
                description: error.message,
                variant: 'destructive',
            });
        }
    };

    // Generate PDF for a specific report using html2canvas and jsPDF
    // This approach lets the browser handle Arabic text rendering correctly
    const generatePDF = async (report: Report) => {
        try {
            // Get student display name
            const studentObj = students.find(s => s.username === report.students_name);
            const studentDisplayName = studentObj
                ? `${studentObj.first_name} ${studentObj.last_name}`
                : report.students_name;

            // Format dates
            const date = new Date(report.created_at);
            const dateGregorian = date.toLocaleDateString('ar-EG', {
                year: 'numeric', month: 'long', day: 'numeric'
            });
            const dateHijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
                year: 'numeric', month: 'long', day: 'numeric'
            }).format(date);

            // Build achievement text
            const getCategoryAr = (cat: string) => {
                const labels: Record<string, string> = {
                    memorization: 'حفظ', revision: 'مراجعة', test: 'اختبار',
                    tilawa: 'تلاوة', preparation: 'تحضير', reading: 'قراءة'
                };
                return labels[cat] || cat;
            };

            const processGroupedArray = (arr: number[]) => {
                const groups: number[][] = [];
                let currentGroup: number[] = [];
                arr.forEach(num => {
                    if (num === -1) {
                        if (currentGroup.length > 0) groups.push(currentGroup);
                        currentGroup = [];
                    } else if (num !== 0) {
                        currentGroup.push(num);
                    }
                });
                if (currentGroup.length > 0) groups.push(currentGroup);
                return groups;
            };

            const versesGroups = report.verses_quantity ? processGroupedArray(report.verses_quantity) : [];
            const pagesGroups = report.pages_quantity ? processGroupedArray(report.pages_quantity) : [];
            const achievementLines: string[] = [];
            const typeAr = getCategoryAr(report.recitation_type);

            versesGroups.forEach((group) => {
                const versesText = group.length === 2 ? `${group[0]}-${group[1]}` : group.join('، ');
                achievementLines.push(`${typeAr}: ${versesText} آية`);
            });
            pagesGroups.forEach((group) => {
                const pagesText = group.length === 2 ? `${group[0]}-${group[1]}` : group.join('، ');
                achievementLines.push(`${versesGroups.length > 0 ? 'مراجعة' : typeAr}: ${pagesText} صفحة`);
            });

            const achievementText = achievementLines.join(' | ') || 'لا يوجد';
            const homeworkText = report.homework.length > 50
                ? report.homework.substring(0, 47) + '...'
                : report.homework;
            const noteText = report.note
                ? (report.note.length > 50 ? report.note.substring(0, 47) + '...' : report.note)
                : '';

            // Create hidden container for rendering - EXACT match to PDF template
            const container = document.createElement('div');
            container.style.cssText = `
                position: fixed; left: -9999px; top: 0;
                width: 595px; height: 842px;
            `;

            container.innerHTML = `
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;700&display=swap');
                    * { box-sizing: border-box; margin: 0; padding: 0; }
                    .report-page {
                        width: 595px; height: 842px;
                        background: linear-gradient(180deg, #e3f0f5 0%, #d5e8dc 50%, #c8dfc8 100%);
                        font-family: 'IBM Plex Sans Arabic', sans-serif;
                        direction: rtl; padding: 30px 50px;
                        display: flex; flex-direction: column;
                    }
                    .header {
                        text-align: center; margin-bottom: 10px;
                    }
                    .logo {
                        width: 150px; height: 150px; margin: 0 auto 5px;
                    }
                    .logo img {
                        width: 100%; height: 100%; object-fit: contain;
                        image-rendering: -webkit-optimize-contrast;
                        image-rendering: crisp-edges;
                    }
                    .date-line {
                        font-size: 13px; color: #555; margin-bottom: 8px;
                        direction: rtl; unicode-bidi: embed;
                    }
                    .title {
                        font-size: 34px; font-weight: 700;
                        color: #1a3a5c;
                        font-family: 'IBM Plex Sans Arabic', sans-serif;
                        direction: rtl; unicode-bidi: embed;
                        margin-bottom: 5px;
                    }
                    .content {
                        flex: 1; display: flex; flex-direction: column;
                        gap: 15px; margin-top: 10px;
                        justify-content: flex-start;
                    }
                    .row {
                        display: flex; align-items: center;
                        height: 65px; gap: 0;
                        direction: ltr;
                    }
                    .value-box {
                        flex: 1; height: 100%;
                        background: linear-gradient(180deg, rgba(255,255,255,0.9) 0%, rgba(245,250,245,0.8) 100%);
                        border-radius: 15px 0 0 15px;
                        display: flex; align-items: center;
                        justify-content: flex-start;
                        font-size: 20px; color: #2c4a2c;
                        padding: 0 25px;
                        box-shadow: 0 3px 10px rgba(0,0,0,0.06);
                        direction: rtl; unicode-bidi: embed;
                        text-align: right;
                    }
                    .label-box {
                        min-width: 150px; height: 100%;
                        border-radius: 0 15px 15px 0;
                        display: flex; align-items: center;
                        justify-content: center;
                        font-size: 18px; font-weight: 700;
                        color: white; padding: 0 25px;
                        box-shadow: 0 3px 10px rgba(0,0,0,0.12);
                        direction: rtl; unicode-bidi: embed;
                    }
                    .row-1 .label-box { background: linear-gradient(180deg, #5b8fa8 0%, #4a7a94 100%); }
                    .row-2 .label-box { background: linear-gradient(180deg, #5a9a9a 0%, #4a8585 100%); }
                    .row-3 .label-box { background: linear-gradient(180deg, #5aa088 0%, #4a8a75 100%); }
                    .row-4 .label-box { background: linear-gradient(180deg, #5aaa70 0%, #4a9560 100%); }
                    .row-5 .label-box { background: linear-gradient(180deg, #5ab058 0%, #4a9a4a 100%); }
                    .footer {
                        margin-top: 15px; padding-top: 10px;
                        text-align: right; font-size: 14px; color: #444;
                        direction: rtl; unicode-bidi: embed;
                    }
                    .footer-line { margin-bottom: 5px; font-weight: 600; }
                </style>
                <div class="report-page">
                    <div class="header">
                        <div class="logo">
                            <img src="/media/Nur-Rahman.webp" alt="Logo" crossorigin="anonymous" />
                        </div>
                        <div class="date-line">${dateHijri} | ${dateGregorian}</div>
                        <div class="title">التقرير الأسبوعي</div>
                    </div>
                    <div class="content">
                        <div class="row row-1">
                            <div class="value-box">${studentDisplayName}</div>
                            <div class="label-box">اسم الطالب</div>
                        </div>
                        <div class="row row-2">
                            <div class="value-box">${report.points}</div>
                            <div class="label-box">رصيد النقاط</div>
                        </div>
                        <div class="row row-3">
                            <div class="value-box">${achievementText}</div>
                            <div class="label-box">الإنجازات</div>
                        </div>
                        <div class="row row-4">
                            <div class="value-box">${homeworkText}</div>
                            <div class="label-box">الواجب</div>
                        </div>
                        <div class="row row-5">
                            <div class="value-box">${noteText || '-'}</div>
                            <div class="label-box">الملاحظات</div>
                        </div>
                    </div>
                    <div class="footer">
                        <div class="footer-line">الـكـاتـب: ${report.teacher_name}</div>
                        <div class="footer-line">الـتـاريـخ: ${dateGregorian}</div>
                    </div>
                </div>
            `;

            document.body.appendChild(container);

            // Wait for fonts to load
            await document.fonts.ready;
            await new Promise(resolve => setTimeout(resolve, 500));

            // Import libraries dynamically
            const html2canvas = (await import('html2canvas')).default;
            const { jsPDF } = await import('jspdf');

            // Render to canvas with higher scale for better resolution (DPI)
            const canvas = await html2canvas(container, {
                scale: 4, // Increased from 2 to 4 for much higher resolution
                useCORS: true,
                allowTaint: true,
                backgroundColor: null,
                logging: false,
                imageTimeout: 0,
            });

            // Create PDF
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
                compress: true, // Internal PDF compression
            });

            const imgData = canvas.toDataURL('image/png', 1.0);
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();

            // Add image with no extra compression to preserve quality
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'NONE');
            pdf.save(`report_${new Date().getTime()}.pdf`);

            // Cleanup
            document.body.removeChild(container);

            toast({
                title: language === 'Ar' ? 'نجح' : 'Success',
                description: language === 'Ar' ? 'تم تنزيل التقرير بنجاح' : 'Report downloaded successfully',
            });

        } catch (error: any) {
            console.error('Error generating PDF:', error);
            toast({
                title: language === 'Ar' ? 'خطأ' : 'Error',
                description: language === 'Ar' ? 'فشل في إنشاء ملف PDF' : 'Failed to generate PDF',
                variant: 'destructive',
            });
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            {confirmDialog}
            <Card className="w-full max-w-2xl bg-card/90 backdrop-blur-sm border-border/30">
                <CardHeader>
                    <CardTitle className="text-3xl font-bold text-center flex items-center justify-center gap-3">
                        <FileText className="w-8 h-8" />
                        {language === 'Ar' ? 'إدارة التقارير' : 'Reports Management'}
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    {loading ? (
                        <div className="text-center py-8">
                            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                            <p className="text-muted-foreground">
                                {language === 'Ar' ? 'جاري التحميل...' : 'Loading...'}
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Semester Selection */}
                            <div className="mb-4">
                                <SemesterSelect 
                                    selectedSemesterId={selectedSemesterId} 
                                    onSemesterChange={setSelectedSemesterId} 
                                />
                            </div>

                            {/* Report Type Selection */}
                            <div className="space-y-3">
                                <Label className="text-base font-semibold">
                                    {language === 'Ar' ? 'نوع التقرير' : 'Report Type'}
                                </Label>
                                <div className="grid grid-cols-2 gap-4">
                                    <button
                                        onClick={() => setReportType('weekly')}
                                        className={`
                                                relative p-6 rounded-lg border-2 transition-all duration-300
                                                ${reportType === 'weekly'
                                                ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20'
                                                : 'border-border hover:border-primary/50 hover:bg-accent/50'
                                            }
                                            `}
                                    >
                                        <div className="flex flex-col items-center gap-3">
                                            <Calendar className={`w-8 h-8 ${reportType === 'weekly' ? 'text-primary' : 'text-muted-foreground'}`} />
                                            <span className={`font-semibold text-lg ${reportType === 'weekly' ? 'text-primary' : 'text-foreground'}`}>
                                                {language === 'Ar' ? 'التقرير الأسبوعي' : 'Weekly Report'}
                                            </span>
                                            <span className="text-sm text-muted-foreground">
                                                {language === 'Ar' ? 'آخر 7 أيام' : 'Last 7 days'}
                                            </span>
                                        </div>
                                        {reportType === 'weekly' && (
                                            <div className="absolute top-2 right-2 w-3 h-3 bg-primary rounded-full animate-pulse" />
                                        )}
                                    </button>

                                    <button
                                        onClick={() => setReportType('monthly')}
                                        className={`
                                                relative p-6 rounded-lg border-2 transition-all duration-300
                                                ${reportType === 'monthly'
                                                ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20'
                                                : 'border-border hover:border-primary/50 hover:bg-accent/50'
                                            }
                                            `}
                                    >
                                        <div className="flex flex-col items-center gap-3">
                                            <CalendarRange className={`w-8 h-8 ${reportType === 'monthly' ? 'text-primary' : 'text-muted-foreground'}`} />
                                            <span className={`font-semibold text-lg ${reportType === 'monthly' ? 'text-primary' : 'text-foreground'}`}>
                                                {language === 'Ar' ? 'التقرير الشهري' : 'Monthly Report'}
                                            </span>
                                            <span className="text-sm text-muted-foreground">
                                                {language === 'Ar' ? 'آخر 30 يوم' : 'Last 30 days'}
                                            </span>
                                        </div>
                                        {reportType === 'monthly' && (
                                            <div className="absolute top-2 right-2 w-3 h-3 bg-primary rounded-full animate-pulse" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Divider */}
                            <div className="border-t border-border/50" />

                            {/* Select Class */}
                            <div className="space-y-2">
                                <Label htmlFor="class" className="text-base font-semibold">
                                    {language === 'Ar' ? 'اختر الحلقة' : 'Select Class'}
                                    <span className="text-red-500 mr-1">*</span>
                                </Label>
                                <select
                                    id="class"
                                    className="select-radio-style text-sm"
                                    value={selectedClass}
                                    onChange={(e) => setSelectedClass(e.target.value)}
                                >
                                    <option value="">{language === 'Ar' ? 'اختر الحلقة' : 'Select Class'}</option>
                                    {classes.map((cls) => (
                                        <option key={cls.id} value={cls.class_name || ''}>
                                            {cls.class_name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Select Student */}
                            <div className="space-y-2">
                                <Label htmlFor="student" className="text-base font-semibold">
                                    {language === 'Ar' ? 'اختر الطالب' : 'Select Student'}
                                    <span className="text-red-500 mr-1">*</span>
                                </Label>
                                <select
                                    id="student"
                                    className="select-radio-style text-sm"
                                    value={selectedStudent}
                                    onChange={handleStudentChange}
                                    disabled={!selectedClass}
                                >
                                    <option value="">{language === 'Ar' ? 'اختر الطالب' : 'Select Student'}</option>
                                    {filteredStudents.map((student) => (
                                        <option key={student.id} value={student.username}>
                                            {student.first_name} {student.last_name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Multiple Curriculum Entries */}
                            <div className="space-y-3">
                                <Label className="text-base font-semibold flex items-center justify-between">
                                    <span>
                                        {language === 'Ar' ? 'المقررات' : 'Curriculums'}
                                        <span className="text-red-500 mr-1">*</span>
                                    </span>
                                    {recitationEntries.length > 1 && (
                                        <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                                            {recitationEntries.length} {language === 'Ar' ? 'مقررات' : 'curriculums'}
                                        </span>
                                    )}
                                </Label>

                                {/* Show each curriculum entry in its own editable field */}
                                <div className="space-y-3">
                                    {recitationEntries.map((entry, index) => {
                                        const getCategoryLabel = (cat: string) => {
                                            const labels: Record<string, string> = {
                                                memorization: language === 'Ar' ? 'حفظ' : 'Memorization',
                                                revision: language === 'Ar' ? 'مراجعة' : 'Revision',
                                                test: language === 'Ar' ? 'اختبار' : 'Test',
                                                tilawa: language === 'Ar' ? 'تلاوة' : 'Recitation',
                                                preparation: language === 'Ar' ? 'تحضير' : 'Preparation',
                                                reading: language === 'Ar' ? 'قراءة' : 'Reading'
                                            };
                                            return labels[cat] || cat;
                                        };
                                        const getTypeLabel = (type: string) => {
                                            if (type === 'verses') return language === 'Ar' ? 'آيات' : 'Verses';
                                            if (type === 'pages') return language === 'Ar' ? 'صفحات' : 'Pages';
                                            if (type === 'juz') return language === 'Ar' ? 'أجزاء' : 'Juz';
                                            return type;
                                        };

                                        return (
                                            <div
                                                key={index}
                                                className="p-3 border border-border/50 rounded-lg bg-muted/30 space-y-3"
                                            >
                                                <div className="flex gap-2">
                                                    <select
                                                        className="select-radio-style flex-1 text-sm py-2 px-3"
                                                        value={entry.subject}
                                                        onChange={(e) => {
                                                            const sub = e.target.value as 'quran' | 'rashidi';
                                                            const updated = [...recitationEntries];
                                                            updated[index] = {
                                                                ...entry,
                                                                subject: sub,
                                                                category: sub === 'quran' ? 'memorization' : 'reading',
                                                                type: sub === 'quran' ? 'verses' : 'pages'
                                                            };
                                                            setRecitationEntries(updated);
                                                        }}
                                                    >
                                                        <option value="quran">{language === 'Ar' ? 'القرآن الكريم' : 'Holy Quran'}</option>
                                                        <option value="rashidi">{language === 'Ar' ? 'الرشيدي' : 'Al-Rashidi'}</option>
                                                    </select>

                                                    <select
                                                        className="select-radio-style flex-1 text-sm py-2 px-3"
                                                        value={entry.category}
                                                        onChange={(e) => {
                                                            const updated = [...recitationEntries];
                                                            updated[index] = { ...entry, category: e.target.value };
                                                            setRecitationEntries(updated);
                                                        }}
                                                    >
                                                        {entry.subject === 'quran' ? (
                                                            <>
                                                                <option value="tilawa">{language === 'Ar' ? 'تلاوة' : 'Recitation'}</option>
                                                                <option value="memorization">{language === 'Ar' ? 'حفظ' : 'Memorization'}</option>
                                                                <option value="revision">{language === 'Ar' ? 'مراجعة' : 'Revision'}</option>
                                                                <option value="test">{language === 'Ar' ? 'اختبار' : 'Test'}</option>
                                                                <option value="preparation">{language === 'Ar' ? 'تحضير' : 'Preparation'}</option>
                                                            </>
                                                        ) : (
                                                            <option value="reading">{language === 'Ar' ? 'قراءة' : 'Reading'}</option>
                                                        )}
                                                    </select>
                                                </div>

                                                <div className="flex gap-2">
                                                    <Input
                                                        type="text"
                                                        value={entry.quantity}
                                                        onChange={(e) => {
                                                            const updated = [...recitationEntries];
                                                            updated[index] = { ...entry, quantity: e.target.value };
                                                            setRecitationEntries(updated);
                                                            // Update legacy state if first entry
                                                            if (index === 0) {
                                                                setRecitationQuantity(e.target.value);
                                                            }
                                                        }}
                                                        placeholder={language === 'Ar' ? 'الكمية (مثال: 1-20)' : 'Quantity (e.g., 1-20)'}
                                                        className="flex-1"
                                                    />
                                                    <select
                                                        className="select-radio-style w-28 text-sm py-2 px-2"
                                                        value={entry.type}
                                                        onChange={(e) => {
                                                            const updated = [...recitationEntries];
                                                            updated[index] = { ...entry, type: e.target.value as 'verses' | 'pages' | 'juz' };
                                                            setRecitationEntries(updated);
                                                            if (index === 0) {
                                                                setRecitationUnit(e.target.value === 'pages' ? 'pages' : 'verses');
                                                            }
                                                        }}
                                                    >
                                                        <option value="verses">{language === 'Ar' ? 'آيات' : 'Verses'}</option>
                                                        <option value="pages">{language === 'Ar' ? 'صفحات' : 'Pages'}</option>
                                                        <option value="juz">{language === 'Ar' ? 'أجزاء' : 'Juz'}</option>
                                                    </select>

                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-red-500 hover:text-red-700 hover:bg-red-50 px-2"
                                                        onClick={() => {
                                                            const updated = recitationEntries.filter((_, i) => i !== index);
                                                            // Ensure at least one entry exists if we're adding/editing
                                                            if (updated.length === 0) {
                                                                updated.push({ subject: 'quran', category: 'memorization', type: 'verses', quantity: '' });
                                                            }
                                                            setRecitationEntries(updated);
                                                            if (updated.length > 0) {
                                                                setRecitationType(updated[0].category);
                                                                setRecitationUnit(updated[0].type === 'pages' ? 'pages' : 'verses');
                                                                setRecitationQuantity(updated[0].quantity);
                                                            }
                                                        }}
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {/* Add new curriculum button */}
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="w-full border-dashed"
                                        onClick={() => {
                                            setRecitationEntries([
                                                ...recitationEntries,
                                                { subject: 'quran', category: 'memorization', type: 'verses', quantity: '' }
                                            ]);
                                        }}
                                        disabled={!selectedStudent}
                                    >
                                        + {language === 'Ar' ? 'إضافة مقرر آخر' : 'Add Another Curriculum'}
                                    </Button>
                                </div>
                            </div>

                            {/* Homework */}
                            <div className="space-y-2">
                                <Label htmlFor="homework" className="text-base font-semibold">
                                    {language === 'Ar' ? 'الواجب' : 'Homework'}
                                    <span className="text-red-500 mr-1">*</span>
                                </Label>
                                <Textarea
                                    id="homework"
                                    placeholder={language === 'Ar' ? 'أدخل الواجب' : 'Enter homework'}
                                    value={homework}
                                    onChange={(e) => setHomework(e.target.value)}
                                    className="w-full min-h-[80px]"
                                />
                            </div>

                            {/* Points */}
                            <div className="space-y-2">
                                <Label htmlFor="points" className="text-base font-semibold">
                                    {language === 'Ar' ? 'النقاط' : 'Points'}
                                    <span className="text-red-500 mr-1">*</span>
                                </Label>
                                <Input
                                    id="points"
                                    type="number"
                                    min="0"
                                    max="1000"
                                    placeholder={language === 'Ar' ? 'أدخل النقاط' : 'Enter points'}
                                    value={points}
                                    onChange={(e) => setPoints(e.target.value)}
                                />
                            </div>

                            {/* Notes */}
                            <div className="space-y-2">
                                <Label htmlFor="notes" className="text-base font-semibold">
                                    {language === 'Ar' ? 'ملاحظات' : 'Notes'}
                                </Label>
                                <Textarea
                                    id="notes"
                                    placeholder={language === 'Ar' ? 'أدخل أي ملاحظات إضافية' : 'Enter any additional notes'}
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    className="w-full min-h-[80px]"
                                />
                            </div>

                            {/* Submit and Download Buttons */}
                            <div className="flex flex-col gap-3 pt-4">
                                <Button
                                    onClick={handleSubmit}
                                    disabled={submitting}
                                    className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 text-lg"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                            {language === 'Ar' ? 'جاري التحضير...' : 'Submitting...'}
                                        </>
                                    ) : (
                                        <>
                                            <Send className="mr-2 h-5 w-5" />
                                            {language === 'Ar' ? 'تحضير' : 'Submit Report'}
                                        </>
                                    )}
                                </Button>

                                <Button
                                    onClick={fetchReports}
                                    disabled={loadingReports}
                                    variant="outline"
                                    className="w-full border-primary/20 hover:bg-primary/5"
                                >
                                    {loadingReports ? (
                                        <>
                                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                            {language === 'Ar' ? 'جاري التحميل...' : 'Loading...'}
                                        </>
                                    ) : (
                                        <>
                                            <Download className="mr-2 h-5 w-5" />
                                            {language === 'Ar' ? 'تنزيل التقارير' : 'Download Reports'}
                                        </>
                                    )}
                                </Button>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

        {/* Download Popup — always mounted portal */}
        {createPortal(
            <div
                className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
                style={{
                    opacity: showDownloadPopup ? 1 : 0,
                    pointerEvents: showDownloadPopup ? 'auto' : 'none',
                    transition: 'opacity 0.18s ease',
                }}
                onClick={(e) => { if (e.target === e.currentTarget) setShowDownloadPopup(false); }}
            >
                <Card
                    className="w-full max-w-4xl max-h-[80vh] flex flex-col bg-background/95 border-primary/20 shadow-2xl"
                    style={{
                        transform: showDownloadPopup ? 'translateY(0) scale(1)' : 'translateY(14px) scale(0.97)',
                        transition: 'transform 0.18s ease',
                    }}
                >
                        <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 pb-4">
                            <CardTitle className="text-2xl font-bold flex items-center gap-2">
                                <FileText className="w-6 h-6 text-primary" />
                                {language === 'Ar' ? 'قائمة التقارير' : 'Reports List'}
                            </CardTitle>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setShowDownloadPopup(false)}
                                className="hover:bg-destructive/10 hover:text-destructive rounded-full"
                            >
                                <X className="w-5 h-5" />
                            </Button>
                        </CardHeader>
                        <CardContent className="flex-1 overflow-auto p-0">
                            {reports.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                                    <FileText className="w-12 h-12 mb-4 opacity-20" />
                                    <p>{language === 'Ar' ? 'لا توجد تقارير متاحة' : 'No reports available'}</p>
                                </div>
                            ) : (
                                <div className="p-4 md:p-6">
                                    {/* Desktop View Table */}
                                    <div className="hidden md:block relative w-full overflow-auto rounded-2xl border border-border/50">
                                        <table className="w-full caption-bottom text-sm text-right">
                                            <thead className="bg-muted/50">
                                                <tr className="border-b transition-colors whitespace-nowrap">
                                                    <th className="h-12 px-4 align-middle font-bold text-foreground">{language === 'Ar' ? 'الطالب' : 'Student'}</th>
                                                    <th className="h-12 px-4 align-middle font-bold text-foreground">{language === 'Ar' ? 'الشيخ' : 'Teacher'}</th>
                                                    <th className="h-12 px-4 align-middle font-bold text-foreground text-center">{language === 'Ar' ? 'النقاط' : 'Points'}</th>
                                                    <th className="h-12 px-4 align-middle font-bold text-foreground text-center">{language === 'Ar' ? 'الإجراءات' : 'Actions'}</th>
                                                </tr>
                                            </thead>
                                            <tbody className="[&_tr:last-child]:border-0 font-medium">
                                                {reports.map((report) => {
                                                    const studentObj = students.find(s => s.username === report.students_name);
                                                    const studentDisplayName = studentObj ? `${studentObj.first_name} ${studentObj.last_name}` : report.students_name;

                                                    return (
                                                        <tr key={report.id} className="border-b transition-colors whitespace-nowrap">
                                                            <td className="p-4 align-middle font-bold">{studentDisplayName}</td>
                                                            <td className="p-4 align-middle text-primary/80">
                                                                {report.teacher_name}
                                                            </td>
                                                            <td className="p-4 align-middle text-center">
                                                                <span className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-bold shadow-sm
                                                                    ${report.points >= 90 ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
                                                                        report.points >= 70 ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' :
                                                                            'bg-red-500/10 text-red-500 border border-red-500/20'
                                                                    }
                                                                `}>
                                                                    {report.points}
                                                                </span>
                                                            </td>

                                                            <td className="p-4 align-middle">
                                                                <div className="flex items-center justify-center gap-2">
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        onClick={() => generatePDF(report)}
                                                                        className="h-9 w-9 rounded-xl text-primary hover:text-primary hover:bg-primary/10 transition-all"
                                                                        title={language === 'Ar' ? 'تنزيل' : 'Download'}
                                                                    >
                                                                        <Download className="w-4 h-4" />
                                                                    </Button>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        onClick={() => deleteReport(report.id)}
                                                                        className="h-9 w-9 rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10 transition-all"
                                                                        title={language === 'Ar' ? 'حذف' : 'Delete'}
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </Button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Mobile View - Card Layout */}
                                    <div className="grid md:hidden grid-cols-1 gap-4">
                                        {reports.map((report) => {
                                            const studentObj = students.find(s => s.username === report.students_name);
                                            const studentDisplayName = studentObj ? `${studentObj.first_name} ${studentObj.last_name}` : report.students_name;

                                            return (
                                                <div key={report.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-4 animate-fade-in shadow-sm">
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 font-bold text-primary">
                                                                {studentDisplayName?.[0]}
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <span className="font-bold text-foreground">{studentDisplayName}</span>
                                                                <span className="text-[10px] text-muted-foreground">{report.teacher_name}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="w-9 h-9 rounded-xl text-primary hover:bg-primary/10"
                                                                onClick={() => generatePDF(report)}
                                                            >
                                                                <Download className="w-4 h-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="w-9 h-9 rounded-xl text-destructive hover:bg-destructive/10"
                                                                onClick={() => deleteReport(report.id)}
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between bg-white/5 rounded-xl p-3 border border-white/5">
                                                        <div className="flex flex-col gap-0.5">
                                                            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">{language === 'Ar' ? 'النقاط' : 'Points'}</span>
                                                            <span className={`text-lg font-bold ${report.points >= 90 ? 'text-green-500' : report.points >= 70 ? 'text-yellow-500' : 'text-red-500'}`}>
                                                                {report.points}
                                                            </span>
                                                        </div>
                                                        <div className="flex flex-col items-end gap-0.5">
                                                            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">{language === 'Ar' ? 'التاريخ' : 'Date'}</span>
                                                            <span className="text-xs font-semibold">
                                                                {new Date(report.created_at).toLocaleDateString(language === 'Ar' ? 'ar-EG' : 'en-US')}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                </Card>
            </div>,
            document.body
        )}
        </div>
    );
};

export default ReportsMgmt;

