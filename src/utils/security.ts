/**
 * Security utilities to prevent XSS and other injection attacks.
 */

/**
 * Sanitizes a string by escaping HTML characters and removing potential script tags.
 * This is an extra layer of defense on top of React's automatic escaping.
 */
export const sanitizeInput = (input: string): string => {
    if (!input) return '';
    return input
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
};

/**
 * Validates if a string is a safe URL.
 * Prevents javascript: and data: URI schemes.
 */
export const isSafeUrl = (url: string): boolean => {
    if (!url) return true;
    const lowercaseUrl = url.toLowerCase().trim();
    
    // Block dangerous URI schemes
    const blockedSchemes = ['javascript:', 'vbscript:', 'file:', 'data:'];
    
    for (const scheme of blockedSchemes) {
        if (lowercaseUrl.startsWith(scheme)) {
            // Only allow data: image URIs as an exception
            if (scheme === 'data:' && lowercaseUrl.startsWith('data:image/')) {
                return true;
            }
            return false;
        }
    }
    
    return true;
};

/**
 * Clears sensitive items from storage.
 */
export const clearSensitiveData = () => {
    // Add sensitive keys here if any
};
