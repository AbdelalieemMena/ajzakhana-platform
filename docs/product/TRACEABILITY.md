# مصفوفة التتبع التجارية

كل صف متطلب في النطاق التجاري لغرف المذاكرة. الحالة من المستودع لا من الذاكرة. الفجوات مكتوبة صراحة.

| ID | Requirement | Status | Module | Test | Design note | User-facing text | Verified on |
|---|---|---|---|---|---|---|---|
| C-01 | الغرف مجانية حتى 1 نوفمبر 2026 ثم تُقفل بلا استحقاق | implemented | `server/saas.ts` `canUseStudyRooms` | `server/saas.test.ts` | لا يُقفل يوم/مواد/عبادة/مساحة | `ROOM_PAYWALL_MESSAGE` | 2026-09-15 |
| C-02 | فردي 40/400 ومؤسسة 180/1800 ج.م حتى 5 مقاعد | implemented | `DEFAULT_SAAS_PLANS` | `server/saas.test.ts` | الأسعار من الكتالوج لا من الواجهة | `/pricing` | 2026-09-15 |
| C-03 | تحصيل بتحويل يدوي ثم تأكيد مشرف | implemented | `submitSubscriptionOrder` `reviewSubscriptionOrder` | gap: no dedicated money-path tests before T-21 | أرقام الحساب من إعداد المشرف فقط | «حوّل… ثم أتمّ الباب» | 2026-09-15 |
| C-04 | سقف خمسة مقاعد ورفض السادسة | implemented | `inviteOrganizationMember` | gap until T-21 | المالك يُحتسب مقعدًا اليوم | «اكتملت المقاعد الخمسة» | 2026-09-15 |
| C-05 | منحة أجزخانة تفتح الغرف دون إيحاء بالنقص | implemented | `saveAccessGrant` | gap until T-21 | الصياغة في `grantUserCopy` | «الرفقة حق، لا منّة» | 2026-09-15 |
| C-06 | إعلان داخل التطبيق قبل 1 نوفمبر | **gap** | — | — | بند أولوية بلا تنفيذ | — | 2026-09-15 |
| C-07 | تصدير بريد يدوي وقالب عربي | **partial** | `exportLaunchNoticeAudience` | no non-admin refusal test dedicated | لا مزوّد بريد | القالب في `CURRENT_USERS_NOTICE_EMAIL` بلا زر تنزيل | 2026-09-15 |
| C-08 | إحالة من رابط مشاركة إلى حساب جديد | **gap** | — | — | لا عمود `referredByShareToken` | — | 2026-09-15 |
| C-09 | عرض المشاركة لحظة فتح الإنجاز | **partial** | `Profile` `AchievementShare` | `server/social.features.test.ts` | المشاركة موجودة في الملف لا عند الاكتساب | شارة «البداية المباركة» | 2026-09-15 |
| C-10 | مقاييس مشغّل مقابل أهداف T-01 | **gap** | لوحة `/admin` تعرض عيّنات في التقارير | — | صفحة `/analytics` للطالب وليست للمشغّل | — | 2026-09-15 |
| C-11 | مقارنة سعر المقعد للمؤسسة | **partial** | نص ثابت في `Pricing.tsx` | — | يجب أن يُشتق من الباقات | «180 بدل 200» | 2026-09-15 |
| C-12 | عزل بيانات المستخدم | implemented | كل استعلامات المنتج تصفّي `userId` | `server/user-isolation.e2e.test.ts` | لا تُضعف | — | 2026-09-15 |
| C-13 | معرض المكوّنات غير جزء من المنتج | **orphan** | `ComponentShowcase.tsx` `AIChatBox.tsx` | غير مربوط | يُحذف ما لم يقرر المالك إبقاؤه | — | 2026-09-15 |

## كود بلا متطلب تجاري

- `client/src/pages/ComponentShowcase.tsx` — غير مستورد من أي مسار.
- `client/src/components/AIChatBox.tsx` — مستورد فقط من الملف أعلاه.
- `TRIAL_DURATION_DAYS` — تجربة زمنية خارج النطاق.
