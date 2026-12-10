import React, { createContext, useContext, useEffect, useState } from 'react';

// النمط النهاري اختياري ويُطبَّق على الموقع كله (الصفحات العامة والنظام الإلكتروني)،
// بإضافة الصنف nr-light على <html>. يُحفظ الاختيار على جهاز المستخدم، والافتراضي ليلي كما كان.
type Theme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'nr-theme-choice';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const readSavedTheme = (): Theme => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
};

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setThemeState] = useState<Theme>(readSavedTheme);

  useEffect(() => {
    // صنف dark يبقى ثابتاً للتوافق مع Tailwind
    const root = window.document.documentElement;
    root.classList.remove('light');
    root.classList.add('dark');
  }, []);

  // يطبّق النمط المختار على الصفحة كلها (والنوافذ المنبثقة) وعلى لون شريط المتصفح في الهاتف
  useEffect(() => {
    const root = window.document.documentElement;
    const light = theme === 'light';
    root.classList.toggle('nr-light', light);
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    const themeColors = Array.from(document.querySelectorAll('meta[name="theme-color"]'));
    if (metaScheme && !metaScheme.hasAttribute('data-dark')) metaScheme.setAttribute('data-dark', metaScheme.getAttribute('content') || '');
    themeColors.forEach((m) => {
      if (!m.hasAttribute('data-dark')) m.setAttribute('data-dark', m.getAttribute('content') || '');
    });
    metaScheme?.setAttribute('content', light ? 'only light' : metaScheme.getAttribute('data-dark') || 'dark');
    themeColors.forEach((m) => m.setAttribute('content', light ? '#F6F3EC' : m.getAttribute('data-dark') || ''));
  }, [theme]);

  const setTheme = (next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* التخزين غير متاح: يبقى الاختيار لهذه الجلسة فقط */
    }
  };

  const toggleTheme = () => setTheme(theme === 'light' ? 'dark' : 'light');

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

/** للتوافق مع الاستدعاءات القديمة: النمط صار يُطبَّق على الموقع كله من ThemeProvider */
export const useSystemTheme = () => {};
