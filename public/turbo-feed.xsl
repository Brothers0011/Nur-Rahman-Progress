<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:turbo="http://turbo.yandex.ru" xmlns:yandex="http://news.yandex.ru" xmlns:media="http://search.yahoo.com/mrss/">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="ar" dir="rtl">
      <head>
        <title>خلاصة الصفحات السريعة | مؤسسة نور الرحمن</title>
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
          .feed-item {
            background: var(--card);
            border-radius: 20px;
            padding: 30px;
            margin-bottom: 25px;
            border: 1px solid var(--border);
            position: relative;
            overflow: hidden;
          }
          .feed-item h2 {
            margin: 0 0 15px 0;
            font-size: 1.6rem;
            color: var(--primary);
          }
          .action-btn {
            display: inline-block;
            background: var(--primary);
            color: #0a0e14;
            text-decoration: none;
            padding: 8px 20px;
            border-radius: 10px;
            font-weight: 700;
            transition: all 0.3s ease;
          }
          .action-btn:hover {
            background: var(--gold);
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(212, 175, 55, 0.2);
          }
          .feed-link {
            color: var(--text-muted);
            text-decoration: none;
            font-family: 'Outfit', sans-serif;
            font-size: 0.85rem;
            transition: color 0.3s ease;
          }
          .feed-link:hover {
            color: var(--gold);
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
              <span class="lang-ar" style="font-family: 'Amiri', serif;">خلاصة الصفحات السريعة</span>
              <span class="lang-en" style="font-family: 'Playfair Display', serif;">Instant Content Feed</span>
              <span class="lang-tr" style="font-family: 'Playfair Display', serif;">Hızlı İçerik Beslemesi</span>
              <span class="lang-de" style="font-family: 'Playfair Display', serif;">Quick Content Feed</span>
              <span class="lang-ru" style="font-family: 'Playfair Display', serif;">Мгновенная лента контента</span>
            </h1>
          </div>
          <div class="content">
            <xsl:for-each select="rss/channel/item">
              <div class="feed-item">
                <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 10px;">
                  <span class="lang-ar">نشر في: </span>
                  <span class="lang-en">Published on: </span>
                  <span class="lang-tr">Yayınlandı: </span>
                  <span class="lang-de">Veröffentlicht am: </span>
                  <span class="lang-ru">Опубликовано: </span>
                  <xsl:value-of select="pubDate"/>
                </div>
                <h2>
                  <xsl:value-of select="title"/>
                </h2>
                <div style="margin-bottom: 15px;">
                  <a href="{link}" class="feed-link">
                    <xsl:variable name="displayUrl" select="substring-after(link, 'https://')"/>
                    <xsl:choose>
                      <xsl:when test="$displayUrl='nur-rahman.com/'">nur-rahman.com</xsl:when>
                      <xsl:otherwise>
                        <xsl:value-of select="$displayUrl"/>
                      </xsl:otherwise>
                    </xsl:choose>
                  </a>
                </div>
                <a href="{link}" class="action-btn">
                  <span class="lang-ar">اقرأ المزيد</span>
                  <span class="lang-en">Read More</span>
                  <span class="lang-tr">Devamını Oku</span>
                  <span class="lang-de">Weiterlesen</span>
                  <span class="lang-ru">Читать далее</span>
                </a>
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
