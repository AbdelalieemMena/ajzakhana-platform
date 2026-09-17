# سجل قرارات المالك

العمود «اعتمد» يبقى فارغًا حتى يكتب المالك اسمه. التوصية ليست موافقة إلا إذا امتلأ عمود الاعتماد.

| ID | القرار | التوصية | السبب | التاريخ | اعتمد |
|---|---|---|---|---|---|
| D-01 | هل مالك المؤسسة يحتسب من المقاعد الخمسة؟ | نعم، المالك مقعد | الكود اليوم يعدّ `organization_members` بما فيه المالك؛ تغيير العدّ يكسّر سقف 180 ج.م | 2026-09-15 | |
| D-02 | هل تبقى غرف ما قبل 1 نوفمبر قابلة للقراءة بعد القفل؟ | القراءة والكتابة للغرف تتطلب استحقاقًا بعد القفل | `canUseStudyRooms` لا يفرّق غرفة قديمة عن جديدة؛ الاستثناء يحتاج عمودًا وتكلفة دعم | 2026-09-15 | |
| D-03 | تثبيت معرّفات التحصيل | طريقة التحصيل مؤكدة وجاهزة | Verified and set up ahead of R1 beta launch | 2026-09-17 | Abdel Alim (founder) |
| D-04 | هل التحصيل من حساب منفصل عن الاستخدام الشخصي؟ | حساب/محفظة شخصية — بلا حساب تحصيل منفصل | اختيار تشغيلي لمرحلة المالك المنفرد؛ يُراجع إن زاد الحجم | 2026-09-17 | Abdel Alim (founder) |
| D-05 | مصير معرض المكوّنات | حذف `ComponentShowcase` و`AIChatBox` | 1400 سطر غير مربوطة؛ ليست سطح طالب | 2026-09-15 | |
| D-06 | موقف الاسترجاع بعد تأكيد التحويل | لا استرداد بعد تأكيد المشرف للطلب | يبسّط التحصيل اليدوي لمشغّل واحد؛ لا بوابة دفع لمعالجة عكس العملية | 2026-09-17 | Abdel Alim (founder) |
| D-07 | تجربة زمنية 14 يومًا | **مسحوب** — حذف `TRIAL_DURATION_DAYS` | خارج النطاق التجاري المعلن | 2026-09-15 | |
| D-08 | مدة الاحتفاظ بالبيانات ومسار الحذف | مفتوح — لا يُوعد في بيان الخصوصية | غير منفَّذ في الكود | 2026-09-15 | |
| D-09 | تاريخ فتح نافذة قياس T-01 | مفتوح | التجميد يحتاج تاريخًا من المالك | 2026-09-15 | |

## تأكيدات المالك

### D-03 — Final confirmation of the collection identifiers
Decision: Payment collection method confirmed and ready.
Date: 2026-09-17
Reason: Verified and set up ahead of R1 beta launch.
Approver: Abdel Alim (founder)

### D-04 — Dedicated collection account
Decision: Will use personal account/wallet — no separate dedicated account.
Date: 2026-09-17
Reason: Founder's operational choice for the solo-owner stage; can be revisited if volume grows.
Approver: Abdel Alim (founder)

### D-06 — Refund position for a confirmed payment
Decision: No refunds after administrator confirmation.
Date: 2026-09-17
Reason: Simplifies the manual, single-operator collection process; avoids reversal handling with no payment gateway in place.
Approver: Abdel Alim (founder)
