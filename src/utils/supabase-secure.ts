import { supabase } from "@/integrations/supabase/client";
import { User } from "@/hooks/useAuth";

/**
 * Front-end authorization check to improve UX by preventing unnecessary network requests.
 * 
 * IMPORTANT SECURITY NOTICE:
 * Front-end checks NEVER replace Database Security. 
 * All sensitive tables MUST have Row Level Security (RLS) policies enabled in the Supabase Console.
 */

// Define which tables are "Sensitive" and require Teacher/Admin role
const SENSITIVE_TABLES = ['teachers', 'students', 'parents', 'classes', 'attendance_lessons', 'Permission_requests'];
const TEACHER_ONLY_TABLES = ['teachers', 'students', 'parents', 'classes'];

/**
 * Checks if the current request is authorized based on user type
 */
export const checkAuthorization = (user: User | null, tableName: string, operation: 'select' | 'insert' | 'update' | 'delete'): boolean => {
    if (!user) return false;

    // Teachers have full access
    if (user.type === 'teacher') return true;

    // Non-teachers cannot touch Teacher-only tables
    if (TEACHER_ONLY_TABLES.includes(tableName)) return false;

    // Students/Parents can select/insert some tables but with restrictions
    if (user.type === 'student' || user.type === 'parent') {
        // They can't delete anything
        if (operation === 'delete') return false;

        // They can only see announcements and their own records
        if (tableName === 'announcements' && operation === 'select') return true;
        if (tableName === 'Permission_requests' && (operation === 'select' || operation === 'insert' || operation === 'update')) return true;
        if (tableName === 'recitations' && operation === 'select') return true;
        if (tableName === 'attendance_lessons' && operation === 'select') return true;
    }

    return false;
};

/**
 * Secure Supabase query builder
 */
export const secureQuery = (user: User | null) => {
    return {
        from: (table: string) => {
            const check = (operation: 'select' | 'insert' | 'update' | 'delete') => {
                if (!checkAuthorization(user, table, operation)) {
                    console.error(`Unauthorized ${operation} attempt to ${table} by ${user?.type}`);
                    throw new Error('Unauthorized');
                }
            };

            return {
                select: (query: string = '*') => {
                    check('select');
                    return supabase.from(table as any).select(query);
                },
                insert: (data: any) => {
                    check('insert');
                    return supabase.from(table as any).insert(data);
                },
                update: (data: any) => {
                    check('update');
                    return supabase.from(table as any).update(data);
                },
                delete: () => {
                    check('delete');
                    return supabase.from(table as any).delete();
                }
            };
        }
    };
};
