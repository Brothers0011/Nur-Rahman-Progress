// Performance optimization utilities
// أدوات تحسين الأداء

/**
 * Debounce function to limit function calls
 * دالة لتأخير تنفيذ الدوال المتكررة
 */
export function debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout | null = null;

    return function executedFunction(...args: Parameters<T>) {
        const later = () => {
            timeout = null;
            func(...args);
        };

        if (timeout) {
            clearTimeout(timeout);
        }
        timeout = setTimeout(later, wait);
    };
}

/**
 * Throttle function to limit function execution rate
 * دالة للحد من معدل تنفيذ الدوال
 */
export function throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
): (...args: Parameters<T>) => void {
    let inThrottle: boolean;

    return function executedFunction(...args: Parameters<T>) {
        if (!inThrottle) {
            func(...args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    };
}

/**
 * Lazy load images
 * تحميل الصور بشكل كسول
 */
export const lazyLoadImage = (imageElement: HTMLImageElement) => {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                const img = entry.target as HTMLImageElement;
                const src = img.getAttribute('data-src');
                if (src) {
                    img.src = src;
                    img.removeAttribute('data-src');
                    observer.unobserve(img);
                }
            }
        });
    });

    observer.observe(imageElement);
};

/**
 * Memoize function results
 * حفظ نتائج الدوال في الذاكرة المؤقتة
 */
export function memoize<T extends (...args: any[]) => any>(fn: T): T {
    const cache = new Map();

    return ((...args: Parameters<T>) => {
        const key = JSON.stringify(args);
        if (cache.has(key)) {
            return cache.get(key);
        }

        const result = fn(...args);
        cache.set(key, result);
        return result;
    }) as T;
}

/**
 * Measure performance
 * قياس أداء الدوال
 */
export const measurePerformance = (name: string, fn: () => void) => {
    const start = performance.now();
    fn();
    const end = performance.now();
    // console.log(`${name} took ${(end - start).toFixed(2)}ms`);
};

/**
 * Optimize array operations
 * تحسين عمليات المصفوفات
 */
export const optimizedFilter = <T>(
    array: T[],
    predicate: (item: T) => boolean
): T[] => {
    const result: T[] = [];
    for (let i = 0; i < array.length; i++) {
        if (predicate(array[i])) {
            result.push(array[i]);
        }
    }
    return result;
};

/**
 * Virtual scrolling helper
 * مساعد للتمرير الافتراضي
 */
export class VirtualScroller {
    private itemHeight: number;
    private containerHeight: number;
    private totalItems: number;

    constructor(itemHeight: number, containerHeight: number, totalItems: number) {
        this.itemHeight = itemHeight;
        this.containerHeight = containerHeight;
        this.totalItems = totalItems;
    }

    getVisibleRange(scrollTop: number): { start: number; end: number } {
        const start = Math.floor(scrollTop / this.itemHeight);
        const visibleCount = Math.ceil(this.containerHeight / this.itemHeight);
        const end = Math.min(start + visibleCount + 1, this.totalItems);

        return { start: Math.max(0, start - 1), end };
    }

    getTotalHeight(): number {
        return this.totalItems * this.itemHeight;
    }
}

/**
 * Batch DOM updates
 * تجميع تحديثات DOM
 */
export const batchDOMUpdates = (updates: (() => void)[]) => {
    requestAnimationFrame(() => {
        updates.forEach((update) => update());
    });
};

/**
 * Preload critical resources
 * تحميل الموارد الحرجة مسبقاً
 */
export const preloadResource = (url: string, type: 'image' | 'script' | 'style') => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = url;
    link.as = type;
    document.head.appendChild(link);
};

/**
 * Cache API responses
 * تخزين استجابات API مؤقتاً
 */
class APICache {
    private cache: Map<string, { data: any; timestamp: number }> = new Map();
    private ttl: number;

    constructor(ttlMinutes: number = 5) {
        this.ttl = ttlMinutes * 60 * 1000;
    }

    set(key: string, data: any): void {
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
        });
    }

    get(key: string): any | null {
        const cached = this.cache.get(key);
        if (!cached) return null;

        const isExpired = Date.now() - cached.timestamp > this.ttl;
        if (isExpired) {
            this.cache.delete(key);
            return null;
        }

        return cached.data;
    }

    clear(): void {
        this.cache.clear();
    }
}

export const apiCache = new APICache();

/**
 * Optimize re-renders
 * تحسين إعادة الرسم
 */
export const shouldComponentUpdate = <T extends Record<string, any>>(
    prevProps: T,
    nextProps: T
): boolean => {
    const prevKeys = Object.keys(prevProps);
    const nextKeys = Object.keys(nextProps);

    if (prevKeys.length !== nextKeys.length) return true;

    return prevKeys.some((key) => prevProps[key] !== nextProps[key]);
};

/**
 * Compress data before storage
 * ضغط البيانات قبل التخزين
 */
export const compressData = (data: any): string => {
    try {
        return JSON.stringify(data);
    } catch (error) {
        console.error('Compression error:', error);
        return '';
    }
};

/**
 * Decompress stored data
 * فك ضغط البيانات المخزنة
 */
export const decompressData = (compressed: string): any => {
    try {
        return JSON.parse(compressed);
    } catch (error) {
        console.error('Decompression error:', error);
        return null;
    }
};

/**
 * Monitor performance metrics
 * مراقبة مقاييس الأداء
 */
export const monitorPerformance = () => {
    if ('performance' in window) {
        const perfData = window.performance.timing;
        const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart;
        const connectTime = perfData.responseEnd - perfData.requestStart;
        const renderTime = perfData.domComplete - perfData.domLoading;

        /*
        console.log('Performance Metrics:', {
            pageLoadTime: `${pageLoadTime}ms`,
            connectTime: `${connectTime}ms`,
            renderTime: `${renderTime}ms`,
        });
        */
    }
};

/**
 * Optimize font loading
 * تحسين تحميل الخطوط
 */
export const optimizeFontLoading = () => {
    if ('fonts' in document) {
        Promise.all([
            document.fonts.load('400 1em Lateef'),
            document.fonts.load('400 1em Playfair Display'),
        ]).then(() => {
            document.body.classList.add('fonts-loaded');
        });
    }
};
