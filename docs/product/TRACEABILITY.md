# مصفوفة التتبع التجارية

كل صف متطلب في النطاق التجاري لغرف المذاكرة. الحالة من المستودع لا من الذاكرة. الفجوات مكتوبة صراحة.

| ID | Requirement | Status | Module | Test | Design note | User-facing text | Verified on |
|---|---|---|---|---|---|---|---|
| C-01 | الغرف مجانية حتى 1 نوفمبر 2026 ثم تُقفل بلا استحقاق | implemented | `server/saas.ts` `canUseStudyRooms` | `server/saas.test.ts` | لا يُقفل يوم/مواد/عبادة/مساحة | `ROOM_PAYWALL_MESSAGE` | 2026-09-15 |
| C-02 | فردي 40/400 ومؤسسة 180/1800 ج.م حتى 5 مقاعد | implemented | `DEFAULT_SAAS_PLANS` | `server/saas.test.ts` | الأسعار من الكتالوج لا من الواجهة | `/pricing` | 2026-09-15 |
| C-03 | تحصيل بتحويل يدوي ثم تأكيد مشرف | implemented | `submitSubscriptionOrder` `reviewSubscriptionOrder` | `server/saas.payment-path.test.ts` | أرقام الحساب من إعداد المشرف فقط | «حوّل… ثم أتمّ الباب» | 2026-09-17 |
| C-04 | سقف خمسة مقاعد ورفض السادسة | implemented | `inviteOrganizationMember` | `server/saas.payment-path.test.ts` | المالك يُحتسب مقعدًا اليوم | «اكتملت المقاعد الخمسة» | 2026-09-17 |
| C-05 | منحة أجزخانة تفتح الغرف دون إيحاء بالنقص | implemented | `saveAccessGrant` | `server/saas.payment-path.test.ts` | الصياغة في `grantUserCopy` | «الرفقة حق، لا منّة» | 2026-09-17 |
| C-06 | إعلان داخل التطبيق قبل 1 نوفمبر | **implemented** | `NovemberBanner` في قشرة الطالب | `server/november-banner.render.test.ts` | إخفاء أسبوع في localStorage؛ يختفي بعد 1 نوفمبر | `NOVEMBER_BANNER_*` | 2026-09-17 |
| C-07 | تصدير بريد يدوي وقالب عربي | **partial** | `exportLaunchNoticeAudience` | no non-admin refusal test dedicated | لا مزوّد بريد | القالب في `CURRENT_USERS_NOTICE_EMAIL` بلا زر تنزيل | 2026-09-15 |
| C-08 | إحالة من رابط مشاركة إلى حساب جديد | **gap** | — | — | لا عمود `referredByShareToken` | — | 2026-09-15 |
| C-09 | عرض المشاركة لحظة فتح الإنجاز | **partial** | `Profile` `AchievementShare` | `server/social.features.test.ts` | المشاركة موجودة في الملف لا عند الاكتساب | شارة «البداية المباركة» | 2026-09-15 |
| C-10 | مقاييس مشغّل مقابل أهداف T-01 | **gap** | لوحة `/admin` تعرض عيّنات في التقارير | — | صفحة `/analytics` للطالب وليست للمشغّل | — | 2026-09-15 |
| C-11 | مقارنة سعر المقعد للمؤسسة | **partial** | نص ثابت في `Pricing.tsx` | — | يجب أن يُشتق من الباقات | «180 بدل 200» | 2026-09-15 |
| C-12 | عزل بيانات المستخدم | implemented | كل استعلامات المنتج تصفّي `userId` | `server/user-isolation.e2e.test.ts` | لا تُضعف | — | 2026-09-15 |
| C-13 | معرض المكوّنات غير جزء من المنتج | **orphan** | `ComponentShowcase.tsx` `AIChatBox.tsx` | غير مربوط | يُحذف ما لم يقرر المالك إبقاؤه | — | 2026-09-15 |

## تغطية PRD v2.0 — مسار الدفع

مرجع الاختبار: `server/saas.payment-path.test.ts`.

| ID | Requirement | Status | Test |
|---|---|---|---|
| FR-SUB-02 | صفحة التسعير والباقات الأربع | **shipped** | `FR-SUB-02 renders the four priced plans…` |
| FR-SUB-03 | إرسال إقرار التحويل | **shipped** | `FR-SUB-03 accepts a transfer declaration…` |
| FR-ADM-01 | طابور الطلبات المعلقة للمشرف | **shipped** | `FR-ADM-01 shows pending orders…` |
| AC-02 | تأكيد فردي 30 يومًا + رفض التأكيد المكرر + تراجع الكتابة | **shipped** | `AC-02 confirms…` و`AC-02 rolls back…` |
| AC-03 | سقف 5 مقاعد + دعوة بعد الإزالة + fail closed | **shipped** | `AC-03 refuses a sixth seat…` و`AC-03 blocks an invite…` |
| AC-04 | منحة ليست دفعة وتنتهي في تاريخها | **shipped** | `AC-04 issues a grant…` |
| FR-SUB-07 | رفض الطلب بلا وصول مع سجل تدقيق | **shipped** | `FR-SUB-07 rejects an order…` |
| NFR-SEC-04 | حد معدل لـ checkout وauth | **shipped** | `NFR-SEC-04 rate-limits…` (8 / 30 لكل 10 دقائق) |
| NFR-MNT-01 | Type-check نظيف | **enforced** | `.github/workflows/ci.yml` وظيفة `Type-check` → `pnpm check` |
| NFR-TST-01 | Type-check والحزمة على كل push/PR لـ `main` | **enforced** | `.github/workflows/ci.yml` وظيفتا `Type-check` و`Test suite` |
| FR-NTF-04 | شريط 1 نوفمبر أسبوعي حتى تاريخ القفل | **shipped** | `server/november-banner.render.test.ts` |

`format:check` غير موجود في `package.json` (يوجد `format` كاتب فقط) فلم يُضف. مراجعة ثغرات الاعتمادات `NFR-SEC-08` مؤجلة لـ R3.

## كود بلا متطلب تجاري

- `client/src/pages/ComponentShowcase.tsx` — غير مستورد من أي مسار. (`FR-UI-W1` ما زال يتيمًا؛ خارج نطاق اختبارات الدفع)
- `client/src/components/AIChatBox.tsx` — مستورد فقط من الملف أعلاه.
- `TRIAL_DURATION_DAYS` — تجربة زمنية خارج النطاق (`FR-SUB-W1` لم يُمس).
