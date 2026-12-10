
/**
 * Utility to detect if the current device is running iOS (iPhone, iPad, or iPod)
 * also handles iPadOS which reports as MacIntel but has touch points.
 */
export const isIOS = () => {
  if (typeof window === 'undefined') return false;
  
  const userAgent = window.navigator.userAgent || window.navigator.vendor || (window as any).opera;
  
  // Basic iOS detection
  if (/iPad|iPhone|iPod/.test(userAgent)) return true;
  
  // iPadOS detection (reports as Macintosh in Safari)
  if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return true;
  
  return false;
};
