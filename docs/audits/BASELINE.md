# Baseline — 15 سبتمبر 2026

نافذة القياس: فرع `launch-readiness` قبل مهام الإطلاق، مع تعديلات غير مرفوعة لبورد الغرفة (كانبان / روابط / تعليقات / ترتيب عناوين).

## أوامر التحقق

| أمر | النتيجة |
|---|---|
| `pnpm check` (`tsc --noEmit`) | نجح |
| `pnpm test` (`vitest run`) | **29 ملفًا، 125 اختبارًا، كلها ناجحة** |

مدة الاختبارات حوالي 55 ثانية على جهاز التطوير.

## إحصاءات المستودع

| مقياس | العدد | ملاحظة |
|---|---:|---|
| أنماط المسارات في `App.tsx` | 19 | منها `/admin/:section` و`/studio/:pageKey` وcatch-all |
| مكوّنات صفحة مربوطة بمسار | 17 | `ComponentShowcase` غير مربوط |
| جداول Drizzle | 35 | `drizzle/schema.ts` |
| ملفات Vitest تحت `server/` | 29 | لا اختبارات عميل |
| ملفات أطول من 800 سطر | 4 | انظر أدناه |
| مسارات GitHub Actions | 0 | قبل T-09 |

### المسارات

`/` · `/today` · `/subjects` · `/subjects/:subjectId` · `/calendar` · `/space` · `/rooms` · `/rooms/:roomId` · `/profile` · `/analytics` · `/settings` · `/nawawi` · `/pricing` · `/admin` · `/admin/:section` · `/studio` · `/studio/:pageKey` · `/share/achievement/:shareToken` · `/404`

### ملفات > 800 سطر

| أسطر | ملف |
|---:|---|
| 1405 | `client/src/pages/ComponentShowcase.tsx` |
| 1386 | `client/src/pages/Home.tsx` |
| 1161 | `server/live-ui.render.test.ts` |
| 1017 | `server/product.db.ts` |

### `todo.md`

618 سطرًا، 352 بندًا مكتملًا، **صفر** بنود مفتوحة. أرشيف تسليم لا خطة حالية.

## صادرات بلا مستورد إنتاجي

| الرمز | المكان | الحالة |
|---|---|---|
| `ComponentShowcase` | `client/src/pages/ComponentShowcase.tsx` | غير مربوط بمسار |
| `AIChatBox` | `client/src/components/AIChatBox.tsx` | يُستورد فقط من المعرض أعلاه |
| `TRIAL_DURATION_DAYS` | `server/saas.ts` | معلن بلا مستهلك |
| `MapView` | `client/src/components/Map.tsx` | بلا مستورد |
| `invokeLLM` / توليد الصور / التفريغ | `server/_core/*` | بلا مسار إنتاج |
| `business.admin.exportNotice` | `server/business.router.ts` | إجراء موجود بلا واجهة تحميل |

## فجوات تجارية معروفة قبل المهام

- لا عمود إحالة على `users` ولا حفظ لرمز المشاركة عند التسجيل.
- شريط إعلان 1 نوفمبر داخل التطبيق: **حي** على قشرة الطالب (`NovemberBanner`) حتى 1 نوفمبر.
- لا CI.
- مقاييس المشغّل في لوحة `/admin` ما زالت خليطًا من عيّنات وبيانات حيّة للطلبات.
- صور الصفحة الرئيسية تعتمد على `/manus-storage/` الذي ينكسر بلا Forge.
- الشعارات موجودة في جذر `logos/` وغير مُقدَّمة عبر `client/public` في هذه اللقطة.

## استطلاع العميل

- `DashboardLayout` يسأل إشعارات الغرفة كل 2500 ms.
- `RoomWorkspace` يسأل الجلسة النشطة كل 2000 ms.
- حد جسم الطلب الحالي: 2 MB في `server/_core/app.ts`.
