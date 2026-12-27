// Telegram bot: message copy, link-token rules and streak arithmetic.
//
// Pure by design. The parts of a bot that break quietly are the parts nobody
// can see without a real chat — a malformed command, an expired token accepted
// anyway, a streak that disagrees with the number the app shows. All of that is
// decided here, where a test can reach it without a network or a database.

// Confirmed against getMe on 25 Sep 2026: the bot behind this token is
// @ajzakhana_bot. An earlier plan assumed @Ajzak7hana_bot; a deep link built
// from a wrong username does not fail loudly — it opens Telegram on a bot that
// is not ours, or on nothing, and the student simply cannot link.
//
// Overridable so a second bot (staging, a rename) needs no redeploy of this
// constant, and so the value can be corrected without another code change.
// Guarded: this module lives in shared/ and is client-aliased. No browser file
// imports it today, but a bare process.env at module scope would throw
// "process is not defined" the moment one did, taking the page with it.
export const TELEGRAM_BOT_USERNAME =
  (typeof process !== "undefined" ? process.env?.TELEGRAM_BOT_USERNAME?.trim() : "") || "ajzakhana_bot";
export const TELEGRAM_API_BASE = "https://api.telegram.org";

/** Webhook path. Also the value registered with setWebhook. */
export const TELEGRAM_WEBHOOK_PATH = "/api/telegram/webhook";
export const TELEGRAM_DAILY_PATH = "/api/scheduled/telegram/daily";
export const TELEGRAM_WEEKLY_PATH = "/api/scheduled/telegram/weekly";

/** Telegram sends the configured secret back in this header on every update. */
export const TELEGRAM_SECRET_HEADER = "x-telegram-bot-api-secret-token";

// ---------------------------------------------------------------------------
// Link tokens
// ---------------------------------------------------------------------------

/**
 * Single-use, short-lived, unguessable.
 *
 * The obvious shortcut — encoding the user id, base64 or otherwise — would make
 * every account linkable by anyone who can count: base64("5") is "NQ==". Whoever
 * guessed it would own that student's Telegram link and could read their streak
 * back through /me. A link token is a credential and has to behave like one.
 */
export const TELEGRAM_LINK_TOKEN_BYTES = 24;
export const TELEGRAM_LINK_TOKEN_TTL_MS = 15 * 60 * 1000;

// Telegram's deep-link payload allows A-Z a-z 0-9 _ - and at most 64 chars,
// so base64url without padding is the widest safe alphabet.
export const TELEGRAM_LINK_TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

export function isTelegramLinkToken(value: unknown): value is string {
  return typeof value === "string" && TELEGRAM_LINK_TOKEN_PATTERN.test(value);
}

export function telegramDeepLink(token: string, username = TELEGRAM_BOT_USERNAME): string {
  return `https://t.me/${username}?start=${token}`;
}

export function telegramGroupDeepLink(token: string, username = TELEGRAM_BOT_USERNAME): string {
  return `https://t.me/${username}?startgroup=${token}`;
}

export function isLinkTokenUsable(
  token: { expiresAt: Date; usedAt: Date | null },
  now: Date = new Date()
): boolean {
  if (token.usedAt) return false;
  return token.expiresAt.getTime() > now.getTime();
}

// ---------------------------------------------------------------------------
// Secrets
// ---------------------------------------------------------------------------

/**
 * Length-independent equality.
 *
 * A plain `===` on a secret leaks its length and, in principle, its prefix
 * through timing. This is not the strongest guard available, but it is the one
 * that does not need a dependency, and an empty configured secret always
 * refuses rather than matching an empty header.
 */
export function secretMatches(provided: unknown, expected: string): boolean {
  if (!expected) return false;
  if (typeof provided !== "string") return false;
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

export type ParsedCommand = { command: string; payload: string | null };

/**
 * Telegram delivers commands as plain text, and in a group they arrive
 * addressed: "/start@ajzakhana_bot payload". Splitting on whitespace alone
 * leaves the @mention glued to the verb and the command never matches.
 */
export function parseCommand(text: string | undefined | null): ParsedCommand | null {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!trimmed.startsWith("/")) return null;
  const [head, ...rest] = trimmed.split(/\s+/);
  const command = head.slice(1).split("@")[0].toLowerCase();
  if (!command) return null;
  const payload = rest.join(" ").trim();
  return { command, payload: payload.length ? payload : null };
}

// ---------------------------------------------------------------------------
// Streaks
// ---------------------------------------------------------------------------

/**
 * Consecutive active days ending today — or ending yesterday, if today has not
 * been recorded yet.
 *
 * That grace matters: the daily message goes out at 07:00 Cairo, before anyone
 * has done anything, and a streak that resets every morning and un-resets by
 * lunchtime is worse than no streak. The app's own weekly report counts a day
 * active when it holds a completed task, focus minutes or worship, so this uses
 * the same rule — a number in Telegram that disagreed with the number on /today
 * would be read as the app lying.
 */
export function streakFromActiveDays(
  activeDateKeys: Iterable<string>,
  todayKey: string
): number {
  const active = new Set(activeDateKeys);
  let cursor = active.has(todayKey) ? todayKey : previousDateKey(todayKey);
  let streak = 0;
  while (active.has(cursor)) {
    streak += 1;
    cursor = previousDateKey(cursor);
  }
  return streak;
}

export function previousDateKey(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Message copy
// ---------------------------------------------------------------------------

export const ARABIC_WEEKDAYS = [
  "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت",
] as const;

/** Weekday for a Cairo date key, read off the key rather than the server clock. */
export function arabicWeekday(dateKey: string): string {
  const day = new Date(`${dateKey}T12:00:00Z`).getUTCDay();
  return ARABIC_WEEKDAYS[day] ?? "";
}

/**
 * Telegram's legacy Markdown treats _ * ` [ as control characters, so a student
 * named "عمر_" or a room called "مراجعة *نهائي*" breaks the parse and the whole
 * message is rejected with a 400. Everything interpolated goes through here.
 */
export function escapeMarkdown(value: string): string {
  return value.replace(/([_*`\[])/g, "\\$1");
}

export type TelegramButton = { text: string; url: string };

export type TelegramMessage = {
  text: string;
  buttons: TelegramButton[][];
};

export function dailyMessage(input: {
  dateKey: string;
  appUrl: string;
  firstName?: string | null;
  streak?: number;
  dueFlashcards?: number;
  upcomingExams?: ReadonlyArray<{ subject: string; daysRemaining: number }>;
}): TelegramMessage {
  const safeName = input.firstName?.trim() ? ` يا ${escapeMarkdown(input.firstName.trim())}` : "";
  const streakLine =
    typeof input.streak === "number" && input.streak > 0
      ? `🔥 عندك سلسلة *${input.streak} يوم* — خطوة واحدة النهارده وتكمّلها!`
      : "افتح يومك وحط أهدافك دلوقتي. 💪";

  const lines = [
    `🌅 صباح الخير${safeName}!`,
    "",
    `النهارده *${arabicWeekday(input.dateKey)}* — يوم جديد وفرصة جديدة.`,
    streakLine,
  ];

  if (typeof input.dueFlashcards === "number" && input.dueFlashcards > 0) {
    lines.push(
      `🃏 عندك *${input.dueFlashcards} بطاقة* مستحقة للمراجعة قبل ما تنساها — ٥ دقايق الصبح بتثبّت المعلومة!`
    );
  }

  if (input.upcomingExams?.length) {
    for (const exam of input.upcomingExams.slice(0, 2)) {
      const safeSubject = escapeMarkdown(exam.subject);
      const when =
        exam.daysRemaining === 0
          ? "النهارده — بالتوفيق وتوكّل على الله!"
          : exam.daysRemaining === 1
            ? "بكرة — وقت المراجعة الهادية"
            : `بعد ${exam.daysRemaining} أيام`;
      lines.push(`⏰ امتحان *${safeSubject}* ${when}`);
    }
  }

  const buttons: TelegramButton[][] = [
    [
      { text: "📅 ابدأ يومك", url: `${input.appUrl}/today` },
      { text: "📚 غرف الإنجاز", url: `${input.appUrl}/rooms` },
    ],
  ];
  if (
    (typeof input.dueFlashcards === "number" && input.dueFlashcards > 0) ||
    Boolean(input.upcomingExams?.length)
  ) {
    const row: TelegramButton[] = [];
    if (typeof input.dueFlashcards === "number" && input.dueFlashcards > 0) {
      row.push({ text: "🃏 راجع بطاقاتك", url: `${input.appUrl}/flashcards` });
    }
    if (input.upcomingExams?.length) {
      row.push({ text: "🔥 خطة الامتحان", url: `${input.appUrl}/exams` });
    }
    buttons.push(row);
  }

  return { text: lines.join("\n"), buttons };
}

export const LEADERBOARD_MEDALS = ["🥇", "🥈", "🥉", "4️⃣", "5️⃣"] as const;

export type LeaderboardEntry = { name: string | null; streak: number };

/**
 * Only students who linked their own account appear, and the linking screen
 * says so before they link. That consent is the whole basis for naming anyone
 * here: FR-ROM-17 keeps individual scores hidden inside a room, so publishing
 * names to a group without an explicit opt-in would contradict a decision the
 * product already made.
 *
 * Returns null when nobody has a streak worth posting, so the cron sends
 * nothing rather than an empty podium.
 */
export function weeklyLeaderboardMessage(input: {
  entries: readonly LeaderboardEntry[];
  appUrl: string;
}): TelegramMessage | null {
  const ranked = input.entries.filter((entry) => entry.streak > 0).slice(0, 5);
  if (!ranked.length) return null;
  const lines = ranked.map((entry, index) =>
    `${LEADERBOARD_MEDALS[index]} ${escapeMarkdown(entry.name?.trim() || "طالب")} — 🔥 ${entry.streak} يوم`
  );
  return {
    text: [
      "🏆 *أبطال أجزخانة الأسبوع ده*",
      "",
      ...lines,
      "",
      "_كمّل يا بطل!_",
    ].join("\n"),
    buttons: [[{ text: "🚀 سجّل يومك دلوقتي", url: `${input.appUrl}/today` }]],
  };
}

export type WeeklyStats = {
  name: string | null;
  tasksCompleted: number;
  studyHours: number;
  streak: number;
  rhythmDays: number;
  topRoom: string | null;
  isGraduate?: boolean;
};

/**
 * The personal weekly report.
 *
 * Addressed to one student in their own chat, not posted to the group: this
 * replaces an email, and an email was personal. The group already gets the
 * leaderboard, and that one names only people who opted in.
 *
 * Returns null for a week with nothing in it. A report saying "0 tasks, 0
 * hours" to someone who had a hard week is worse than silence.
 */
export function weeklyReportMessage(input: { stats: WeeklyStats; appUrl: string }): TelegramMessage | null {
  const { stats } = input;
  const didSomething = stats.tasksCompleted > 0 || stats.studyHours > 0 || stats.rhythmDays > 0;
  if (!didSomething) return null;

  const name = escapeMarkdown(stats.name?.trim().split(/\s+/)[0] || "يا بطل");
  const hoursLabel = stats.isGraduate ? "ساعة تطوير" : "ساعة مذاكرة";
  const roomLabel = stats.isGraduate ? "أكتر غرفة إنجاز" : "أكتر غرفة";
  const lines = [
    `\u2728 *\u062a\u0642\u0631\u064a\u0631\u0643 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u064a* \u2014 ${name}`,
    "",
    `\u2705 ${stats.tasksCompleted} \u0645\u0647\u0645\u0629 \u062e\u0644\u0651\u0635\u062a\u0647\u0627`,
    `\u23f1 ${stats.studyHours} ${hoursLabel}`,
    `\ud83d\udd25 ${stats.streak} \u064a\u0648\u0645 \u0645\u062a\u0648\u0627\u0635\u0644`,
    `\ud83c\udf19 ${stats.rhythmDays} \u064a\u0648\u0645 \u0627\u0643\u062a\u0645\u0644 \u0625\u064a\u0642\u0627\u0639\u0647`,
  ];
  if (stats.topRoom) {
    lines.push(`\ud83d\udc65 ${roomLabel}: ${escapeMarkdown(stats.topRoom)}`);
  }
  lines.push("", "_\u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0627\u0644\u062c\u0627\u064a \u0635\u0641\u062d\u0629 \u0628\u064a\u0636\u0627. \u0627\u0628\u062f\u0623\u0647\u0627 \u0628\u062e\u0637\u0648\u0629 \u0648\u0627\u062d\u062f\u0629._");

  return {
    text: lines.join("\n"),
    buttons: [[{ text: "\ud83d\udcc5 \u0627\u0641\u062a\u062d \u0623\u062c\u0632\u062e\u0627\u0646\u0629", url: `${input.appUrl}/today` }]],
  };
}

export function linkPromptMessage(appUrl: string): TelegramMessage {
  return {
    text: [
      "أهلًا! 👋",
      "",
      "عشان تربط حسابك في أجزخانة:",
      "1. افتح أجزخانة",
      "2. روح الإعدادات",
      "3. اضغط «اربط على Telegram»",
      "",
      "الرابط ده صالح ١٥ دقيقة ومرة واحدة بس.",
    ].join("\n"),
    buttons: [[{ text: "🚀 افتح أجزخانة", url: appUrl }]],
  };
}

export function linkedMessage(firstName: string, appUrl: string): TelegramMessage {
  return {
    text: [
      `✅ تم الربط يا ${escapeMarkdown(firstName)}! نوّرت أجزخانة 🌟`,
      "",
      "🤲 *دعاء من القلب ليك:*",
      "«اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا»",
      "",
      "هتوصلك رسالة الصباح وتذكيراتك هنا في المحادثة الخاصة، مش في جروب الكميونتي. 🌅",
    ].join("\n"),
    buttons: [[{ text: "📅 افتح أجزخانة", url: appUrl }]],
  };
}

export function roomLinkedMessage(input: {
  roomTitle: string;
  roomId: number;
  appUrl: string;
}): TelegramMessage {
  return {
    text: [
      `✅ تم ربط جروب *${escapeMarkdown(input.roomTitle)}*!`,
      "أي ملخص جلسة أو تذكير يخص الغرفة هيوصل هنا بدل ما يزعج الكميونتي.",
    ].join("\n"),
    buttons: [[{ text: "📚 افتح الغرفة", url: `${input.appUrl}/rooms/${input.roomId}` }]],
  };
}

export function roomSessionCompletedMessage(input: {
  roomTitle: string;
  goal: string;
  durationMinutes: number;
  roomId: number;
  appUrl: string;
}): TelegramMessage {
  return {
    text: [
      `🏁 *انتهت جلسة في ${escapeMarkdown(input.roomTitle)}*`,
      "",
      `🎯 ${escapeMarkdown(input.goal)}`,
      `⏱ ${input.durationMinutes} دقيقة تركيز`,
      "",
      "_اكتبوا ملخص الجلسة داخل الغرفة عشان الكل يستفيد._",
    ].join("\n"),
    buttons: [[{ text: "📚 افتح الغرفة", url: `${input.appUrl}/rooms/${input.roomId}` }]],
  };
}

export function roomSessionScheduledMessage(input: {
  roomTitle: string;
  scheduledAt: Date;
  roomId: number;
  appUrl: string;
}): TelegramMessage {
  const formatted = new Intl.DateTimeFormat("ar-EG", {
    timeZone: "Africa/Cairo",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(input.scheduledAt);
  return {
    text: [
      `📅 *موعد جلسة جديدة في ${escapeMarkdown(input.roomTitle)}*`,
      "",
      `⏰ ${escapeMarkdown(formatted)} (بتوقيت القاهرة)`,
      "",
      "_جهّز هدفك واستعد نبدأ سوا!_",
    ].join("\n"),
    buttons: [[{ text: "📚 افتح الغرفة", url: `${input.appUrl}/rooms/${input.roomId}` }]],
  };
}

export function roomSessionCancelledMessage(input: {
  roomTitle: string;
  roomId: number;
  appUrl: string;
}): TelegramMessage {
  return {
    text: [
      `ℹ️ *تم إلغاء الجلسة القادمة في ${escapeMarkdown(input.roomTitle)}*`,
      "هيتحدد موعد جديد قريب داخل الغرفة.",
    ].join("\n"),
    buttons: [[{ text: "📚 افتح الغرفة", url: `${input.appUrl}/rooms/${input.roomId}` }]],
  };
}

export function meMessage(input: { name: string | null; streak: number; appUrl: string }): TelegramMessage {
  return {
    text: [
      `👤 ${escapeMarkdown(input.name?.trim() || "طالب أجزخانة")}`,
      `🔥 ${input.streak} يوم متواصل`,
    ].join("\n"),
    buttons: [[{ text: "📅 يومي", url: `${input.appUrl}/today` }]],
  };
}

export function passwordResetMessage(input: { resetUrl: string }): TelegramMessage {
  return {
    text: [
      "🔐 *طلب إعادة تعيين كلمة المرور*",
      "",
      "اضغط الزر بالأسفل لتعيين كلمة مرور جديدة لحسابك في أجزخانة.",
      "الرابط صالح *١٥ دقيقة* ولمرة واحدة فقط.",
      "",
      "_لو لم تطلب هذا الرابط، تجاهل الرسالة وحسابك بأمان._",
    ].join("\n"),
    buttons: [[{ text: "🔑 تعيين كلمة مرور جديدة", url: input.resetUrl }]],
  };
}

export const TELEGRAM_REPLIES = {
  badToken: "❌ الرابط مش صحيح أو انتهت صلاحيته. اطلب رابط جديد من الإعدادات.",
  badRoomToken: "❌ رابط ربط الغرفة مش صحيح أو انتهت صلاحيته. اطلب رابط جديد من صفحة الغرفة.",
  alreadyLinkedElsewhere: "⚠️ حساب Telegram ده مربوط بحساب أجزخانة تاني.",
  roomTokenInPrivate: "الأمر ده لربط جروب الغرفة. ضيف البوت للجروب وابعت /linkroom <الرابط> هناك.",
  personalTokenInGroup: "ابعتلي /start في محادثة خاصة عشان نربط حسابك الشخصي. لربط جروب غرفة استخدم زر «اربط جروب الغرفة» من داخل الغرفة.",
  roomNotLinked: "الجروب ده مش مربوط بأي غرفة في أجزخانة.",
  roomUnlinked: "✅ اتفك ربط الجروب بالغرفة. مش هتوصله تنبيهات الغرفة تاني.",
  roomUnlinkForbidden: "⚠️ فقط صاحب الغرفة أو قائدها يقدر يفك ربط الجروب.",
  notLinked: "مش مربوط بعد. افتح الإعدادات في أجزخانة واطلب رابط الربط.",
  unknownCommand: "الأوامر المتاحة: /start للربط الشخصي، /today ملخص يومك، /next المحاضرة والامتحان الجاي، /me لإحصائياتك، /linkroom لربط جروب غرفة، /unlinkroom لفك ربط الجروب.",
} as const;

/** The commands registered with BotFather. */
export const TELEGRAM_BOT_COMMANDS = [
  { command: "start", description: "ربط حسابك بأجزخانة" },
  { command: "today", description: "ملخص مهامك وبطاقاتك اليوم" },
  { command: "next", description: "أقرب حصة أو امتحان قادم" },
  { command: "me", description: "اعرف streak وإحصائياتك" },
  { command: "linkroom", description: "ربط جروب الغرفة بأجزخانة" },
  { command: "unlinkroom", description: "فك ربط جروب الغرفة" },
] as const;

export function todaySummaryMessage(input: {
  name: string | null;
  pendingTasks: readonly string[];
  dueFlashcards: number;
  streak: number;
  appUrl: string;
}): TelegramMessage {
  const first = escapeMarkdown(input.name?.trim().split(/\s+/)[0] || "بطل أجزخانة");
  const lines = [`📅 *ملخص يومك يا ${first}*`, ""];
  if (input.pendingTasks.length) {
    lines.push(`📝 *مهام متبقية (${input.pendingTasks.length}):*`);
    for (const task of input.pendingTasks.slice(0, 5)) {
      lines.push(`• ${escapeMarkdown(task)}`);
    }
  } else {
    lines.push("✅ مفيش مهام متبقية النهارده — أحسنت!");
  }
  if (input.dueFlashcards > 0) {
    lines.push("", `🃏 *${input.dueFlashcards} بطاقة* مستحقة للمراجعة دلوقتي.`);
  }
  if (input.streak > 0) {
    lines.push("", `🔥 سلسلتك الحالية: *${input.streak} يوم*`);
  }
  return {
    text: lines.join("\n"),
    buttons: [[
      { text: "📅 افتح لوحة اليوم", url: `${input.appUrl}/today` },
      { text: "🃏 البطاقات", url: `${input.appUrl}/flashcards` },
    ]],
  };
}

export function nextUpMessage(input: {
  classesToday: ReadonlyArray<{ subject: string; startTime: string }>;
  nextExam: { subject: string; daysRemaining: number } | null;
  appUrl: string;
}): TelegramMessage {
  const lines = ["⏰ *إيه اللي جاي عليك؟*", ""];
  if (input.classesToday.length) {
    lines.push("📚 *جدولك النهارده:*");
    for (const slot of input.classesToday.slice(0, 4)) {
      lines.push(`• ${escapeMarkdown(slot.subject)} (${escapeMarkdown(slot.startTime)})`);
    }
  } else {
    lines.push("📚 مفيش محاضرات أو حصص مسجلة النهارده.");
  }
  if (input.nextExam) {
    const when =
      input.nextExam.daysRemaining === 0
        ? "النهارده!"
        : input.nextExam.daysRemaining === 1
          ? "بكرة"
          : `بعد ${input.nextExam.daysRemaining} أيام`;
    lines.push("", `🎯 *أقرب امتحان:* ${escapeMarkdown(input.nextExam.subject)} — ${when}`);
  } else {
    lines.push("", "🎯 مفيش امتحانات قريبة مسجلة.");
  }
  return {
    text: lines.join("\n"),
    buttons: [[
      { text: "🗓 الجدول", url: `${input.appUrl}/schedule` },
      { text: "🔥 الامتحانات", url: `${input.appUrl}/exams` },
    ]],
  };
}

// ---------------------------------------------------------------------------
// Per-user delivery mode switcher (in_app / bot / room)
// ---------------------------------------------------------------------------

export type TelegramDeliveryMode = "in_app" | "bot" | "room";
export type TelegramRoomApproval = "none" | "pending" | "approved" | "rejected";

/**
 * Decides where a user's Telegram notifications are actually delivered.
 *
 * - `in_app`: never sends over Telegram (stays inside Ajzakhana's bell).
 * - `bot`: sends privately to the user's linked Telegram DM.
 * - `room`: sends to the selected room's linked Telegram group ONLY once the
 *   room owner/leader has approved the request; while pending/rejected or if
 *   the room has no linked group, nothing leaks out.
 */
export function resolveTelegramTarget(input: {
  mode: TelegramDeliveryMode;
  personalChatId: string | null;
  roomApproval: TelegramRoomApproval;
  roomChatId: string | null;
}): { channel: "in_app" | "bot" | "room"; chatId: string | null } {
  if (input.mode === "in_app") return { channel: "in_app", chatId: null };
  if (input.mode === "room") {
    if (input.roomApproval === "approved" && input.roomChatId) {
      return { channel: "room", chatId: input.roomChatId };
    }
    return { channel: "in_app", chatId: null };
  }
  if (input.personalChatId) return { channel: "bot", chatId: input.personalChatId };
  return { channel: "in_app", chatId: null };
}
