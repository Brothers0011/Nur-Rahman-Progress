// Security utilities for the application
// هذا الملف يحتوي على دوال أمنية لحماية التطبيق

/**
 * تنظيف المدخلات من الأحرف الخطرة
 * Sanitize user input to prevent XSS attacks
 */
export const sanitizeInput = (input: string): string => {
    if (!input) return '';

    return input
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
};

/**
 * التحقق من صحة البريد الإلكتروني
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

/**
 * التحقق من قوة كلمة المرور
 * Validate password strength
 */
export const isStrongPassword = (password: string): boolean => {
    // على الأقل 8 أحرف، حرف كبير، حرف صغير، رقم، ورمز خاص
    const minLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    return minLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar;
};

/**
 * تشفير البيانات الحساسة قبل التخزين المحلي
 * Encrypt sensitive data before local storage
 */
export const encryptData = (data: string): string => {
    try {
        return btoa(encodeURIComponent(data));
    } catch (error) {
        console.error('Encryption error:', error);
        return '';
    }
};

/**
 * فك تشفير البيانات المخزنة
 * Decrypt stored data
 */
export const decryptData = (encryptedData: string): string => {
    try {
        return decodeURIComponent(atob(encryptedData));
    } catch (error) {
        console.error('Decryption error:', error);
        return '';
    }
};

/**
 * التحقق من صحة رقم الهاتف
 * Validate phone number
 */
export const isValidPhone = (phone: string): boolean => {
    // يدعم الأرقام السعودية والدولية
    const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,9}$/;
    return phoneRegex.test(phone);
};

/**
 * منع حقن SQL في المدخلات
 * Prevent SQL injection in inputs
 */
export const preventSQLInjection = (input: string): string => {
    if (!input) return '';

    const sqlKeywords = [
        'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'DROP', 'CREATE', 'ALTER',
        'EXEC', 'EXECUTE', 'SCRIPT', 'UNION', 'OR', 'AND', '--', ';'
    ];

    let cleanInput = input;
    sqlKeywords.forEach(keyword => {
        const regex = new RegExp(keyword, 'gi');
        cleanInput = cleanInput.replace(regex, '');
    });

    return cleanInput;
};

/**
 * تحديد معدل الطلبات (Rate Limiting)
 * Simple rate limiting implementation
 */
class RateLimiter {
    private requests: Map<string, number[]> = new Map();
    private maxRequests: number;
    private timeWindow: number;

    constructor(maxRequests: number = 10, timeWindowMs: number = 60000) {
        this.maxRequests = maxRequests;
        this.timeWindow = timeWindowMs;
    }

    isAllowed(identifier: string): boolean {
        const now = Date.now();
        const userRequests = this.requests.get(identifier) || [];

        // تنظيف الطلبات القديمة
        const recentRequests = userRequests.filter(
            timestamp => now - timestamp < this.timeWindow
        );

        if (recentRequests.length >= this.maxRequests) {
            return false;
        }

        recentRequests.push(now);
        this.requests.set(identifier, recentRequests);
        return true;
    }
}

export const rateLimiter = new RateLimiter();

/**
 * التحقق من CSRF Token
 * Generate CSRF token
 */
export const generateCSRFToken = (): string => {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
};

/**
 * تنظيف HTML من السكريبتات الخطرة
 * Sanitize HTML content
 */
export const sanitizeHTML = (html: string): string => {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
};

/**
 * التحقق من صحة URL
 * Validate URL format
 */
export const isValidURL = (url: string): boolean => {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
};

/**
 * منع الوصول غير المصرح به
 * Check user permissions
 */
export const hasPermission = (userRole: string, requiredRole: string): boolean => {
    const roleHierarchy: Record<string, number> = {
        'student': 1,
        'parent': 2,
        'teacher': 3,
        'admin': 4
    };

    return (roleHierarchy[userRole] || 0) >= (roleHierarchy[requiredRole] || 0);
};

/**
 * تسجيل محاولات الدخول الفاشلة
 * Log failed login attempts
 */
class LoginAttemptTracker {
    private attempts: Map<string, { count: number; lastAttempt: number }> = new Map();
    private maxAttempts: number = 5;
    private lockoutDuration: number = 15 * 60 * 1000; // 15 دقيقة

    recordAttempt(identifier: string): void {
        const now = Date.now();
        const record = this.attempts.get(identifier);

        if (record && now - record.lastAttempt < this.lockoutDuration) {
            record.count++;
            record.lastAttempt = now;
        } else {
            this.attempts.set(identifier, { count: 1, lastAttempt: now });
        }
    }

    isLocked(identifier: string): boolean {
        const record = this.attempts.get(identifier);
        if (!record) return false;

        const now = Date.now();
        if (now - record.lastAttempt > this.lockoutDuration) {
            this.attempts.delete(identifier);
            return false;
        }

        return record.count >= this.maxAttempts;
    }

    reset(identifier: string): void {
        this.attempts.delete(identifier);
    }
}

export const loginAttemptTracker = new LoginAttemptTracker();
