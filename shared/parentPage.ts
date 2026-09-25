// Feature 9: the parent page's HTML.
//
// Pure, so the escaping can be tested — this is the one page in the app that
// interpolates a user-supplied name into raw HTML rather than going through
// React, so getting the escaping wrong here is an injection, not a typo.

import type { ParentSnapshot } from "../server/parentView.db.js";

/**
 * Escapes the five characters that matter in HTML text and attributes.
 *
 * A student's own name is the only value interpolated, so this is not
 * defending against a stranger — it is defending against a student who set
 * their display name to a script tag and sent the link to a parent.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function describeLastActive(dateKey: string | null): string {
  if (!dateKey) return "لسه ما بدأش";
  try {
    return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long" }).format(
      new Date(`${dateKey}T12:00:00Z`)
    );
  } catch {
    return dateKey;
  }
}

export type ParentPageState = "ok" | "missing" | "unavailable";

const MESSAGES: Record<Exclude<ParentPageState, "ok">, { title: string; body: string }> = {
  missing: {
    title: "الرابط ده مش شغّال",
    body: "يمكن الطالب ألغاه، أو الرابط مش مكتوب صح. اطلب رابطًا جديدًا منه.",
  },
  unavailable: {
    title: "تعذّر تحميل الصفحة",
    body: "العطل مؤقت عندنا. جرّب تاني بعد شوية.",
  },
};

function stat(value: string, label: string): string {
  return `<div class="stat"><div class="num">${escapeHtml(value)}</div><div class="lbl">${escapeHtml(label)}</div></div>`;
}

/**
 * The whole page, inline.
 *
 * No stylesheet link and no script: this is handed to a parent who may open it
 * on a slow connection once and never again, so one request that renders is
 * worth more than a shared bundle that caches.
 */
export function renderParentPage(snapshot: ParentSnapshot | null, state: ParentPageState): string {
  const head = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>متابعة الطالب — أجزخانة</title>
<style>
  :root { color-scheme: light dark; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center;
    background: #371931; color: #fff3e5; padding: 24px;
    font-family: "The Year of The Camel", "Segoe UI", system-ui, sans-serif;
  }
  .card {
    width: 100%; max-width: 30rem; background: #2a1525; border: 1px solid #5b334f;
    border-radius: 1.5rem; padding: 28px; text-align: center;
  }
  h1 { margin: 0 0 4px; font-size: 1.75rem; }
  .sub { margin: 0 0 22px; color: #ead9dd; font-size: .9rem; line-height: 1.8; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .stat { background: rgba(255,255,255,.06); border-radius: 1rem; padding: 14px 10px; }
  .num { font-size: 1.9rem; font-weight: 700; color: #4a9d91; line-height: 1.2; }
  .lbl { margin-top: 4px; font-size: .75rem; color: #ead9dd; }
  .foot { margin-top: 20px; font-size: .7rem; color: #b79aad; line-height: 1.9; }
  a { color: #7fc4b8; }
</style>
</head>
<body>`;

  if (state !== "ok" || !snapshot) {
    const message = MESSAGES[state === "ok" ? "missing" : state];
    return `${head}
  <main class="card">
    <h1>${escapeHtml(message.title)}</h1>
    <p class="sub">${escapeHtml(message.body)}</p>
  </main>
</body></html>`;
  }

  return `${head}
  <main class="card">
    <h1>${escapeHtml(snapshot.firstName)}</h1>
    <p class="sub">ملخّص أسبوع الطالب في أجزخانة</p>
    <div class="grid">
      ${stat(String(snapshot.streak), "يوم متواصل")}
      ${stat(String(snapshot.tasksThisWeek), "مهمة خلّصها")}
      ${stat(String(snapshot.studyHoursThisWeek), "ساعة مذاكرة")}
      ${stat(String(snapshot.roomCount), "غرفة مذاكرة")}
    </div>
    <p class="foot">
      آخر نشاط: ${escapeHtml(describeLastActive(snapshot.lastActiveDate))}
      <br>
      صفحة للقراءة فقط. مفيش تفاصيل مهام ولا عبادة ولا بيانات تواصل،
      والطالب يقدر يلغي الرابط في أي وقت.
    </p>
  </main>
</body></html>`;
}
