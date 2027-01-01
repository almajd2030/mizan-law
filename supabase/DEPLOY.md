# نشر function الـOCR (الميزان)

المشروع: mjd-ask (ref: lqsfohecdodmfmahfbjj)

1) حفظ المفتاح كـsecret (لا يُكتب في الكود):
   supabase secrets set GEMINI_KEY=<key> --project-ref lqsfohecdodmfmahfbjj
   supabase secrets set DAILY_LIMIT=30 --project-ref lqsfohecdodmfmahfbjj

2) النشر:
   supabase functions deploy ocr --project-ref lqsfohecdodmfmahfbjj --no-verify-jwt

3) في التطبيق: حط رابط الـfunction في index.html قبل app.v4.js:
   <script>window.MIZAN_OCR_ENDPOINT="https://lqsfohecdodmfmahfbjj.supabase.co/functions/v1/ocr";</script>

الحد: 30 صفحة/جهاز/يوم (header: x-device-id)، وكل رد فيه النص + ثقة + عدد المقاطع غير المقروءة.
