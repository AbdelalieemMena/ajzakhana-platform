# تشغيل أجزخانة محليًا

هذا الملف للتجربة على جهازك (Windows أو Linux/macOS). لا ترفع ملف `.env` إلى GitHub.

## مرة واحدة قبل أول تشغيل

1. ثبّت [Node.js 20+](https://nodejs.org/).
2. افتح PowerShell داخل مجلد المشروع (`ajzakhana-published`).
3. ثبّت الحزم:

```powershell
pnpm install --frozen-lockfile
```

لو `pnpm` غير متاح في الـ PATH:

```powershell
npx pnpm install --frozen-lockfile
```

4. انسخ البيئة المحلية:

```powershell
Copy-Item .env.example .env
```

5. املأ `.env` بالقيم الحقيقية (من غير ما تلصقها في الشات أو في git):
   - `DATABASE_URL` — رابط **Postgres على Neon** (pooled URL)
   - `JWT_SECRET` — سر عشوائي قوي لتوقيع جلسات الدخول
   - `ROOT_ADMIN_EMAILS` — بريد المشرف المالك (اختياري محليًا)
   - `TELEGRAM_BOT_TOKEN` و`TELEGRAM_WEBHOOK_SECRET` و`TELEGRAM_GROUP_CHAT_ID` و`CRON_SECRET` — لتفعيل بوت Telegram والتذكيرات المجدولة (اختياري محليًا)

6. طبّق ترحيلات القاعدة وتحقق منها:

```powershell
pnpm db:migrate
pnpm db:check
pnpm db:ping
```

## كل مرة تشغّل المشروع

من PowerShell داخل مجلد المشروع:

```powershell
pnpm dev
```

الأمران `pnpm dev` و`pnpm start` يعملان الآن مباشرة على Windows وLinux/macOS عبر `scripts/run-with-env.mjs` دون حاجة لتعيين `NODE_ENV` يدويًا.

انتظر حتى تظهر رسالة مثل:

```text
Server running on http://localhost:3000/
```

لو المنفذ `3000` مشغول، السيرفر يختار المنفذ التالي تلقائيًا. افتح الرابط الظاهر في الطرفية، وللإيقاف اضغط `Ctrl+C`.

## تذكيرات Telegram والجدولة

- المسار `/api/scheduled/reminders` (يدعم `GET` و`POST`) محمي بـ `Authorization: Bearer $CRON_SECRET` أو الترويسة `x-telegram-bot-api-secret-token`.
- يكتب التذكيرات المستحقة (التركيز، الصلاة، الامتحانات القادمة، أهداف الغرف المتأخرة) في `reminder_events` ويرسل **الجديدة فقط** عبر Telegram لكل طالب ربط حسابه، بدون تكرار.
- الكرون اليومي `/api/scheduled/telegram/daily` يشغّل فحص التذكيرات الأكاديمية تلقائيًا كل يوم (متوافق مع Vercel Hobby).
- لو أردت تذكيرات التركيز والصلاة بدقة دقائق، اربط أي خدمة cron مجانية (مثل `cron-job.org`) تضرب `/api/scheduled/reminders?window=10` كل 5 دقائق بالترويسة السرية.

## تحديد معدل الطلبات (Rate Limiting)

يُحفظ العدّاد الآن في جدول Postgres `rate_limit_buckets` (الترحيل `0014_rate_limit_buckets`) ليبقى فعّالًا عبر كل نسخ Vercel. إذا لم يُطبّق الترحيل بعد، يرجع السيرفر مؤقتًا للذاكرة المحلية ويسجّل تحذيرًا واضحًا حتى تشغّل `pnpm db:migrate`.

## صفحات تجربها

| الصفحة | الرابط |
| --- | --- |
| الرئيسية | `/` |
| أجزخانتك | `/ajzakhantak` |
| التسعير والتحويل | `/pricing` |
| بيان الخصوصية | `/privacy` |
| تسجيل الدخول (بريد وكلمة مرور) | `/login` |
| اليوم | `/today` |
| المواد / الامتحانات / البطاقات / المعدل / الجدول | `/subjects` · `/exams` · `/flashcards` · `/gpa` · `/schedule` |
| غرف المذاكرة | `/rooms` |
| الإعدادات (ربط Telegram وولي الأمر) | `/settings` |
| سوبر أدمن | `/admin` (حساب مشرف) |
| استوديو المحتوى | `/studio` (نفس حساب السوبر أدمن) |
| التقارير | `/admin/reports` |

## تسجيل الدخول محليًا (سوبر أدمن)

في بيئة التطوير فقط ومن نفس الجهاز (`localhost`)، المسار `/api/dev/owner-login` يسجّلك كسوبر أدمن عندما يكون `OAUTH_SERVER_URL` فارغًا. هذا المسار مقفول في الإنتاج (`NODE_ENV=production`).

أما تسجيل الدخول العادي للطلاب فيتم عبر `/login` بالبريد الإلكتروني وكلمة المرور (`POST /api/auth/register` و`POST /api/auth/login`).

## فحوصات الجودة

```powershell
pnpm check
pnpm test
pnpm db:check
pnpm build
```

## ملاحظات

- الصور المحلية للصفحة الرئيسية في `client/public/images`.
- الشعارات في `client/public/logos`.
- التفاصيل التشغيلية الأوسع في `docs/ops/RUNBOOK.md`.
