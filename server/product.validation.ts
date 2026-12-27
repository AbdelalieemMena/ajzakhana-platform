import { z } from "zod";
import { ROOM_LABEL_MAX_COUNT, ROOM_LABEL_MAX_LENGTH } from "../shared/roomLabels.js";
import { CHALLENGE_STATUSES, CHALLENGE_TEXT_MAX_LENGTH, REFLECTION_MAX_LENGTH } from "../shared/roomCohort.js";
import { SUPPORT_BODY_MAX, SUPPORT_SUBJECT_MAX, SUPPORT_TICKET_STATUSES } from "./support.db.js";
import { SM2_MAX_QUALITY, SM2_MIN_QUALITY } from "../shared/sm2.js";
import { GRADE_ORDER } from "../shared/gpa.js";
import { isInvalidRange, SLOT_TYPES, TIME_PATTERN } from "../shared/schedule.js";
import { isSafeResourceUrl, RESOURCE_TYPES } from "../shared/resources.js";

export const dateKeyInput = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const weeklyProgressInput = z.object({
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const validCalendarYear = (value: Date) =>
  !Number.isNaN(value.getTime()) && value.getUTCFullYear() >= 2000 && value.getUTCFullYear() <= 2100;

export const academicTermInput = z.object({
  title: z.string().trim().min(2).max(120),
  startsAt: z.coerce.date().refine(validCalendarYear, "اختر تاريخ بداية صحيح"),
  endsAt: z.coerce.date().refine(validCalendarYear, "اختر تاريخ نهاية صحيح"),
  isCurrent: z.boolean().default(false),
}).superRefine((value, ctx) => {
  if (value.endsAt <= value.startsAt) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "نهاية الفصل يجب أن تكون بعد بدايته" });
});

export const subjectInput = z.object({
  termId: z.number().int().positive().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#8e607c"),
});

export const academicExamInput = z.object({
  subjectId: z.number().int().positive(),
  title: z.string().trim().min(2).max(180),
  scheduledFor: z.coerce.date().refine(validCalendarYear, "اختر موعد امتحان صحيح"),
  notes: z.string().trim().max(1200).nullable().optional(),
});

export const subjectItemInput = z.object({
  subjectId: z.number().int().positive(),
  title: z.string().trim().min(2).max(180),
  itemType: z.enum(["lecture", "exam"]),
  scheduledFor: z.date().nullable().optional(),
  targetMinutes: z.number().int().min(15).max(600).default(120),
});

export const subjectItemTargetInput = z.object({
  id: z.number().int().positive(),
  targetMinutes: z.number().int().min(15).max(600),
});

export const dailyTaskInput = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().trim().min(2).max(220),
  prayerAnchor: z.enum(["fajr", "dhuhr", "asr", "maghrib", "isha", "anytime"]),
});

export const taskIdInput = z.object({ id: z.number().int().positive() });

export const worshipInput = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  fajrDone: z.boolean(),
  dhuhrDone: z.boolean(),
  asrDone: z.boolean(),
  maghribDone: z.boolean(),
  ishaDone: z.boolean(),
  wirdPages: z.number().int().min(0).max(200),
});

export const focusSessionInput = z.object({
  subjectId: z.number().int().positive().nullable().optional(),
  subjectItemId: z.number().int().positive().nullable().optional(),
  activityType: z.enum(["study", "review", "problem_set", "project", "reading", "planning"]).default("study"),
  goal: z.string().trim().min(2).max(220),
  durationMinutes: z.number().int().min(5).max(180),
});

export const restChoiceInput = z.object({ activityKey: z.enum(["water", "stretch", "walk", "breathe", "dhikr"]) });

export const canvasCardInput = z.object({
  title: z.string().trim().min(1).max(160),
  content: z.string().trim().max(2000).nullable().optional(),
  cardType: z.enum(["note", "goal", "link"]),
  color: z.enum(["cream", "rose", "sage", "plum"]),
});

export const canvasCardIdInput = z.object({ id: z.number().int().positive() });

export const canvasCardReorderInput = z.object({
  id: z.number().int().positive(),
  direction: z.enum(["up", "down"]),
});

export const favoriteSourceInput = z.object({
  subjectId: z.number().int().positive().nullable().optional(),
  name: z.string().trim().min(2).max(160),
  sourceType: z.enum(["lecture", "reference", "channel", "podcast", "sheikh", "quran", "tool", "team", "other"]),
  url: z.string().trim().url().max(700),
});

export const favoriteSourceIdInput = z.object({ id: z.number().int().positive() });

// Labels are normalized rather than rejected: a trailing space or a repeat is
// a typo, not something to fail a room creation over. Only the count is hard.
const roomLabelsField = z.array(z.string().max(ROOM_LABEL_MAX_LENGTH * 2)).max(ROOM_LABEL_MAX_COUNT).optional();

export const studyRoomInput = z.object({
  subjectId: z.number().int().positive(),
  roomType: z.enum(["course", "capstone"]).default("course"),
  title: z.string().trim().min(2).max(160),
  goal: z.string().trim().min(2).max(220),
  labels: roomLabelsField,
});

export const studyRoomLabelsInput = z.object({
  roomId: z.number().int().positive(),
  labels: z.array(z.string().max(ROOM_LABEL_MAX_LENGTH * 2)).max(ROOM_LABEL_MAX_COUNT),
});

export const studyRoomDiscoverableInput = z.object({
  roomId: z.number().int().positive(),
  isDiscoverable: z.boolean(),
});

export const roomTelegramRequestDecisionInput = z.object({
  roomId: z.number().int().positive(),
  targetUserId: z.number().int().positive(),
  approve: z.boolean(),
});

export const studyRoomGoalInput = z.object({
  roomId: z.number().int().positive(),
  title: z.string().trim().min(2).max(220),
  dueAt: z.coerce.date().nullable().optional(),
});

export const studyRoomGoalToggleInput = z.object({
  roomId: z.number().int().positive(),
  goalId: z.number().int().positive(),
});

export const subjectDetailInput = z.object({ subjectId: z.number().int().positive() });

export const studyRoomLeaderInput = z.object({
  roomId: z.number().int().positive(),
  userId: z.number().int().positive(),
  makeLeader: z.boolean(),
});

export const studyRoomInviteInput = z.object({
  inviteCode: z.string().trim().regex(/^AJZ-[A-Z0-9]{7}$/),
});

export const studyRoomIdInput = z.object({
  roomId: z.number().int().positive(),
});

export const studyRoomSessionCreateInput = z.object({
  roomId: z.number().int().positive(),
  goal: z.string().trim().min(2).max(220),
  activityType: z.enum(["study", "review", "problem_set", "project", "reading", "planning"]).default("study"),
  meetingNotes: z.string().trim().max(2000).nullable().optional(),
  durationMinutes: z.number().int().min(5).max(180),
});

export const studyRoomSessionActionInput = z.object({
  roomId: z.number().int().positive(),
  sessionId: z.number().int().positive(),
});

export const studyRoomSessionNotesInput = z.object({
  roomId: z.number().int().positive(),
  sessionId: z.number().int().positive(),
  meetingNotes: z.string().trim().max(2000),
});

export const studyRoomBoardPageInput = z.object({
  roomId: z.number().int().positive(),
  title: z.string().trim().min(2).max(160).optional(),
  kind: z.enum(["lecture", "exam", "project"]).default("lecture"),
  template: z.enum(["first_lecture", "exam_week", "capstone"]).nullable().optional(),
}).superRefine((value, ctx) => {
  if (!value.template && !value.title) {
    ctx.addIssue({ code: "custom", path: ["title"], message: "أدخل عنوانًا أو اختر قالبًا" });
  }
});

export const studyRoomBoardPageIdInput = z.object({
  roomId: z.number().int().positive(),
  pageId: z.number().int().positive(),
});

export const studyRoomBoardRenameInput = z.object({
  roomId: z.number().int().positive(),
  pageId: z.number().int().positive(),
  title: z.string().trim().min(2).max(160),
  kind: z.enum(["lecture", "exam", "project"]),
});

export const studyRoomBoardSaveInput = z.object({
  roomId: z.number().int().positive(),
  pageId: z.number().int().positive(),
  blocks: z.array(z.unknown()).max(80),
});

export const studyRoomBoardAppendInput = z.object({
  roomId: z.number().int().positive(),
  pageId: z.number().int().positive(),
  sessionId: z.number().int().positive(),
});

export const studyRoomBoardPresenceInput = z.object({
  roomId: z.number().int().positive(),
  pageId: z.number().int().positive().nullable().optional(),
});


// FR-ROM-11..17 — the cohort layer. Inputs stay minimal on purpose: the day,
// the week and the room's membership all come from the server, so a client
// cannot record yesterday's status or another room's absence by asking.
export const roomSilentModeInput = z.object({
  roomId: z.number().int().positive(),
  sessionId: z.number().int().positive(),
});

export const roomReflectionInput = z.object({
  roomId: z.number().int().positive(),
  sessionId: z.number().int().positive(),
  reflectionText: z.string().trim().min(1).max(REFLECTION_MAX_LENGTH),
});

export const roomWeeklyChallengeInput = z.object({
  roomId: z.number().int().positive(),
  challengeText: z.string().trim().min(2).max(CHALLENGE_TEXT_MAX_LENGTH),
});

export const roomChallengeStatusInput = z.object({
  roomId: z.number().int().positive(),
  // FR-ROM-12: an icon, never free text. The date is today's in Cairo and is
  // not accepted from the client.
  status: z.enum(CHALLENGE_STATUSES),
});

export const roomScheduleInput = z.object({
  roomId: z.number().int().positive(),
  scheduledAt: z.coerce.date(),
});

// Operator panel reads. The window is bounded server-side too, so a crafted
// input cannot ask the panel to scan the whole table.
export const adminAnalyticsInput = z.object({
  days: z.number().int().min(1).max(90).default(30),
});

export const adminActivityLogInput = z.object({
  limit: z.number().int().min(1).max(200).default(100),
});

// FR-SUP: in-app tickets. No mail, no helpdesk service (NFR-CST-01).
export const supportTicketInput = z.object({
  subject: z.string().trim().min(3).max(SUPPORT_SUBJECT_MAX),
  body: z.string().trim().min(10).max(SUPPORT_BODY_MAX),
});

export const supportTicketListInput = z.object({
  status: z.enum(SUPPORT_TICKET_STATUSES).optional(),
});

export const supportTicketResolveInput = z.object({
  id: z.number().int().positive(),
  status: z.enum(SUPPORT_TICKET_STATUSES).default("resolved"),
  adminNote: z.string().trim().max(2000).nullable().optional(),
});

// Telegram linking. No input on purpose: the token is minted server-side from
// the session, never supplied by the caller.
export const telegramUnlinkInput = z.object({}).optional();

// Feature 1: flashcards.
export const flashcardDeckInput = z.object({
  title: z.string().trim().min(1).max(160),
  subject: z.string().trim().max(120).nullable().optional(),
});

export const flashcardDeckIdInput = z.object({
  deckId: z.number().int().positive(),
});

export const flashcardDeckShareInput = z.object({
  deckId: z.number().int().positive(),
  enabled: z.boolean(),
});

export const flashcardShareTokenInput = z.object({
  shareToken: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
});

export const flashcardCardInput = z.object({
  deckId: z.number().int().positive(),
  front: z.string().trim().min(1).max(2000),
  back: z.string().trim().min(1).max(2000),
});

export const flashcardReviewInput = z.object({
  cardId: z.number().int().positive(),
  // SM-2 grades a recall 0-5; anything outside that is not a rating.
  quality: z.number().int().min(SM2_MIN_QUALITY).max(SM2_MAX_QUALITY),
});

// Feature 2: exams.
export const examInput = z.object({
  subject: z.string().trim().min(1).max(160),
  // A plain YYYY-MM-DD: the exam is a calendar day, not an instant, so a
  // timestamp would drift across timezones for no benefit.
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hoursPerDay: z.number().min(0.25).max(16).default(2),
  totalHours: z.number().int().min(1).max(2000).nullable().optional(),
});

export const examIdInput = z.object({ examId: z.number().int().positive() });

export const planDayInput = z.object({
  planDayId: z.number().int().positive(),
  completed: z.boolean().default(true),
});

// Feature 4: GPA.
export const gpaSemesterInput = z.object({
  name: z.string().trim().min(1).max(120),
  year: z.number().int().min(1900).max(2200),
});

export const gpaSemesterIdInput = z.object({ semesterId: z.number().int().positive() });

export const gpaCourseInput = z.object({
  semesterId: z.number().int().positive(),
  name: z.string().trim().min(1).max(160),
  creditHours: z.number().int().min(1).max(12),
  grade: z.enum(GRADE_ORDER).nullable().optional(),
});

export const gpaCourseUpdateInput = z.object({
  courseId: z.number().int().positive(),
  grade: z.enum(GRADE_ORDER).nullable(),
});

export const gpaCourseIdInput = z.object({ courseId: z.number().int().positive() });

// Feature 5: weekly schedule. Times are validated as wall clock, and the range
// is checked here so an end before its start never reaches the database.
export const scheduleSlotInput = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(TIME_PATTERN),
  endTime: z.string().regex(TIME_PATTERN),
  subject: z.string().trim().min(1).max(160),
  location: z.string().trim().max(160).nullable().optional(),
  type: z.enum(SLOT_TYPES).default("lecture"),
}).refine((value) => !isInvalidRange(value.startTime, value.endTime), {
  path: ["endTime"],
  message: "وقت النهاية لازم يكون بعد وقت البداية",
});

export const scheduleSlotIdInput = z.object({ slotId: z.number().int().positive() });

// Feature 7: room resources. The URL check is duplicated from the client on
// purpose — a resource is a link other members click.
export const roomResourceInput = z.object({
  roomId: z.number().int().positive(),
  title: z.string().trim().min(1).max(160),
  url: z.string().trim().min(4).max(2000).refine(isSafeResourceUrl, {
    message: "الرابط لازم يبدأ بـ http أو https",
  }),
  type: z.enum(RESOURCE_TYPES).default("link"),
});

export const roomResourceIdInput = z.object({ resourceId: z.number().int().positive() });

// Feature 9: parent links.
export const parentTokenInput = z.object({
  label: z.string().trim().max(60).nullable().optional(),
});

export const parentTokenIdInput = z.object({ tokenId: z.number().int().positive() });

export const roomNotificationEventIdInput = z.object({
  id: z.number().int().positive(),
});

export const achievementShareInput = z.object({
  achievementId: z.string().trim().min(1).max(80),
  visibility: z.enum(["private", "link", "public"]),
});

export const achievementShareTokenInput = z.object({
  shareToken: z.string().regex(/^[a-f0-9]{64}$/),
});

export const hisnChapterInput = z.object({
  chapterId: z.number().int().min(1).max(30),
});

export const quranWirdInput = z.object({
  mode: z.enum(["surah", "juz", "hizb"]),
  targetNumber: z.number().int().positive(),
  reciter: z.enum(["minshawi", "husary", "banna"]),
  openMushaf: z.boolean(),
});


export const unifiedSettingsInput = z.object({
  theme: z.enum(["light", "dark"]),
  soundEnabled: z.boolean(),
  soundVolume: z.number().int().min(0).max(100),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "primaryColor must be a 6-digit HEX color"),
  timezone: z.string().trim().min(1).max(80),
  quran: quranWirdInput,
  favoriteSheikhName: z.string().trim().max(120).nullable().optional(),
  favoriteSheikhUrl: z.string().trim().url().max(500).nullable().optional(),
  favoritePodcastName: z.string().trim().max(120).nullable().optional(),
  favoritePodcastUrl: z.string().trim().url().max(500).nullable().optional(),
});

export const adminUserListInput = z.object({
  search: z.string().trim().max(120).optional(),
  limit: z.number().int().min(1).max(100).default(50),
});

export const businessPlanInput = z.object({
  id: z.number().int().positive().optional(),
  slug: z.string().trim().regex(/^[a-z0-9-]{2,80}$/),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(240).nullable().optional(),
  priceCents: z.number().int().min(0).max(10_000_000),
  durationDays: z.number().int().min(1).max(3650),
  isActive: z.boolean(),
});

// FR-SUB-04 / FR-ADM-05: payment identifiers are configured here, not in code.
export const businessPaymentMethodInput = z.object({
  provider: z.enum(["instapay", "vodafone_cash", "support_contact"]),
  displayName: z.string().trim().min(2).max(80),
  accountNumber: z.string().trim().regex(/^[0-9+]{6,32}$/).or(z.literal("")),
  isEnabled: z.boolean(),
  notes: z.string().trim().max(240).nullable().optional(),
}).superRefine((input, ctx) => {
  if (input.isEnabled && !input.accountNumber) {
    ctx.addIssue({ code: "custom", path: ["accountNumber"], message: "لا يمكن تفعيل وسيلة تحويل بلا رقم حساب" });
  }
});

export const accessGrantInput = z.object({
  userId: z.number().int().positive(),
  planId: z.number().int().positive().nullable().optional(),
  startsAt: z.coerce.date(),
  expiresAt: z.coerce.date(),
  note: z.string().trim().max(240).nullable().optional(),
  source: z.enum(["paid", "grant", "org"]).default("grant"),
}).superRefine((value, ctx) => {
  if (value.expiresAt <= value.startsAt) ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "انتهاء الوصول يجب أن يكون بعد بدايته" });
});

export const orgInviteInput = z.object({
  email: z.string().trim().email().max(320),
});

export const orgMemberInput = z.object({
  userId: z.number().int().positive(),
});

export const revokeAccessInput = z.object({ id: z.number().int().positive() });

export const adminRoleInput = z.object({
  userId: z.number().int().positive(),
  makeAdmin: z.boolean(),
});

export const checkoutInput = z.object({
  planId: z.number().int().positive(),
  provider: z.enum(["instapay", "vodafone_cash"]),
  transferReference: z.string().trim().min(4).max(80),
  discountCode: z.string().trim().regex(/^[A-Z0-9_-]{2,40}$/).optional(),
});

export const previewCheckoutInput = z.object({
  planId: z.number().int().positive(),
  discountCode: z.string().trim().regex(/^[A-Z0-9_-]{2,40}$/).optional(),
});

export const reviewOrderInput = z.object({
  id: z.number().int().positive(),
  decision: z.enum(["confirmed", "rejected"]),
  note: z.string().trim().max(240).nullable().optional(),
});

export const paymentMethodInput = z.object({
  provider: z.enum(["instapay", "vodafone_cash"]),
  isEnabled: z.boolean(),
  accountNumber: z.string().trim().min(8).max(32),
  notes: z.string().trim().max(240).nullable().optional(),
});

export const businessDiscountInput = z.object({
  id: z.number().int().positive().optional(),
  code: z.string().trim().regex(/^[A-Z0-9_-]{2,40}$/),
  name: z.string().trim().min(2).max(120),
  discountType: z.enum(["percent", "fixed"]),
  value: z.number().int().min(1).max(100_000_000),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  isActive: z.boolean(),
}).superRefine((input, ctx) => {
  if (input.endsAt <= input.startsAt) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "انتهاء العرض يجب أن يكون بعد بدايته" });
  if (input.discountType === "percent" && input.value > 100) ctx.addIssue({ code: "custom", path: ["value"], message: "الخصم النسبي لا يتجاوز 100%" });
});
