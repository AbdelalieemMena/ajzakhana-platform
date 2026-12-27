import { randomBytes } from "node:crypto";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc.js";
import {
  createRoomLinkToken,
  decideRoomTelegramRequest,
  getRoomTelegramStatus,
  listRoomTelegramRequests,
  notifyRoomTelegram,
  unlinkRoomTelegram,
} from "./telegram/bot.js";
import {
  roomSessionCancelledMessage,
  roomSessionCompletedMessage,
  roomSessionScheduledMessage,
  TELEGRAM_LINK_TOKEN_BYTES,
  telegramGroupDeepLink,
} from "../shared/telegram.js";
import { appUrl } from "./telegram/api.js";
import { TRPCError } from "@trpc/server";
import { getRoomAccessSnapshot } from "./business.db.js";
import { ROOM_PAYWALL_MESSAGE } from "./saas.js";
import { getQuranWird } from "./quran.js";
import { getHisnChapter, listHisnChapters } from "./hisnAlMuslim.js";
import {
  addDailyTask,
  chooseRestActivity,
  createCanvasCard,
  createSubject,
  createSubjectItem,
  updateSubjectItemTarget,
  deleteCanvasCard,
  getRecentRestActivities,
  getTodayData,
  getWeeklyProgress,
  getActiveRoomSession,
  listCompletedRoomSessions,
  createRoomSession,
  startRoomSession,
  resumeRoomSession,
  pauseRoomSession,
  completeRoomSession,
  getProfileSummary,
  listCanvasCards,
  listSubjects,
  getSubjectDetail,
  listStudyRooms,
  listSuggestedStudyRooms,
  createStudyRoom,
  joinStudyRoom,
  leaveStudyRoom,
  moveCanvasCard,
  recordFocusSession,
  saveWorship,
  toggleDailyTask,
  toggleSubjectItem,
  getQuranWirdPreference,
  saveQuranWirdPreference,
  getUnifiedSettings,
  saveUnifiedSettings,
  getWeeklyAnalytics,
  listAcademicTerms,
  createAcademicTerm,
  listAcademicExams,
  createAcademicExam,
  toggleAcademicExam,
  listFavoriteSources,
  createFavoriteSource,
  deleteFavoriteSource,
  openFavoriteSource,
  createStudyRoomGoal,
  toggleStudyRoomGoal,
  setStudyRoomLabels,
  setStudyRoomDiscoverable,
  setStudyRoomLeader,
  updateCompletedRoomSessionNotes,
  getStudyRoom,
  listRoomBoardPages,
  createRoomBoardPage,
  renameRoomBoardPage,
  deleteRoomBoardPage,
  saveRoomBoardPage,
  appendRoomSessionToBoard,
  listRoomSubjectPins,
  touchRoomBoardPresence,
  listRoomBoardPresence,
  listRoomRoster,
} from "./product.db.js";
import {
  getUnreadRoomNotificationEvents,
  markRoomNotificationEventSeen,
  listAchievementShares,
  upsertAchievementShare,
  getPublicAchievementShare,
  isAchievementUnlocked,
} from "./db.js";
import {
  canvasCardIdInput,
  canvasCardInput,
  canvasCardReorderInput,
  dailyTaskInput,
  dateKeyInput,
  focusSessionInput,
  weeklyProgressInput,
  academicTermInput,
  academicExamInput,
  favoriteSourceInput,
  favoriteSourceIdInput,
  restChoiceInput,
  studyRoomIdInput,
  studyRoomInput,
  studyRoomSessionActionInput,
  studyRoomSessionCreateInput,
  studyRoomInviteInput,
  studyRoomGoalInput,
  studyRoomGoalToggleInput,
  roomNotificationEventIdInput,
  achievementShareInput,
  achievementShareTokenInput,
  hisnChapterInput,
  quranWirdInput,
  unifiedSettingsInput,
  subjectInput,
  subjectItemInput,
  subjectItemTargetInput,
  subjectDetailInput,
  studyRoomLabelsInput,
  studyRoomDiscoverableInput,
  roomTelegramRequestDecisionInput,
  studyRoomLeaderInput,
  studyRoomSessionNotesInput,
  studyRoomBoardPageInput,
  studyRoomBoardPageIdInput,
  studyRoomBoardRenameInput,
  studyRoomBoardSaveInput,
  studyRoomBoardAppendInput,
  studyRoomBoardPresenceInput,
  roomSilentModeInput,
  roomReflectionInput,
  roomWeeklyChallengeInput,
  roomChallengeStatusInput,
  roomScheduleInput,
  taskIdInput,
  worshipInput,
} from "./product.validation.js";

import {
  assertBoardEditable,
  cancelAbsence,
  cancelScheduledSession,
  endSilentMode,
  ensureSessionSummary,
  getCohortRhythmScore,
  getMemberStatuses,
  getScheduledSession,
  getSilentModeState,
  getWeeklyChallenge,
  listCohortRhythmScores,
  listSessionReflections,
  listUpcomingRoomSessions,
  markAbsent,
  recordChallengeStatus,
  scheduleSession,
  setWeeklyChallenge,
  startSilentMode,
  submitReflection,
} from "./rooms.cohort.db.js";

import {
  createCard,
  createDeck,
  deleteDeck,
  getDueCards,
  getSharedDeck,
  importSharedDeck,
  listDecks,
  listDeckCards,
  reviewFlashcard,
  setDeckSharing,
} from "./flashcards.db.js";
import {
  addExam,
  deleteExam,
  getPlan,
  getTodayPlan,
  listExams,
  markDayDone,
} from "./exams.db.js";
import {
  addCourse,
  addSemester,
  addSlot,
  deleteCourse,
  deleteSemester,
  deleteSlot,
  getSemesters,
  getTodayClasses,
  getWeek,
  updateCourse,
} from "./academics.db.js";
import {
  addResource,
  createParentToken,
  deleteResource,
  listParentTokens,
  listResources,
  revokeParentToken,
} from "./parentView.db.js";
import {
  flashcardCardInput,
  flashcardDeckIdInput,
  flashcardDeckInput,
  flashcardDeckShareInput,
  flashcardReviewInput,
  flashcardShareTokenInput,
  examInput,
  examIdInput,
  planDayInput,
  gpaSemesterInput,
  gpaSemesterIdInput,
  gpaCourseInput,
  gpaCourseUpdateInput,
  gpaCourseIdInput,
  scheduleSlotInput,
  scheduleSlotIdInput,
  roomResourceInput,
  roomResourceIdInput,
  parentTokenInput,
  parentTokenIdInput,
} from "./product.validation.js";

const requireRoomAccess = protectedProcedure.use(async ({ ctx, next }) => {
  // FR-ROM-07: the list stays open to everyone; only entry is gated, and the
  // refusal carries its own destination — the plans page, or a contact route
  // when the plans page has nothing to serve.
  const snapshot = await getRoomAccessSnapshot(ctx.user.id, ctx.user.role);
  if (!snapshot.allowed) {
    throw new TRPCError({ code: "FORBIDDEN", message: snapshot.message ?? ROOM_PAYWALL_MESSAGE });
  }
  return next({ ctx });
});

export const productRouter = router({
  settings: router({
    get: protectedProcedure.query(({ ctx }) => getUnifiedSettings(ctx.user.id)),
    save: protectedProcedure
      .input(unifiedSettingsInput)
      .mutation(({ ctx, input }) =>
        saveUnifiedSettings({ userId: ctx.user.id, ...input })
      ),
  }),
  analytics: router({
    weekly: protectedProcedure
      .input(weeklyProgressInput)
      .query(({ ctx, input }) =>
        getWeeklyAnalytics(ctx.user.id, input.weekStartDate)
      ),
  }),
  academic: router({
    terms: protectedProcedure.query(({ ctx }) =>
      listAcademicTerms(ctx.user.id)
    ),
    addTerm: protectedProcedure
      .input(academicTermInput)
      .mutation(({ ctx, input }) =>
        createAcademicTerm({ userId: ctx.user.id, ...input })
      ),
    exams: protectedProcedure.query(({ ctx }) =>
      listAcademicExams(ctx.user.id)
    ),
    addExam: protectedProcedure
      .input(academicExamInput)
      .mutation(({ ctx, input }) =>
        createAcademicExam({ userId: ctx.user.id, ...input })
      ),
    toggleExam: protectedProcedure
      .input(taskIdInput)
      .mutation(async ({ ctx, input }) => {
        await toggleAcademicExam(ctx.user.id, input.id);
        return { success: true };
      }),
  }),
  sources: router({
    list: protectedProcedure.query(({ ctx }) =>
      listFavoriteSources(ctx.user.id)
    ),
    add: protectedProcedure
      .input(favoriteSourceInput)
      .mutation(({ ctx, input }) =>
        createFavoriteSource({ userId: ctx.user.id, ...input })
      ),
    remove: protectedProcedure
      .input(favoriteSourceIdInput)
      .mutation(async ({ ctx, input }) => {
        await deleteFavoriteSource(ctx.user.id, input.id);
        return { success: true };
      }),
    open: protectedProcedure
      .input(favoriteSourceIdInput)
      .mutation(({ ctx, input }) => openFavoriteSource(ctx.user.id, input.id)),
  }),
  today: router({
    get: protectedProcedure
      .input(dateKeyInput)
      .query(({ ctx, input }) => getTodayData(ctx.user.id, input.dateKey)),
    weeklyProgress: protectedProcedure
      .input(weeklyProgressInput)
      .query(({ ctx, input }) =>
        getWeeklyProgress(ctx.user.id, input.weekStartDate)
      ),
    addTask: protectedProcedure
      .input(dailyTaskInput)
      .mutation(async ({ ctx, input }) => {
        const task = await addDailyTask({ userId: ctx.user.id, ...input });
        return { success: true, taskId: task?.id ?? null };
      }),
    toggleTask: protectedProcedure
      .input(taskIdInput)
      .mutation(async ({ ctx, input }) => {
        await toggleDailyTask(ctx.user.id, input.id);
        return { success: true };
      }),
    saveWorship: protectedProcedure
      .input(worshipInput)
      .mutation(async ({ ctx, input }) => {
        await saveWorship({ userId: ctx.user.id, ...input });
        return { success: true };
      }),
    addFocus: protectedProcedure
      .input(focusSessionInput)
      .mutation(async ({ ctx, input }) => {
        await recordFocusSession({ userId: ctx.user.id, ...input });
        return { success: true };
      }),
  }),
  study: router({
    list: protectedProcedure.query(({ ctx }) => listSubjects(ctx.user.id)),
    detail: protectedProcedure
      .input(subjectDetailInput)
      .query(({ ctx, input }) =>
        getSubjectDetail(ctx.user.id, input.subjectId)
      ),
    addSubject: protectedProcedure
      .input(subjectInput)
      .mutation(async ({ ctx, input }) => {
        const created = await createSubject({ userId: ctx.user.id, ...input });
        return { success: true, id: created?.id ?? null };
      }),
    addItem: protectedProcedure
      .input(subjectItemInput)
      .mutation(async ({ ctx, input }) => {
        const created = await createSubjectItem({ userId: ctx.user.id, ...input });
        return { success: true, id: created?.id ?? null };
      }),
    updateItemTarget: protectedProcedure
      .input(subjectItemTargetInput)
      .mutation(async ({ ctx, input }) => {
        await updateSubjectItemTarget(ctx.user.id, input.id, input.targetMinutes);
        return { success: true };
      }),
    toggleItem: protectedProcedure
      .input(taskIdInput)
      .mutation(async ({ ctx, input }) => {
        await toggleSubjectItem(ctx.user.id, input.id);
        return { success: true };
      }),
  }),
  rooms: router({
    list: protectedProcedure.query(({ ctx }) => listStudyRooms(ctx.user.id)),
    // Visibility only: same-college rooms a student can see exist. Carries no
    // invite code, so it cannot become a way in. Open to everyone the room
    // list is open to, since FR-ROM-07 gates entry, not looking.
    suggested: protectedProcedure.query(({ ctx }) => listSuggestedStudyRooms(ctx.user.id)),
    create: requireRoomAccess
      .input(studyRoomInput)
      .mutation(async ({ ctx, input }) =>
        createStudyRoom({ userId: ctx.user.id, ...input })
      ),
    addGoal: requireRoomAccess
      .input(studyRoomGoalInput)
      .mutation(async ({ ctx, input }) =>
        createStudyRoomGoal({ userId: ctx.user.id, ...input })
      ),
    toggleGoal: requireRoomAccess
      .input(studyRoomGoalToggleInput)
      .mutation(async ({ ctx, input }) => {
        await toggleStudyRoomGoal(ctx.user.id, input.roomId, input.goalId);
        return { success: true };
      }),
    setLabels: requireRoomAccess
      .input(studyRoomLabelsInput)
      .mutation(({ ctx, input }) =>
        setStudyRoomLabels({ userId: ctx.user.id, ...input })
      ),
    setDiscoverable: requireRoomAccess
      .input(studyRoomDiscoverableInput)
      .mutation(({ ctx, input }) =>
        setStudyRoomDiscoverable({ userId: ctx.user.id, ...input })
      ),
    telegramStatus: requireRoomAccess
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => getRoomTelegramStatus(ctx.user.id, input.roomId)),
    createTelegramLink: requireRoomAccess
      .input(studyRoomIdInput)
      .mutation(async ({ ctx, input }) => {
        const token = randomBytes(TELEGRAM_LINK_TOKEN_BYTES).toString("base64url");
        const created = await createRoomLinkToken(ctx.user.id, input.roomId, token);
        return {
          token,
          url: telegramGroupDeepLink(token),
          command: `/linkroom ${token}`,
          expiresAt: created.expiresAt,
        };
      }),
    unlinkTelegram: requireRoomAccess
      .input(studyRoomIdInput)
      .mutation(({ ctx, input }) => unlinkRoomTelegram(ctx.user.id, input.roomId)),
    telegramRequests: requireRoomAccess
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => listRoomTelegramRequests(ctx.user.id, input.roomId)),
    decideTelegramRequest: requireRoomAccess
      .input(roomTelegramRequestDecisionInput)
      .mutation(({ ctx, input }) =>
        decideRoomTelegramRequest({
          actorUserId: ctx.user.id,
          roomId: input.roomId,
          targetUserId: input.targetUserId,
          approve: input.approve,
        })
      ),
    setLeader: requireRoomAccess
      .input(studyRoomLeaderInput)
      .mutation(({ ctx, input }) =>
        setStudyRoomLeader({ ownerId: ctx.user.id, ...input })
      ),
    editCompletedNotes: requireRoomAccess
      .input(studyRoomSessionNotesInput)
      .mutation(({ ctx, input }) =>
        updateCompletedRoomSessionNotes({ userId: ctx.user.id, ...input })
      ),
    join: requireRoomAccess
      .input(studyRoomInviteInput)
      .mutation(async ({ ctx, input }) =>
        joinStudyRoom(ctx.user.id, input.inviteCode)
      ),
    leave: protectedProcedure
      .input(studyRoomIdInput)
      .mutation(async ({ ctx, input }) => {
        await leaveStudyRoom(ctx.user.id, input.roomId);
        return { success: true };
      }),
    activeSession: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) =>
        getActiveRoomSession(ctx.user.id, input.roomId)
      ),
    history: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) =>
        listCompletedRoomSessions(ctx.user.id, input.roomId)
      ),
    notifications: protectedProcedure.query(({ ctx }) =>
      getUnreadRoomNotificationEvents(ctx.user.id)
    ),
    markNotificationSeen: protectedProcedure
      .input(roomNotificationEventIdInput)
      .mutation(async ({ ctx, input }) => {
        await markRoomNotificationEventSeen(ctx.user.id, input.id);
        return { success: true };
      }),
    createSession: requireRoomAccess
      .input(studyRoomSessionCreateInput)
      .mutation(({ ctx, input }) =>
        createRoomSession({ userId: ctx.user.id, ...input })
      ),
    startSession: requireRoomAccess
      .input(studyRoomSessionActionInput)
      .mutation(({ ctx, input }) =>
        startRoomSession(ctx.user.id, input.roomId, input.sessionId)
      ),
    resumeSession: requireRoomAccess
      .input(studyRoomSessionActionInput)
      .mutation(({ ctx, input }) =>
        resumeRoomSession(ctx.user.id, input.roomId, input.sessionId)
      ),
    pauseSession: requireRoomAccess
      .input(studyRoomSessionActionInput)
      .mutation(({ ctx, input }) =>
        pauseRoomSession(ctx.user.id, input.roomId, input.sessionId)
      ),
    completeSession: requireRoomAccess
      .input(studyRoomSessionActionInput)
      .mutation(async ({ ctx, input }) => {
        const session = await completeRoomSession(ctx.user.id, input.roomId, input.sessionId);
        // FR-ROM-14 stub: the record FR-ROM-11's reflections append to has to
        // exist by the time the timer stops, or the first reflection has
        // nowhere to go. Best-effort — a summary that failed to write must not
        // cost the room the completed session it already earned.
        try {
          await ensureSessionSummary({ userId: ctx.user.id, roomId: input.roomId, sessionId: input.sessionId });
        } catch (error) {
          console.error("[Rooms] Session summary failed", error);
        }
        try {
          const room = await getStudyRoom(ctx.user.id, input.roomId);
          await notifyRoomTelegram(
            input.roomId,
            roomSessionCompletedMessage({
              roomTitle: room.title,
              goal: session.goal,
              durationMinutes: Math.max(1, Math.round((session.elapsedSeconds || session.durationSeconds) / 60)),
              roomId: input.roomId,
              appUrl: appUrl(),
            })
          );
        } catch (error) {
          console.error("[Rooms] Telegram session notification failed", error);
        }
        return session;
      }),
    get: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => getStudyRoom(ctx.user.id, input.roomId)),
    board: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => listRoomBoardPages(ctx.user.id, input.roomId)),
    addPage: requireRoomAccess
      .input(studyRoomBoardPageInput)
      .mutation(async ({ ctx, input }) => {
        // FR-ROM-11: the lock is enforced here, not only in the UI.
        await assertBoardEditable(ctx.user.id, input.roomId);
        return createRoomBoardPage({ userId: ctx.user.id, ...input });
      }),
    renamePage: requireRoomAccess
      .input(studyRoomBoardRenameInput)
      .mutation(async ({ ctx, input }) => {
        // FR-ROM-11: the lock is enforced here, not only in the UI.
        await assertBoardEditable(ctx.user.id, input.roomId);
        return renameRoomBoardPage({ userId: ctx.user.id, ...input });
      }),
    deletePage: requireRoomAccess
      .input(studyRoomBoardPageIdInput)
      .mutation(async ({ ctx, input }) => {
        // FR-ROM-11: the lock is enforced here, not only in the UI.
        await assertBoardEditable(ctx.user.id, input.roomId);
        return deleteRoomBoardPage({ userId: ctx.user.id, ...input });
      }),
    savePage: requireRoomAccess
      .input(studyRoomBoardSaveInput)
      .mutation(async ({ ctx, input }) => {
        // FR-ROM-11: the lock is enforced here, not only in the UI.
        await assertBoardEditable(ctx.user.id, input.roomId);
        return saveRoomBoardPage({ userId: ctx.user.id, ...input });
      }),
    appendSession: requireRoomAccess
      .input(studyRoomBoardAppendInput)
      .mutation(async ({ ctx, input }) => {
        // FR-ROM-11: the lock is enforced here, not only in the UI.
        await assertBoardEditable(ctx.user.id, input.roomId);
        return appendRoomSessionToBoard({ userId: ctx.user.id, ...input });
      }),
    subjectPins: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => listRoomSubjectPins(ctx.user.id, input.roomId)),
    roster: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => listRoomRoster(ctx.user.id, input.roomId)),
    presence: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => listRoomBoardPresence(ctx.user.id, input.roomId)),
    touchPresence: requireRoomAccess
      .input(studyRoomBoardPresenceInput)
      .mutation(({ ctx, input }) =>
        touchRoomBoardPresence({ userId: ctx.user.id, roomId: input.roomId, pageId: input.pageId })
      ),

    // FR-ROM-11..17. Reads stay on protectedProcedure and writes on
    // requireRoomAccess, matching FR-ROM-07: a student without entitlement can
    // still see what their room is doing, and still cannot change it.
    silentMode: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => getSilentModeState(ctx.user.id, input.roomId)),
    startSilentMode: requireRoomAccess
      .input(roomSilentModeInput)
      .mutation(({ ctx, input }) => startSilentMode({ userId: ctx.user.id, ...input })),
    endSilentMode: requireRoomAccess
      .input(roomSilentModeInput)
      .mutation(({ ctx, input }) => endSilentMode({ userId: ctx.user.id, ...input })),
    submitReflection: requireRoomAccess
      .input(roomReflectionInput)
      .mutation(({ ctx, input }) =>
        submitReflection({ userId: ctx.user.id, roomId: input.roomId, sessionId: input.sessionId, text: input.reflectionText })
      ),
    sessionReflections: protectedProcedure
      .input(roomSilentModeInput)
      .query(({ ctx, input }) => listSessionReflections(ctx.user.id, input.roomId, input.sessionId)),

    weeklyChallenge: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => getWeeklyChallenge(ctx.user.id, input.roomId)),
    setWeeklyChallenge: requireRoomAccess
      .input(roomWeeklyChallengeInput)
      .mutation(({ ctx, input }) => setWeeklyChallenge({ userId: ctx.user.id, ...input })),
    recordChallengeStatus: requireRoomAccess
      .input(roomChallengeStatusInput)
      .mutation(({ ctx, input }) => recordChallengeStatus({ userId: ctx.user.id, ...input })),

    scheduledSession: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => getScheduledSession(ctx.user.id, input.roomId)),
    upcomingSessions: protectedProcedure.query(({ ctx }) => listUpcomingRoomSessions(ctx.user.id)),
    scheduleSession: requireRoomAccess
      .input(roomScheduleInput)
      .mutation(async ({ ctx, input }) => {
        const result = await scheduleSession({ userId: ctx.user.id, ...input });
        try {
          const room = await getStudyRoom(ctx.user.id, input.roomId);
          await notifyRoomTelegram(
            input.roomId,
            roomSessionScheduledMessage({
              roomTitle: room.title,
              scheduledAt: input.scheduledAt,
              roomId: input.roomId,
              appUrl: appUrl(),
            })
          );
        } catch (error) {
          console.error("[Rooms] Telegram schedule notification failed", error);
        }
        return result;
      }),
    cancelScheduledSession: requireRoomAccess
      .input(studyRoomIdInput)
      .mutation(async ({ ctx, input }) => {
        const result = await cancelScheduledSession({ userId: ctx.user.id, roomId: input.roomId });
        try {
          const room = await getStudyRoom(ctx.user.id, input.roomId);
          await notifyRoomTelegram(
            input.roomId,
            roomSessionCancelledMessage({
              roomTitle: room.title,
              roomId: input.roomId,
              appUrl: appUrl(),
            })
          );
        } catch (error) {
          console.error("[Rooms] Telegram cancel notification failed", error);
        }
        return result;
      }),

    memberStatuses: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => getMemberStatuses(ctx.user.id, input.roomId)),
    markAbsent: requireRoomAccess
      .input(studyRoomIdInput)
      .mutation(({ ctx, input }) => markAbsent({ userId: ctx.user.id, roomId: input.roomId })),
    cancelAbsence: requireRoomAccess
      .input(studyRoomIdInput)
      .mutation(({ ctx, input }) => cancelAbsence({ userId: ctx.user.id, roomId: input.roomId })),

    // Feature 7: shared resources. Reads are open to members like the rest of
    // the room reads; adding is a mutation behind room entitlement.
    resources: router({
      list: protectedProcedure
        .input(studyRoomIdInput)
        .query(({ ctx, input }) => listResources(ctx.user.id, input.roomId)),
      add: requireRoomAccess
        .input(roomResourceInput)
        .mutation(({ ctx, input }) => addResource({ userId: ctx.user.id, ...input })),
      remove: requireRoomAccess
        .input(roomResourceIdInput)
        .mutation(({ ctx, input }) => deleteResource(ctx.user.id, input.resourceId)),
    }),

    cohortRhythm: protectedProcedure
      .input(studyRoomIdInput)
      .query(({ ctx, input }) => getCohortRhythmScore(ctx.user.id, input.roomId)),
    cohortRhythmAll: protectedProcedure.query(({ ctx }) => listCohortRhythmScores(ctx.user.id)),
  }),
  // Feature 1: flashcards with SM-2. Every procedure is scoped to the caller
  // inside flashcards.db.ts — a deck id is a guessable integer.
  flashcards: router({
    createDeck: protectedProcedure
      .input(flashcardDeckInput)
      .mutation(({ ctx, input }) => createDeck({ userId: ctx.user.id, ...input })),
    listDecks: protectedProcedure.query(({ ctx }) => listDecks(ctx.user.id)),
    deleteDeck: protectedProcedure
      .input(flashcardDeckIdInput)
      .mutation(({ ctx, input }) => deleteDeck(ctx.user.id, input.deckId)),
    createCard: protectedProcedure
      .input(flashcardCardInput)
      .mutation(({ ctx, input }) => createCard({ userId: ctx.user.id, ...input })),
    listCards: protectedProcedure
      .input(flashcardDeckIdInput)
      .query(({ ctx, input }) => listDeckCards(ctx.user.id, input.deckId)),
    getDueCards: protectedProcedure
      .input(flashcardDeckIdInput)
      .query(({ ctx, input }) => getDueCards(ctx.user.id, input.deckId)),
    reviewCard: protectedProcedure
      .input(flashcardReviewInput)
      .mutation(({ ctx, input }) => reviewFlashcard({ userId: ctx.user.id, ...input })),
    setShare: protectedProcedure
      .input(flashcardDeckShareInput)
      .mutation(({ ctx, input }) => setDeckSharing(ctx.user.id, input.deckId, input.enabled)),
    shared: publicProcedure
      .input(flashcardShareTokenInput)
      .query(({ input }) => getSharedDeck(input.shareToken)),
    importShared: protectedProcedure
      .input(flashcardShareTokenInput)
      .mutation(({ ctx, input }) => importSharedDeck(ctx.user.id, input.shareToken)),
  }),

  // Feature 2: exam countdown and the plan it generates.
  exams: router({
    addExam: protectedProcedure
      .input(examInput)
      .mutation(({ ctx, input }) => addExam({ userId: ctx.user.id, ...input })),
    listExams: protectedProcedure.query(({ ctx }) => listExams(ctx.user.id)),
    getPlan: protectedProcedure
      .input(examIdInput)
      .query(({ ctx, input }) => getPlan(ctx.user.id, input.examId)),
    markDayDone: protectedProcedure
      .input(planDayInput)
      .mutation(({ ctx, input }) => markDayDone(ctx.user.id, input.planDayId, input.completed)),
    deleteExam: protectedProcedure
      .input(examIdInput)
      .mutation(({ ctx, input }) => deleteExam(ctx.user.id, input.examId)),
    // Used by the Today surface to show what is planned for the day.
    todayPlan: protectedProcedure.query(({ ctx }) => getTodayPlan(ctx.user.id)),
  }),

  // Feature 4: GPA. Every figure is recomputed from the courses on read.
  gpa: router({
    addSemester: protectedProcedure
      .input(gpaSemesterInput)
      .mutation(({ ctx, input }) => addSemester({ userId: ctx.user.id, ...input })),
    deleteSemester: protectedProcedure
      .input(gpaSemesterIdInput)
      .mutation(({ ctx, input }) => deleteSemester(ctx.user.id, input.semesterId)),
    addCourse: protectedProcedure
      .input(gpaCourseInput)
      .mutation(({ ctx, input }) => addCourse({ userId: ctx.user.id, ...input })),
    updateCourse: protectedProcedure
      .input(gpaCourseUpdateInput)
      .mutation(({ ctx, input }) => updateCourse({ userId: ctx.user.id, ...input })),
    deleteCourse: protectedProcedure
      .input(gpaCourseIdInput)
      .mutation(({ ctx, input }) => deleteCourse(ctx.user.id, input.courseId)),
    getSemesters: protectedProcedure.query(({ ctx }) => getSemesters(ctx.user.id)),
  }),

  // Feature 5: the weekly timetable.
  schedule: router({
    addSlot: protectedProcedure
      .input(scheduleSlotInput)
      .mutation(({ ctx, input }) => addSlot({ userId: ctx.user.id, ...input })),
    deleteSlot: protectedProcedure
      .input(scheduleSlotIdInput)
      .mutation(({ ctx, input }) => deleteSlot(ctx.user.id, input.slotId)),
    getWeek: protectedProcedure.query(({ ctx }) => getWeek(ctx.user.id)),
    getTodayClasses: protectedProcedure.query(({ ctx }) => getTodayClasses(ctx.user.id)),
  }),

  // Feature 9: read-only parent links. The token is a credential, so it is 32
  // random bytes and revoking deletes the row.
  parentView: router({
    generateToken: protectedProcedure
      .input(parentTokenInput)
      .mutation(({ ctx, input }) =>
        createParentToken(ctx.user.id, randomBytes(32).toString("base64url"), input.label ?? null)
      ),
    listTokens: protectedProcedure.query(({ ctx }) => listParentTokens(ctx.user.id)),
    revokeToken: protectedProcedure
      .input(parentTokenIdInput)
      .mutation(({ ctx, input }) => revokeParentToken(ctx.user.id, input.tokenId)),
  }),

  profile: router({
    summary: protectedProcedure.query(({ ctx }) =>
      getProfileSummary(ctx.user.id)
    ),
    shares: protectedProcedure.query(({ ctx }) =>
      listAchievementShares(ctx.user.id)
    ),
    updateShare: protectedProcedure
      .input(achievementShareInput)
      .mutation(async ({ ctx, input }) => {
        if (
          input.visibility !== "private" &&
          !(await isAchievementUnlocked(ctx.user.id, input.achievementId))
        ) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "لا يمكن مشاركة شارة غير مفتوحة بعد",
          });
        }
        return upsertAchievementShare({ userId: ctx.user.id, ...input });
      }),
    shared: publicProcedure
      .input(achievementShareTokenInput)
      .query(({ input }) => getPublicAchievementShare(input.shareToken)),
  }),
  quran: router({
    preference: protectedProcedure.query(({ ctx }) =>
      getQuranWirdPreference(ctx.user.id)
    ),
    savePreference: protectedProcedure
      .input(quranWirdInput)
      .mutation(({ ctx, input }) =>
        saveQuranWirdPreference({ userId: ctx.user.id, ...input })
      ),
    wird: protectedProcedure
      .input(quranWirdInput)
      .query(({ input }) =>
        getQuranWird(input.mode, input.targetNumber, input.reciter)
      ),
  }),
  hisn: router({
    chapters: protectedProcedure.query(() => listHisnChapters()),
    chapter: protectedProcedure
      .input(hisnChapterInput)
      .query(async ({ input }) => {
        try {
          return await getHisnChapter(input.chapterId);
        } catch {
          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: "تعذر تحميل فصل حصن المسلم الآن",
          });
        }
      }),
  }),
  rest: router({
    recent: protectedProcedure.query(({ ctx }) =>
      getRecentRestActivities(ctx.user.id)
    ),
    choose: protectedProcedure
      .input(restChoiceInput)
      .mutation(async ({ ctx, input }) => {
        await chooseRestActivity(ctx.user.id, input.activityKey);
        return { success: true };
      }),
  }),
  canvas: router({
    list: protectedProcedure.query(({ ctx }) => listCanvasCards(ctx.user.id)),
    add: protectedProcedure
      .input(canvasCardInput)
      .mutation(async ({ ctx, input }) => {
        await createCanvasCard({ userId: ctx.user.id, ...input });
        return { success: true };
      }),
    remove: protectedProcedure
      .input(canvasCardIdInput)
      .mutation(async ({ ctx, input }) => {
        await deleteCanvasCard(ctx.user.id, input.id);
        return { success: true };
      }),
    reorder: protectedProcedure
      .input(canvasCardReorderInput)
      .mutation(async ({ ctx, input }) => {
        await moveCanvasCard(ctx.user.id, input.id, input.direction);
        return { success: true };
      }),
  }),
});
