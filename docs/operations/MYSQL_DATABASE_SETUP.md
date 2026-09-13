# قاعدة MySQL لأجزخانة

المشروع Drizzle + MySQL. نيون Postgres ولن يشتغل على هذا الكود.

## 1) أنشئ قاعدة MySQL

أي خيار من هؤلاء يكفي:

- [Railway MySQL](https://railway.app/): New Project → Add MySQL → Variables → انسخ `MYSQL_URL` أو `DATABASE_URL`.
- [PlanetScale](https://app.planetscale.com/): New database → Connect → انسخ رابط `mysql://...` وأبقِ `ssl={"rejectUnauthorized":true}`.
- [TiDB Cloud Serverless](https://tidbcloud.com/): أقرب تجربة لنيون لكن ببروتوكول MySQL.

قاعدة التطوير الحالية: مشروع Railway (MySQL 9.4) على بيئة Trial، مع `MYSQL_PUBLIC_URL` للاتصال من الجهاز المحلي. لا ترفع `.env` إلى Git.

## 2) ضع الرابط محليًا

```text
copy .env.example .env
```

ثم الصق:

```text
DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/ajzakhana
```

## 3) طبّق الترحيلات

```text
pnpm db:migrate
pnpm db:ping
```

آخر ترحيل مطلوب لفيتشرز المحاضرات: `drizzle/0018_lecture_focus_target.sql` (`subject_items.targetMinutes`).
