import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 5200,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'media/Nur-Rahman.webp'],
      manifest: {
        name: 'نور الرحمن - مؤسسة قرآنية إسلامية',
        short_name: 'نور الرحمن',
        description: 'مؤسسة تعليمية لتعليم القرآن الكريم والعلوم الشرعية ببرامج تربوية حديثة',
        theme_color: '#14b8a6',
        background_color: '#0a0e14',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
        orientation: 'portrait',
        lang: 'ar',
        dir: 'rtl',
        categories: ['education', 'religion', 'lifestyle'],
        icons: [
          {
            src: '/media/Logo.webp',
            sizes: '192x192',
            type: 'image/webp',
            purpose: 'any'
          },
          {
            src: '/media/Logo.webp',
            sizes: '512x512',
            type: 'image/webp',
            purpose: 'any'
          },
          {
            src: '/media/Logo.webp',
            sizes: '192x192',
            type: 'image/webp',
            purpose: 'maskable'
          },
          {
            src: '/media/Logo.webp',
            sizes: '512x512',
            type: 'image/webp',
            purpose: 'maskable'
          }
        ],
        shortcuts: [
          {
            name: 'الرئيسية',
            short_name: 'الرئيسية',
            description: 'الذهاب للصفحة الرئيسية',
            url: '/',
            icons: [{ src: '/media/Logo.webp', sizes: '192x192' }]
          },
          {
            name: 'إذاعة نور الرحمن',
            short_name: 'الإذاعة',
            description: 'الاستماع لإذاعة نور الرحمن',
            url: '/radio',
            icons: [{ src: '/media/Logo.webp', sizes: '192x192' }]
          },
          {
            name: 'الإذاعة التعليمية',
            short_name: 'التعليمية',
            description: 'الاستماع للإذاعة التعليمية',
            url: '/educational-radio',
            icons: [{ src: '/media/Logo.webp', sizes: '192x192' }]
          },
          {
            name: 'نظام التعليم',
            short_name: 'التعليم',
            description: 'الدخول لنظام التعليم الإلكتروني',
            url: '/e-learning',
            icons: [{ src: '/media/Logo.webp', sizes: '192x192' }]
          }
        ],
        screenshots: [
          {
            src: '/media/Embed-image.webp',
            sizes: '1280x720',
            type: 'image/webp',
            form_factor: 'wide',
            label: 'نور الرحمن - الواجهة الرئيسية'
          },
          {
            src: '/media/Embed-image.webp',
            sizes: '720x1280',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'نور الرحمن - تطبيق الموبايل'
          }
        ]
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api/],
      }
    })
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: "es2022",
    // تحسين الأداء
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: mode === 'production',
        drop_debugger: mode === 'production',
        pure_funcs: mode === 'production' ? ['console.log', 'console.info', 'console.debug'] : [],
      },
    },
    // تقسيم الكود بذكاء
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          // React core — يجب أن يكون أول chunk يُحمَّل
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/react-router-dom/') ||
            id.includes('/scheduler/')
          ) return 'react-vendor';
          // Radix UI — مجمّعة معاً لتجنب circular dependency
          if (id.includes('@radix-ui/')) return 'ui-vendor';
          // Supabase
          if (id.includes('@supabase/')) return 'supabase-vendor';
          // Framer Motion
          if (id.includes('framer-motion/') || id.includes('/framer-motion/')) return 'animation-vendor';
          // Lucide icons
          if (id.includes('lucide-react/')) return 'icons-vendor';
          // Forms
          if (
            id.includes('react-hook-form/') ||
            id.includes('@hookform/') ||
            id.includes('/zod/')
          ) return 'form-vendor';
          // Utils
          if (
            id.includes('/clsx/') ||
            id.includes('tailwind-merge/') ||
            id.includes('class-variance-authority/') ||
            id.includes('date-fns/')
          ) return 'utils';
        },
        // أسماء ملفات محسّنة للتخزين المؤقت
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: 'assets/[ext]/[name]-[hash].[ext]',
      },
    },
    // تحسين حجم الحزم
    chunkSizeWarningLimit: 1000,
    // تمكين Source maps للإنتاج (اختياري)
    sourcemap: false,
    // تحسين CSS
    cssCodeSplit: true,
    cssMinify: true,
  },
  // تحسين التبعيات
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@supabase/supabase-js',
      'framer-motion',
    ],
  },
  // تحسين الأداء العام
  esbuild: {
    logOverride: { 'this-is-undefined-in-esm': 'silent' },
  },
}));
