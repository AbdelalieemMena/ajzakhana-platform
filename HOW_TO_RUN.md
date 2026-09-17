# تشغيل أجزخانة محليًا

هذا الملف للتجربة على جهازك (Windows). لا ترفع ملف `.env` إلى GitHub.

## مرة واحدة قبل أول تشغيل

1. ثبّت [Node.js 20+](https://nodejs.org/) إن لم يكن موجودًا.
2. افتح PowerShell داخل مجلد المشروع:
   `d:\About Me\ajzakhana-business-kit\ajzakhana-published`
3. ثبّت الحزم:

```powershell
node node_modules\pnpm\bin\pnpm.cjs install
```

لو المجلد `node_modules` مش موجود أصلًا:

```powershell
npx pnpm install
```

4. انسخ البيئة المحلية:

```powershell
Copy-Item .env.example .env
```

5. املأ `.env` بالقيم الحقيقية (من غير ما تلصقها هنا ولا في الشات):
   - `DATABASE_URL` — رابط MySQL (Railway أو غيره)
   - `JWT_SECRET`
   - `OAUTH_SERVER_URL` و`VITE_APP_ID` و`VITE_OAUTH_PORTAL_URL` لو عايز تسجّل دخول
   - `OWNER_OPEN_ID` لحساب المالك

6. طبّق ترحيلات القاعدة (بعد ما `DATABASE_URL` يبقى صحيح):

```powershell
node node_modules\pnpm\bin\pnpm.cjs db:migrate
node node_modules\pnpm\bin\pnpm.cjs db:ping
```

## كل مرة تشغّل المشروع

من PowerShell داخل مجلد المشروع:

```powershell
$env:NODE_ENV = "development"
node node_modules\tsx\dist\cli.mjs watch server\_core\index.ts
```

أو، لو `pnpm` شغال عندك في الـ PATH:

```powershell
$env:NODE_ENV = "development"
pnpm exec tsx watch server/_core/index.ts
```

لا تكتب `NODE_ENV=development` في نفس السطر كما في Linux؛ PowerShell مش بيفهم الصيغة دي.

انتظر حتى تظهر رسالة مثل:

```text
Server running on http://localhost:3000/
```

لو 3000 مشغول، السيرفر يختار المنفذ التالي (غالبًا 3001).

افتح المتصفح على الرابط المكتوب في الطرفية.

للإيقاف: في نفس نافذة PowerShell اضغط `Ctrl+C`.

## صفحات تجربها

| الصفحة | الرابط |
|---|---|
| الرئيسية | `/` |
| التسعير والتحويل | `/pricing` |
| بيان الخصوصية | `/privacy` |
| اليوم | `/today` (بعد تسجيل الدخول) |
| غرف المذاكرة | `/rooms` |
| سوبر أدمن | `/admin` (حساب مشرف) |
| استوديو المحتوى | `/studio` (نفس حساب السوبر أدمن) |
| التقارير | `/admin/reports` |

## تسجيل الدخول محليًا (سوبر أدمن)

لو `OAUTH_SERVER_URL` و`VITE_OAUTH_PORTAL_URL` فاضيين، زر «ابدأ الدخول» يسجّلك كسوبر أدمن `abmena333@gmail.com` على نفس الجهاز فقط (من `localhost` وفي بيئة التطوير).

بعد الدخول افتح `/admin` أو `/studio`. مسارات التشغيل دي مستقلة عن سايدبار الطالب ودعم الموقع.

هذا المسار مقفول في الإنتاج ومع OAuth الحقيقي.

## فحوصات اختيارية

```powershell
node node_modules\pnpm\bin\pnpm.cjs check
node node_modules\pnpm\bin\pnpm.cjs test
```

## ملاحظات

- الصور المحلية للصفحة الرئيسية في `client/public/images`.
- الشعارات في `client/public/logos`.
- أوامر القاعدة تحتاج `DATABASE_URL` في `.env`.
- التفاصيل التشغيلية الأوسع في `docs/ops/RUNBOOK.md`.
