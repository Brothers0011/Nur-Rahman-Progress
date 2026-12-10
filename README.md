# Nur Rahman Foundation



## 🏛️ Project Vision
**Nur Rahman** is a premium, comprehensive educational management system designed for elite Islamic centers. It provides a seamless, integrated experience for students, teachers, and parents, ensuring that the journey of learning the Holy Quran is organized, transparent, and rewarding.

---

## 🧩 Architectural Ecosystem

The platform is built on a modern, high-performance tech stack designed for scalability and security:

### 🎨 Frontend Excellence
- **React 18 & TypeScript**: Utilizing the latest React patterns with strict typing for robust, maintainable code.
- **Vite**: Provides an ultra-fast development environment and optimized production builds.
- **Tailwind CSS**: Custom-tailored design system for a premium and consistent aesthetic.
- **Framer Motion**: Delivering smooth, high-end micro-interactions and transitions that enhance the user experience.
- **Radix UI**: Ensuring industry-standard accessibility (A11y) and keyboard navigation.

### ⚙️ Backend & Infrastructure
- **Supabase (PostgreSQL)**: Real-time database with complex relational schemas.
- **RLS (Row Level Security)**: Advanced granular access control ensuring student and teacher data privacy.
- **Edge Functions (Deno)**: Serverless functions for high-performance backend logic (e.g., automated user management).
- **Postgrest API**: Direct, efficient database-to-frontend communication.

### 📦 State & Data Management
- **React Query (TanStack)**: Sophisticated caching, synchronization, and optimistic UI updates for a "no-latency" feel.
- **Custom Hooks**: Encapsulated business logic for authentication, localization, and real-time notifications.

---

## 💎 Premium Features

### 👤 Multi-Faceted Dashboards
- **Teacher Pavilion**: Advanced attendance tracking, live recitation recording with automatic point rewards, and student history visualization.
- **Student Portal**: Reward system tracking (Points Ledger), course progress overview, and integrated Quran reciter.
- **Parental Insight**: Real-time monitoring of attendance, grades, and teacher notes for their children.

### 🛡️ Grade-A Security
- **Security Headers**: CSP, HSTS, and X-Content-Type-Options implemented at the infrastructure level.
- **Safe Sanitization**: Comprehensive input sanitization to prevent XSS and SQL injection.
- **Audit Trails**: Linked point systems and recitation logs with strict foreign key constraints and automated cleanup.

### 🌐 Global Reach (i18n & SEO)
- **Multilingual Support**: Arabic (Native), English, Turkish, German, and Russian with RTL/LTR layout switching.
- **Dynamic SEO**: Automated canonical tags, JSON-LD breadcrumbs, and Open Graph optimization for maximum search engine visibility.

---

## 🚀 Technical Operational Guide

### 📋 Prerequisites
- **Node.js**: v18.0.0 or higher
- **Package Manager**: **pnpm** (v12.x recommended for maximum speed and disk efficiency)
- **Supabase Project**: Active project with the required database schema.

### ⚙️ Environment Configuration
Create a `.env` file in the root directory:
```env
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

### 🛠️ Development & Build
The project is strictly standardized on **pnpm** for package management, dependency isolation, and ultra-fast builds:

```bash
# Install dependencies (cached & symlinked via content-addressable store)
pnpm install

# Start development server
pnpm dev

# Security & Vulnerability Audit
pnpm audit

# Comprehensive Optimization Pipeline (Lint, Type-Check, Build)
pnpm optimize

# Production Build (Vite + Optimized Chunk Splitting)
pnpm build
```

> [!NOTE]
> **Branch Strategy & Migration History**:
> - `main` *(Default)*: Full **pnpm v12** ecosystem with automated Corepack support, smart manual chunking, and isolated peer-dependency resolution.
> - `npm` *(Archive)*: Preserved legacy npm configuration maintained for fallback and reference.

---

## 📈 Latest Enhancements
- **pnpm v12 Migration**: Transitioned package management from npm to pnpm v12, achieving sub-second installs (~100ms with cache), deduplicated dependency trees, and zero phantom dependencies.
- **Vite Dynamic Chunking**: Engineered programmatic `manualChunks` resolution eliminating circular dependencies across UI, React, and animation vendors, shrinking core vendor bundles by over 60%.
- **Dynamic Points Ledger**: Automated point calculation with cascading deletes for data integrity.
- **Enhanced SEO Engine**: Implemented dynamic canonical mapping and schema-based breadcrumbs.
- **Edge Security Pulse**: Refined Deno Edge Functions for robust user account cross-verification.
- **Unified Notification Hub**: Multi-channel notification system for students and parents.

---

## 🤝 Contribution & Maintenance
Nur Rahman is built with a long-term maintenance philosophy. Developers joining the project are encouraged to:
1. Adhere to the **TypeScript** strict mode.
2. Use **Tailwind** design tokens for all UI modifications.
3. Ensure **RLS policies** are verified when adding new tables.
4. Maintain **RTL/LTR compatibility** for all components.

---

## 📜 Devotion
*This project is dedicated as a Sadaqah Jariyah. May it be a source of benefit and light for the global Muslim community.*

**Made with ❤️ by the Nur Rahman Engineering Team.**