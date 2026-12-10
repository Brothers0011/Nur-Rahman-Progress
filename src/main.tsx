import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { SUPABASE_CONFIGURED } from "@/integrations/supabase/client";

/** شاشة بسيطة بدل صفحة سوداء إن بُني الموقع بلا متغيرات Supabase */
const NotConfigured = () => (
  <div dir="rtl" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, background: "#0b1220", color: "#e5e7eb", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
    <div style={{ maxWidth: 420 }}>
      <h1 style={{ fontSize: 22, marginBottom: 12, color: "#d4a94a" }}>الموقع غير مربوط بقاعدة البيانات</h1>
      <p style={{ lineHeight: 1.8, opacity: 0.85 }}>
        أضف متغيرات البيئة VITE_SUPABASE_URL و VITE_SUPABASE_PUBLISHABLE_KEY في إعدادات الاستضافة، ثم أعد النشر.
      </p>
    </div>
  </div>
);

createRoot(document.getElementById("root")!).render(SUPABASE_CONFIGURED ? <App /> : <NotConfigured />);
