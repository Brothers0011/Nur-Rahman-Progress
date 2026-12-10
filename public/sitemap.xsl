<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html xmlns="http://www.w3.org/1999/xhtml" lang="ar" dir="rtl">
      <head>
        <title>خريطة الموقع | مؤسسة نور الرحمن</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&amp;family=Playfair+Display:wght@400;600;700&amp;display=swap" rel="stylesheet"/>
        <style type="text/css">
          :root {
            --bg: #0a0e14;
            --card: #121820;
            --primary: #14b8a6;
            --gold: #d4af37;
            --text: #e2e8f0;
            --text-muted: #94a3b8;
            --border: rgba(255, 255, 255, 0.08);
          }
          * {
            box-sizing: border-box;
          }
          body {
            font-family: 'Amiri', serif;
            background-color: var(--bg);
            color: var(--text);
            margin: 0;
            padding: 20px;
            line-height: 1.8;
          }
          .container {
            max-width: 1000px;
            margin: 40px auto;
          }
          .header {
            padding: 40px;
            text-align: center;
            background: linear-gradient(135deg, var(--card), #0a0e14);
            border-radius: 24px;
            border: 1px solid var(--border);
            margin-bottom: 30px;
          }
          .lang-switcher {
            display: flex;
            justify-content: center;
            gap: 10px;
            margin-bottom: 25px;
            direction: rtl !important;
            flex-wrap: wrap;
          }
          .lang-btn {
            padding: 8px 16px;
            border-radius: 50px;
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid var(--border);
            color: var(--text-muted);
            text-decoration: none;
            font-size: 0.9rem;
            transition: all 0.3s ease;
            cursor: pointer;
            display: inline-block;
            white-space: nowrap;
          }
          
          @media (max-width: 600px) {
            .lang-switcher {
              flex-wrap: nowrap;
              overflow-x: auto;
              justify-content: flex-start;
              padding-bottom: 15px;
              -webkit-overflow-scrolling: touch;
              scrollbar-width: none;
            }
            .lang-switcher::-webkit-scrollbar {
              display: none;
            }
            .lang-btn {
              flex: 0 0 auto;
              font-size: 0.85rem;
              padding: 6px 14px;
            }
          }
          /* Hidden Radio Logic */
          .lang-radio {
            display: none;
          }
          .lang-en, .lang-tr, .lang-de, .lang-ru {
            display: none;
          }
          /* Arabic Selected */
          #radio-ar:checked ~ .container {
            direction: rtl;
            text-align: right;
          }
          #radio-ar:checked ~ .container .lang-ar {
            display: inline !important;
          }
          #radio-ar:checked ~ .container .lang-btn[for="radio-ar"] {
            background: var(--primary);
            color: #000;
            font-weight: bold;
          }
          /* English Selected */
          #radio-en:checked ~ .container {
            direction: ltr;
            text-align: left;
          }
          #radio-en:checked ~ .container .lang-ar {
            display: none !important;
          }
          #radio-en:checked ~ .container .lang-en {
            display: inline !important;
          }
          #radio-en:checked ~ .container .lang-btn[for="radio-en"] {
            background: var(--primary);
            color: #000;
            font-weight: bold;
          }
          /* Turkish Selected */
          #radio-tr:checked ~ .container {
            direction: ltr;
            text-align: left;
          }
          #radio-tr:checked ~ .container .lang-ar {
            display: none !important;
          }
          #radio-tr:checked ~ .container .lang-tr {
            display: inline !important;
          }
          #radio-tr:checked ~ .container .lang-btn[for="radio-tr"] {
            background: var(--primary);
            color: #000;
            font-weight: bold;
          }
          /* German Selected */
          #radio-de:checked ~ .container {
            direction: ltr;
            text-align: left;
          }
          #radio-de:checked ~ .container .lang-ar {
            display: none !important;
          }
          #radio-de:checked ~ .container .lang-de {
            display: inline !important;
          }
          #radio-de:checked ~ .container .lang-btn[for="radio-de"] {
            background: var(--primary);
            color: #000;
            font-weight: bold;
          }
          /* Russian Selected */
          #radio-ru:checked ~ .container {
            direction: ltr;
            text-align: left;
          }
          #radio-ru:checked ~ .container .lang-ar {
            display: none !important;
          }
          #radio-ru:checked ~ .container .lang-ru {
            display: inline !important;
          }
          #radio-ru:checked ~ .container .lang-btn[for="radio-ru"] {
            background: var(--primary);
            color: #000;
            font-weight: bold;
          }
          .url-item {
            background: var(--card);
            padding: 20px;
            border-radius: 15px;
            border: 1px solid var(--border);
            margin-bottom: 10px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .url-item a {
            color: var(--text);
            text-decoration: none;
            font-family: 'Playfair Display', serif;
            transition: color 0.3s ease;
          }
          .url-item a:hover {
            color: var(--gold);
          }
          .meta {
            font-size: 0.8rem;
            color: var(--text-muted);
            margin-top: 5px;
          }
          .badge {
            color: var(--primary);
            background: rgba(20,184,166,0.1);
            padding: 4px 10px;
            border-radius: 5px;
            font-family: 'Outfit', sans-serif;
            font-weight: 600;
          }
          .footer {
            text-align: center;
            padding: 60px 20px 5px;
            color: var(--text-muted);
            font-size: 0.9rem;
            opacity: 0.6;
            letter-spacing: 0.5px;
            border-top: 1px solid var(--border);
            margin-top: 40px;
          }
        </style>
      </head>
      <body>
        <input type="radio" id="radio-ar" name="lang-select" class="lang-radio" checked="checked"/>
        <input type="radio" id="radio-en" name="lang-select" class="lang-radio"/>
        <input type="radio" id="radio-tr" name="lang-select" class="lang-radio"/>
        <input type="radio" id="radio-de" name="lang-select" class="lang-radio"/>
        <input type="radio" id="radio-ru" name="lang-select" class="lang-radio"/>
        <div class="container">
          <div class="header">
            <div class="lang-switcher">
              <label for="radio-ar" class="lang-btn">العربية</label>
              <label for="radio-en" class="lang-btn">English</label>
              <label for="radio-tr" class="lang-btn">Türkçe</label>
              <label for="radio-de" class="lang-btn">Deutsch</label>
              <label for="radio-ru" class="lang-btn">Русский</label>
            </div>
            <h1 style="color: var(--gold); margin-top: 15px;">
              <span class="lang-ar" style="font-family: 'Amiri', serif;">خريطة الموقع</span>
              <span class="lang-en" style="font-family: 'Playfair Display', serif;">Sitemap Explorer</span>
              <span class="lang-tr" style="font-family: 'Playfair Display', serif;">Site Haritası</span>
              <span class="lang-de" style="font-family: 'Playfair Display', serif;">Seitenverzeichnis</span>
              <span class="lang-ru" style="font-family: 'Playfair Display', serif;">Карта сайта</span>
            </h1>
          </div>
          <div class="content">
            <xsl:for-each select="sitemap:urlset/sitemap:url">
              <div class="url-item">
                <div class="info">
                  <div style="color: var(--primary); font-weight: 600; font-size: 1.1rem; margin-bottom: 4px;">
                    <xsl:choose>
                      <xsl:when test="sitemap:loc='https://nur-rahman.com/'">
                        <span class="lang-ar">الصفحة الرئيسية</span>
                        <span class="lang-en">Home Page</span>
                        <span class="lang-tr">Ana Sayfa</span>
                        <span class="lang-de">Startseite</span>
                        <span class="lang-ru">Главная страница</span>
                      </xsl:when>
                      <xsl:when test="contains(sitemap:loc, '/courses')">
                        <span class="lang-ar">دوراتنا</span>
                        <span class="lang-en">Our Courses</span>
                        <span class="lang-tr">Kurslarımız</span>
                        <span class="lang-de">Unsere Kurse</span>
                        <span class="lang-ru">Наши курсы</span>
                      </xsl:when>
                      <xsl:when test="contains(sitemap:loc, '/radio')">
                        <span class="lang-ar">إذاعة نور الرحمن</span>
                        <span class="lang-en">Nur-Rahman Radio</span>
                        <span class="lang-tr">Nur-Rahman Radyo</span>
                        <span class="lang-de">Nur-Rahman Radio</span>
                        <span class="lang-ru">Радио Нур-Рахман</span>
                      </xsl:when>
                      <xsl:when test="contains(sitemap:loc, '/about')">
                        <span class="lang-ar">من نحن</span>
                        <span class="lang-en">About Us</span>
                        <span class="lang-tr">Hakkımızda</span>
                        <span class="lang-de">Über uns</span>
                        <span class="lang-ru">О нас</span>
                      </xsl:when>
                      <xsl:when test="contains(sitemap:loc, '/e-learning')">
                        <span class="lang-ar">التعليم الإلكتروني</span>
                        <span class="lang-en">E-Learning Platform</span>
                        <span class="lang-tr">E-Öğrenme Platformu</span>
                        <span class="lang-de">E-Learning-Plattform</span>
                        <span class="lang-ru">Электронное обучение</span>
                      </xsl:when>
                      <xsl:when test="contains(sitemap:loc, '/educational-radio')">
                        <span class="lang-ar">الإذاعة التعليمية</span>
                        <span class="lang-en">Educational Radio</span>
                        <span class="lang-tr">Eğitim Radyosu</span>
                        <span class="lang-de">Bildungsradio</span>
                        <span class="lang-ru">Образовательное радио</span>
                      </xsl:when>
                      <xsl:when test="contains(sitemap:loc, 'privacy-policy.html')">
                        <span class="lang-ar">سياسة الخصوصية</span>
                        <span class="lang-en">Privacy Policy</span>
                        <span class="lang-tr">Gizlilik Politikası</span>
                        <span class="lang-de">Datenschutz</span>
                        <span class="lang-ru">Политика конфиденциальности</span>
                      </xsl:when>
                    </xsl:choose>
                  </div>
                  <a href="{sitemap:loc}">
                    <xsl:variable name="displayUrl" select="substring-after(sitemap:loc, 'https://')"/>
                    <xsl:choose>
                      <xsl:when test="$displayUrl='nur-rahman.com/'">nur-rahman.com</xsl:when>
                      <xsl:otherwise>
                        <xsl:value-of select="$displayUrl"/>
                      </xsl:otherwise>
                    </xsl:choose>
                  </a>
                  <div class="meta">
                    <span class="lang-ar">آخر تحديث: </span>
                    <span class="lang-en">Last Modified: </span>
                    <span class="lang-tr">Son Güncelleme: </span>
                    <span class="lang-de">Zuletzt geändert: </span>
                    <span class="lang-ru">Последнее изменение: </span>
                    <xsl:value-of select="substring(sitemap:lastmod, 0, 11)"/>
                  </div>
                </div>
                <div class="badge">
                  <span class="lang-ar">الأولوية: </span>
                  <span class="lang-en">Priority: </span>
                  <span class="lang-tr">Öncelik: </span>
                  <span class="lang-de">Priorität: </span>
                  <span class="lang-ru">Приоритет: </span>
                  <xsl:value-of select="sitemap:priority"/>
                </div>
              </div>
            </xsl:for-each>
          </div>
          <div class="footer">
            <span class="lang-ar">جميع الحقوق محفوظة 2026 ©</span>
            <span class="lang-en">All rights reserved © 2026</span>
            <span class="lang-tr">Tüm hakları saklıdır © 2026</span>
            <span class="lang-de">Alle Rechte vorbehalten © 2026</span>
            <span class="lang-ru">Все права защищены © 2026</span>
            
            <div style="margin-top: 15px; font-size: 0.85rem;">
                <style>
                    .footer-link { color: var(--text-muted); text-decoration: none; margin: 0 10px; transition: color 0.3s; }
                    .footer-link:hover { color: var(--gold); text-decoration: underline; }
                </style>
                
                <span class="lang-ar">
                    <a href="/privacy-policy.html" class="footer-link">سياسة الخصوصية</a> | <a href="/sitemap.xml" class="footer-link">خريطة الموقع</a>
                </span>
                <span class="lang-en">
                    <a href="/privacy-policy.html" class="footer-link">Privacy Policy</a> | <a href="/sitemap.xml" class="footer-link">Sitemap</a>
                </span>
                <span class="lang-tr">
                    <a href="/privacy-policy.html" class="footer-link">Gizlilik Politikası</a> | <a href="/sitemap.xml" class="footer-link">Site Haritası</a>
                </span>
                <span class="lang-de">
                    <a href="/privacy-policy.html" class="footer-link">Datenschutz</a> | <a href="/sitemap.xml" class="footer-link">Seitenverzeichnis</a>
                </span>
                <span class="lang-ru">
                    <a href="/privacy-policy.html" class="footer-link">Политика конфиденциальности</a> | <a href="/sitemap.xml" class="footer-link">Карта сайта</a>
                </span>
            </div>
          </div>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
