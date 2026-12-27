import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({
  user: {
    id: 7,
    openId: "render-user",
    name: "طالب أجزخانة",
    email: "student@example.com",
    loginMethod: "google",
    role: "user" as const,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  },
  day: {
    tasks: [
      { id: 1, title: "مراجعة المحاضرة", prayerAnchor: "dhuhr", isDone: false },
    ],
    worship: {
      dateKey: "2026-08-20",
      fajrDone: true,
      dhuhrDone: false,
      asrDone: false,
      maghribDone: false,
      ishaDone: false,
      wirdPages: 2,
    },
    sessions: [{ id: 12, goal: "تلخيص محاضرة", durationMinutes: 25 }],
  },
  subjects: [
    {
      id: 3,
      title: "علم الأدوية",
      color: "#371931",
      termTitle: "خريف 2026",
      totalFocusMinutes: 25,
      items: [
        {
          id: 8,
          title: "محاضرة الجهاز العصبي",
          itemType: "lecture",
          status: "planned",
          targetMinutes: 120,
          focusMinutes: 25,
          progressPercent: 21,
          focusHistory: [],
        },
        {
          id: 9,
          title: "اختبار الوحدة",
          itemType: "exam",
          status: "planned",
          scheduledFor: new Date(),
        },
      ],
      exams: [],
      sessions: [],
    },
  ],
  rooms: [
    {
      id: 4,
      title: "مراجعة جماعية",
      subjectTitle: "علم الأدوية",
      roomType: "course" as const,
      goal: "حل مسائل",
      labels: ["صيدلة", "امتحان نهائي"],
      inviteCode: "AJZ-ROOM",
      myRole: "member" as const,
      memberCount: 2,
      goals: [{ id: 17, title: "حل مسائل الفصل", isDone: false }],
      completionPercent: 0,
      completedGoalCount: 0,
      goalCount: 1,
    },
  ],
  profile: {
    totals: {
      personalSessions: 3,
      roomSessions: 1,
      focusMinutes: 100,
      completedTasks: 6,
      activeDays: 4,
      worshipDays: 5,
    },
    recentSessions: [],
    achievements: [
      {
        id: "first-session",
        title: "البداية المباركة",
        description: "أتممت أول جلسة مذاكرة.",
        unlocked: true,
      },
    ],
  },
  roomsLoading: false,
  joinPending: false,
  hisnLoading: false,
  hisnError: false,
  quranError: false,
}));

const mutation = { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false };

vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: () => ({ user: fixture.user }),
}));
vi.mock("@/components/DashboardLayout", () => ({
  default: ({ children }: { children: ReactNode }) =>
    createElement("div", { "data-layout": "ajzakhana" }, children),
}));
vi.mock("@/components/ui/skeleton", () => ({
  Skeleton: ({ className }: { className?: string }) =>
    createElement("div", { className: `${className ?? ""} animate-pulse` }),
}));
vi.mock("wouter", () => ({
  useLocation: () => ["/today", vi.fn()],
  useRoute: (pattern?: string) =>
    pattern === "/rooms/:roomId"
      ? [true, { roomId: "4" }]
      : [true, { shareToken: "share-token" }],
  Link: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
  }) => createElement("a", { href, className }, children),
}));
vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() },
}));
vi.mock("@/contexts/ThemeContext", () => ({
  useTheme: () => ({
    theme: "light",
    setTheme: vi.fn(),
    toggleTheme: vi.fn(),
    switchable: true,
  }),
}));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    product: {
      today: {
        get: {
          useQuery: () => ({
            data: fixture.day,
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        weeklyProgress: {
          useQuery: () => ({
            data: {
              days: Array.from({ length: 7 }, (_, index) => ({
                dateKey: `2026-08-${String(17 + index).padStart(2, "0")}`,
                completedTasks: index === 3 ? 1 : 0,
                focusMinutes: index === 3 ? 25 : 0,
                worshipScore: index === 3 ? 2 : 0,
                isActive: index === 3,
              })),
              totals: {
                activeDays: 1,
                focusMinutes: 25,
                completedTasks: 1,
                prayerCount: 1,
                wirdPages: 2,
              },
              currentStreak: 1,
              timezone: "Africa/Cairo",
            },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        addTask: { useMutation: () => mutation },
        toggleTask: { useMutation: () => mutation },
        saveWorship: { useMutation: () => mutation },
        addFocus: { useMutation: () => mutation },
      },
      study: {
        list: {
          useQuery: () => ({
            data: fixture.subjects,
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        addSubject: { useMutation: () => mutation },
        addItem: { useMutation: () => mutation },
        updateItemTarget: { useMutation: () => mutation },
        toggleItem: { useMutation: () => mutation },
      },
      academic: {
        terms: {
          useQuery: () => ({
            data: [],
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        exams: {
          useQuery: () => ({
            data: [],
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        addTerm: { useMutation: () => mutation },
        addExam: { useMutation: () => mutation },
        toggleExam: { useMutation: () => mutation },
      },
      hisn: {
        chapters: {
          useQuery: () => ({
            data: fixture.hisnLoading
              ? undefined
              : [{ id: 27, title: "أذكار الصباح والمساء" }],
            isLoading: fixture.hisnLoading,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        chapter: {
          useQuery: () => ({
            data:
              fixture.hisnLoading || fixture.hisnError
                ? undefined
                : {
                    id: 27,
                    title: "أذكار الصباح والمساء",
                    items: [
                      {
                        id: 1,
                        text: "رضيت بالله ربًا",
                        repeat: 3,
                        audioUrl: null,
                      },
                    ],
                  },
            isLoading: fixture.hisnLoading,
            isError: fixture.hisnError,
            refetch: vi.fn(),
          }),
        },
      },
      settings: {
        get: {
          useQuery: () => ({
            data: {
              theme: "light",
              hasStoredTheme: true,
              soundEnabled: true,
              soundVolume: 70,
              timezone: "Africa/Cairo",
              quran: {
                mode: "surah",
                targetNumber: 1,
                reciter: "minshawi",
                openMushaf: true,
              },
            },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        save: { useMutation: () => mutation },
      },
      analytics: {
        weekly: {
          useQuery: () => ({
            data: {
              weekStartDate: "2026-08-17",
              weekEndDate: "2026-08-23",
              timezone: "Africa/Cairo",
              days: [
                {
                  dateKey: "2026-08-17",
                  label: "الاثنين",
                  studyMinutes: 25,
                  worshipScore: 2,
                  prayerCount: 2,
                  wirdPages: 2,
                  restSelections: 1,
                },
              ],
              totals: {
                studyMinutes: 25,
                worshipScore: 2,
                restSelections: 1,
                activeDays: 1,
              },
            },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
      },
      quran: {
        preference: {
          useQuery: () => ({
            data: {
              mode: "surah",
              targetNumber: 1,
              reciter: "minshawi",
              openMushaf: true,
            },
            isLoading: false,
            refetch: vi.fn(),
          }),
        },
        savePreference: { useMutation: () => mutation },
        wird: {
          useQuery: () => ({
            data: fixture.quranError
              ? undefined
              : {
                  title: "سُورَةُ ٱلْفَاتِحَةِ",
                  subtitle: "السورة رقم 1 · 7 آيات · محمد صديق المنشاوي",
                  reciterLabel: "محمد صديق المنشاوي",
                  mushafUrl: "https://quran.com/1",
                  ayahCount: 7,
                  ayahs: [
                    {
                      number: 1,
                      numberInSurah: 1,
                      text: "بِسْمِ ٱللَّهِ",
                      surahNumber: 1,
                      surahName: "الفاتحة",
                    },
                  ],
                  audioTracks: [
                    {
                      surahNumber: 1,
                      surahName: "الفاتحة",
                      url: "https://server10.mp3quran.net/minsh/001.mp3",
                    },
                  ],
                },
            isLoading: false,
            isError: fixture.quranError,
            refetch: vi.fn(),
          }),
        },
      },
      // Feature 9: the parent-link card on the settings page.
      parentView: {
        listTokens: { useQuery: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }) },
        generateToken: { useMutation: () => mutation },
        revokeToken: { useMutation: () => mutation },
      },
      // Feature 5: today's lectures sit at the top of the day now.
      schedule: {
        getTodayClasses: {
          useQuery: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }),
        },
        getWeek: {
          useQuery: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }),
        },
        addSlot: { useMutation: () => mutation },
        deleteSlot: { useMutation: () => mutation },
      },
      rooms: {
        list: {
          useQuery: () => ({
            data: fixture.rooms,
            isLoading: fixture.roomsLoading,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        suggested: {
          useQuery: () => ({
            data: {
              narrowedBy: "department",
              scopeLabel: "صيدلة إكلينيكية",
              reason: null,
              rooms: [
                {
                  id: 91,
                  title: "غرفة دفعتك للصيدلة",
                  roomType: "course" as const,
                  labels: ["صيدلة"],
                  subjectTitle: "كيمياء دوائية",
                  leaderName: "زميل الدفعة",
                  department: "صيدلة إكلينيكية",
                  academicYear: "الثالثة",
                  memberCount: 3,
                },
              ],
            },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        setLabels: { useMutation: () => mutation },
        setDiscoverable: { useMutation: () => mutation },
        telegramStatus: { useQuery: () => ({ data: { linked: false, linkedAt: null }, isLoading: false, refetch: vi.fn() }) },
        createTelegramLink: { useMutation: () => mutation },
        unlinkTelegram: { useMutation: () => mutation },
        telegramRequests: { useQuery: () => ({ data: [], isLoading: false, refetch: vi.fn() }) },
        decideTelegramRequest: { useMutation: () => mutation },

        // Feature 7: shared room resources.
        resources: {
          list: { useQuery: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }) },
          add: { useMutation: () => mutation },
          remove: { useMutation: () => mutation },
        },

        // FR-ROM-11..17. Empty but well-formed: these screens are asserted on
        // elsewhere, and what matters here is that mounting them does not throw.
        upcomingSessions: {
          useQuery: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }),
        },
        scheduledSession: {
          useQuery: () => ({ data: null, isLoading: false, isError: false, refetch: vi.fn() }),
        },
        cohortRhythm: {
          useQuery: () => ({
            data: { complete: 1, total: 2, absent: 0, today: "2026-09-25" },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        cohortRhythmAll: {
          useQuery: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }),
        },
        silentMode: {
          useQuery: () => ({
            data: {
              active: false,
              sessionId: null,
              awaitingReflection: false,
              memberCount: 2,
              reflectionCount: 0,
              timerEnded: false,
              goal: null,
            },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        sessionReflections: {
          useQuery: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }),
        },
        weeklyChallenge: {
          useQuery: () => ({
            data: { challenge: null, weekStart: "2026-09-21", today: "2026-09-25", statuses: [], myStatus: null },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        memberStatuses: {
          useQuery: () => ({
            data: { today: "2026-09-25", members: [], iAmAbsent: false },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        startSilentMode: { useMutation: () => mutation },
        endSilentMode: { useMutation: () => mutation },
        submitReflection: { useMutation: () => mutation },
        setWeeklyChallenge: { useMutation: () => mutation },
        recordChallengeStatus: { useMutation: () => mutation },
        scheduleSession: { useMutation: () => mutation },
        cancelScheduledSession: { useMutation: () => mutation },
        markAbsent: { useMutation: () => mutation },
        cancelAbsence: { useMutation: () => mutation },
        activeSession: {
          useQuery: () => ({
            data: {
              id: 12,
              roomId: 4,
              goal: "حل مسائل",
              status: "paused",
              remainingSeconds: 300,
              durationSeconds: 300,
              elapsedSeconds: 0,
            },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        history: {
          useQuery: () => ({
            data: [{ id: 21, goal: "حل مسائل", meetingNotes: "راجعنا الفصل", status: "completed" }],
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        get: {
          useQuery: () => ({
            data: fixture.rooms[0],
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        board: {
          useQuery: () => ({
            data: {
              role: "member",
              canManageTree: false,
              pages: [
                {
                  id: 1,
                  roomId: 4,
                  title: "محضر الغرفة",
                  kind: "lecture",
                  blocks: [{ id: "b1", type: "heading", text: "محضر الغرفة" }],
                  updatedByName: "سارة",
                },
              ],
            },
            isLoading: false,
            isError: false,
            dataUpdatedAt: 1,
            refetch: vi.fn(),
          }),
        },
        subjectPins: {
          useQuery: () => ({
            data: [{ id: 9, title: "محاضرة الجهاز العصبي", itemType: "lecture" }],
            isLoading: false,
          }),
        },
        presence: {
          useQuery: () => ({
            data: [{ userId: 8, pageId: 1, name: "سارة", isSelf: false }],
            isLoading: false,
          }),
        },
        roster: {
          useQuery: () => ({
            data: [{ id: 8, name: "سارة", role: "member" }],
            isLoading: false,
          }),
        },
        addPage: { useMutation: () => mutation },
        renamePage: { useMutation: () => mutation },
        deletePage: { useMutation: () => mutation },
        savePage: { useMutation: () => mutation },
        appendSession: { useMutation: () => mutation },
        touchPresence: { useMutation: () => mutation },
        create: { useMutation: () => mutation },
        addGoal: { useMutation: () => mutation },
        setLeader: { useMutation: () => mutation },
        editCompletedNotes: { useMutation: () => mutation },
        toggleGoal: { useMutation: () => mutation },
        join: {
          useMutation: () => ({ ...mutation, isPending: fixture.joinPending }),
        },
        leave: { useMutation: () => mutation },
        createSession: { useMutation: () => mutation },
        startSession: { useMutation: () => mutation },
        resumeSession: { useMutation: () => mutation },
        pauseSession: { useMutation: () => mutation },
        completeSession: { useMutation: () => mutation },
      },
      profile: {
        summary: {
          useQuery: () => ({
            data: fixture.profile,
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        shares: {
          useQuery: () => ({
            data: [],
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        updateShare: { useMutation: () => mutation },
        shared: {
          useQuery: () => ({
            data: {
              title: "البداية المباركة",
              description: "أتممت أول جلسة مذاكرة.",
              userName: "طالب أجزخانة",
            },
            isLoading: false,
          }),
        },
      },
    },
    prayer: {
      get: {
        useQuery: () => ({
          data: {
            location: "القاهرة، مصر",
            timings: [
              { key: "Fajr", label: "الفجر", time: "04:52" },
              { key: "Dhuhr", label: "الظهر", time: "12:58" },
              { key: "Asr", label: "العصر", time: "16:35" },
              { key: "Maghrib", label: "المغرب", time: "19:31" },
              { key: "Isha", label: "العشاء", time: "20:53" },
            ],
          },
          isLoading: false,
          isError: false,
        }),
      },
    },
    auth: {
      me: {
        useQuery: () => ({
          data: fixture.user,
          isLoading: false,
          isError: false,
        }),
      },
    },
    profile: {
      getAcademic: {
        useQuery: () => ({
          data: {
            college: "كلية الطب",
            department: "صيدلة",
            academicYear: "الثالثة",
            semester: "الأول",
          },
          isLoading: false,
        }),
      },
      saveAcademic: { useMutation: () => mutation },
      savePersonal: { useMutation: () => mutation },
    },
    notifications: {
      get: {
        useQuery: () => ({
          data: {
            focusEnabled: false,
            focusTime: "18:30",
            prayerEnabled: false,
            prayerMinutesBefore: 10,
            locationCity: null,
            locationCountry: null,
            timezone: "Africa/Cairo",
          },
          isLoading: false,
        }),
      },
      save: { useMutation: () => mutation },
      syncSchedule: {
        useMutation: () => ({
          ...mutation,
          mutateAsync: vi.fn().mockResolvedValue({ pendingDeployment: false }),
        }),
      },
      pending: { useQuery: () => ({ data: [], isLoading: false }) },
      markSeen: { useMutation: () => mutation },
    },
    business: {
      // Telegram linking on the settings screen. Unlinked and well-formed:
      // what matters here is that the card mounts without throwing.
      telegram: {
        status: {
          useQuery: () => ({
            data: {
              linked: false,
              linkedAt: null,
              dailyMessage: true,
              weeklyReport: true,
              deliveryMode: "bot",
              targetRoomId: null,
              targetRoomTitle: null,
              roomApproval: "none",
              rooms: [],
            },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        createLink: { useMutation: () => mutation },
        setDeliveryMode: { useMutation: () => mutation },
        setDailyMessage: { useMutation: () => mutation },
        setWeeklyReport: { useMutation: () => mutation },
        unlink: { useMutation: () => mutation },
      },
      catalog: {
        useQuery: () => ({
          data: {
            plans: [
              { id: 1, slug: "individual-monthly", name: "رفيق الغرفة", description: "غرفة لك", priceCents: 4000, durationDays: 30, kind: "individual", seatLimit: 1, currency: "EGP", isActive: true },
              { id: 2, slug: "individual-yearly", name: "عام من الرفقة", description: "سنة", priceCents: 40000, durationDays: 365, kind: "individual", seatLimit: 1, currency: "EGP", isActive: true },
              { id: 3, slug: "org-monthly", name: "دائرة المذاكرة", description: "خمسة", priceCents: 18000, durationDays: 30, kind: "organization", seatLimit: 5, currency: "EGP", isActive: true },
              { id: 4, slug: "org-yearly", name: "عام الجماعة", description: "سنة", priceCents: 180000, durationDays: 365, kind: "organization", seatLimit: 5, currency: "EGP", isActive: true },
            ],
            paymentMethods: [
              { provider: "instapay", displayName: "InstaPay", accountNumber: "01154061733", isEnabled: true, notes: "حوّل ثم أرسل الرقم" },
              { provider: "vodafone_cash", displayName: "Vodafone Cash", accountNumber: "01032868503", isEnabled: true, notes: "حوّل ثم أرسل الرقم" },
            ],
            discounts: [],
            graceUntil: "2026-11-01T00:00:00+02:00",
            roomsStillOpen: true,
          },
          isLoading: false,
          isError: false,
        }),
      },
      alerts: {
        admin: { useQuery: () => ({ data: [], isLoading: false, refetch: vi.fn() }) },
        mine: { useQuery: () => ({ data: [], isLoading: false, refetch: vi.fn() }) },
      },
      supportContact: {
        useQuery: () => ({
          data: {
            phone: "201154061733",
            email: "abmena333@gmail.com",
            whatsappUrl: "https://wa.me/201154061733",
            telUrl: "tel:+201154061733",
            displayPhone: "01154061733",
          },
          isLoading: false,
          isError: false,
        }),
      },
      access: {
        rooms: {
          useQuery: () => ({
            data: { allowed: true, reason: "grace", grace: true, expiresAt: new Date("2026-11-01"), source: null, label: "الغرف مفتوحة حتى 1 نوفمبر" },
            isLoading: false,
            isError: false,
          }),
        },
        status: { useQuery: () => ({ data: null, isLoading: false }) },
      },
      checkout: {
        mine: { useQuery: () => ({ data: [], isLoading: false }) },
        submit: { useMutation: () => mutation },
        preview: { useQuery: () => ({ data: null, isLoading: false }) },
      },
      organization: {
        mine: { useQuery: () => ({ data: null, isLoading: false }) },
        invite: { useMutation: () => mutation },
        remove: { useMutation: () => mutation },
      },
      admin: {
        overview: {
          useQuery: () => ({
            data: {
              metrics: {
                totalUsers: 1,
                activeUsers7d: 1,
                activeUsers30d: 1,
                universityWeeklyActive: 1,
                universityWeeklyReturning: 0,
                activeAccess: 1,
                configuredPlans: 1,
                activeDiscounts: 1,
                pendingOrders: 0,
              },
              users: [
                {
                  id: 7,
                  openId: "render-user",
                  name: "طالب أجزخانة",
                  email: "student@example.com",
                  role: "user",
                  createdAt: new Date(),
                  updatedAt: new Date(),
                  lastSignedIn: new Date(),
                  access: {
                    id: 1,
                    active: true,
                    plan: { name: "Pro", priceCents: 9900, durationDays: 30 },
                    expiresAt: new Date(),
                  },
                },
              ],
              plans: [
                {
                  id: 1,
                  slug: "pro-monthly",
                  name: "Pro",
                  description: null,
                  priceCents: 9900,
                  currency: "EGP",
                  durationDays: 30,
                  isActive: true,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                },
              ],
              discounts: [],
              orders: [],
              paymentMethods: [
                {
                  provider: "instapay",
                  displayName: "InstaPay",
                  accountNumber: "01154061733",
                  isEnabled: true,
                  notes: "",
                },
                {
                  provider: "vodafone_cash",
                  displayName: "Vodafone Cash",
                  accountNumber: "01032868503",
                  isEnabled: true,
                  notes: "",
                },
              ],
              audit: [],
            },
            isLoading: false,
            isError: false,
            refetch: vi.fn(),
          }),
        },
        savePlan: { useMutation: () => mutation },
        grantAccess: { useMutation: () => mutation },
        revokeAccess: { useMutation: () => mutation },
        saveDiscount: { useMutation: () => mutation },
        reviewOrder: { useMutation: () => mutation },
        exportNotice: {
          useQuery: () => ({
            data: { emails: ["student@example.com"], count: 1, subject: "غرف أجزخانة من 1 نوفمبر — وباقي يومك يبقى لك مجانًا", body: "يومك مجاني" },
            isLoading: false,
          }),
        },
        metrics: {
          useQuery: () => ({
            data: {
              window: { label: "آخر 30 يومًا" },
              week: { label: "أسبوع" },
              reviewLatencyTargetHours: 12,
              dailySignups: { ok: true, value: 4 },
              weeklyActive: { ok: true, value: 3 },
              monthlyActive: { ok: true, value: 8 },
              activation: { ok: false, error: "تعذر" },
              northStar: { ok: true, value: 1.5 },
              roomAdoption: { ok: true, value: 0.4 },
              repeatRoom: { ok: true, value: 0.2 },
              orders: { ok: true, value: { pending: 1, confirmed: 2, rejected: 0 } },
              reviewLatency: { ok: true, value: 5 },
              shares: { ok: true, value: 1 },
              funnel: {
                ok: true,
                value: [
                  { id: "pricing_opens", label: "فتح صفحة التسعير", target: 50, actual: 12, variance: -38, population: "زيارات", unavailable: false },
                ],
              },
            },
            isLoading: false,
            isError: false,
          }),
        },
        setAdminRole: { useMutation: () => mutation },
        issuePasswordResetLink: { useMutation: () => mutation },
      },
    },
    useUtils: () => ({
      product: {
        today: {
          get: { invalidate: vi.fn() },
          weeklyProgress: { invalidate: vi.fn() },
        },
        study: { list: { invalidate: vi.fn(), fetch: vi.fn() }, detail: { invalidate: vi.fn() } },
        rooms: {
          list: { invalidate: vi.fn() },
          get: { invalidate: vi.fn() },
          board: { invalidate: vi.fn() },
        },
        profile: {
          summary: { invalidate: vi.fn() },
          shares: { invalidate: vi.fn() },
        },
      },
      profile: {
        getAcademic: { invalidate: vi.fn() },
      },
      business: {
        telegram: { status: { invalidate: vi.fn() } },
        admin: { overview: { invalidate: vi.fn() }, users: { invalidate: vi.fn() } },
        checkout: { mine: { invalidate: vi.fn() } },
        organization: { mine: { invalidate: vi.fn() } },
      },
    }),
  },
}));

import { LandingAppPreview } from "../client/src/components/LandingAppPreview";
import SupportHub from "../client/src/components/SupportHub";
import BrandLoadingScreen from "../client/src/components/BrandLoadingScreen";
import { DashboardLayoutSkeleton } from "../client/src/components/DashboardLayoutSkeleton";
import { LOGO_CYCLE_MS } from "../shared/brandMotion";
import { buildSupportLinks } from "../client/src/lib/supportLinks";
import Home from "../client/src/pages/Home";
import Today from "../client/src/pages/Today";
import Subjects from "../client/src/pages/Subjects";
import Calendar from "../client/src/pages/Calendar";
import Rooms from "../client/src/pages/Rooms";
import RoomDetail from "../client/src/pages/RoomDetail";
import Profile from "../client/src/pages/Profile";
import AchievementShare from "../client/src/pages/AchievementShare";
import Settings from "../client/src/pages/Settings";
import Analytics from "../client/src/pages/Analytics";
import QuranWird from "../client/src/components/QuranWird";
import { saveQuranSnapshot } from "../client/src/lib/offline";
describe("live product UI for an authenticated learner", () => {
  it("renders the branded initial loading screen", async () => {
    const html = renderToStaticMarkup(createElement(BrandLoadingScreen));
    expect(html).toContain("جاري تجهيز أجزخانة");

    // The composition changed: a large app mark on a photo, with the name set
    // in text, replacing the wordmark and its fragment assembly. The wordmark
    // was tuned for a flat cream ground and fought the photograph.
    expect(html).toContain("/logos/favicon-dark.png");
    expect(html).toContain("splash-mark");
    expect(html).toContain("أجزخانة");
    expect(html).toContain("منظّم يوم طالب الجامعة");

    // The photo and its scrim are separate layers so the scrim stays opaque
    // while the photo is dimmed.
    expect(html).toContain("splash-photo");
    expect(html).toContain("splash-scrim");

    expect(html).toContain("loading-dots");
    expect(html).toContain("items-center");
    expect(html).toContain("justify-center");
    expect(html).toContain("min-h-[100dvh]");

    // The exit phase must actually let clicks through, not merely look faded.
    // The fade itself moved to CSS (.is-leaving) so it can carry scale and
    // blur; pointer-events is what makes the app reachable underneath.
    const exiting = renderToStaticMarkup(createElement(BrandLoadingScreen, { phase: "exit" }));
    expect(exiting).toContain("is-leaving");
    expect(exiting).toContain("pointer-events-none");

    const skeleton = renderToStaticMarkup(createElement(DashboardLayoutSkeleton));
    expect(skeleton).toContain("dashboard-loading-shell");
    expect(skeleton).toContain("items-center");
    expect(skeleton).toContain("justify-center");
    expect(skeleton).not.toContain("sidebar");

    const css = await import("node:fs/promises").then(fs =>
      fs.readFile(new URL("../client/src/index.css", import.meta.url), "utf8")
    );
    expect(css).toContain("brand-loading-fade-out");
    expect(css).toContain("app-content-fade-in");
    // Downloaded and served from this repo, not hotlinked from Pexels: the
    // splash must not depend on a third party that could rate-limit it.
    expect(css).toContain("/images/splash-books.jpg");
    expect(css).not.toContain("images.pexels.com");
    expect(css).toContain(
      `animation: logo-assembly-core ${LOGO_CYCLE_MS / 1000}s ease-in-out infinite`
    );
    expect(css).not.toContain("translate3d(-18px");
  });

  it("builds matching WhatsApp and email suggestion links", () => {
    const links = buildSupportLinks("عبدالعليم", "أضفوا وضعًا ليليًا أهدأ");
    expect(links.whatsappUrl).toContain("https://wa.me/201154061733?text=");
    expect(links.emailUrl).toContain("mailto:abmena333@gmail.com?");
    expect(decodeURIComponent(links.whatsappUrl)).toContain(
      "أضفوا وضعًا ليليًا أهدأ"
    );
    expect(decodeURIComponent(links.emailUrl)).toContain(
      "أضفوا وضعًا ليليًا أهدأ"
    );
  });

  it("renders the floating support entry point and direct contact actions", () => {
    const html = renderToStaticMarkup(
      createElement(SupportHub, { initialOpen: true })
    );
    expect(html).toContain("إغلاق الدعم");
    expect(html).toContain("دعم واقتراحات");
    expect(html).toContain("support-pulse");
    expect(html).toContain("https://wa.me/201154061733");
    expect(html).toContain("mailto:abmena333@gmail.com");
    expect(html).toContain("tel:+201154061733");
  });

  it("defines a mobile-first type and touch sizing system", async () => {
    const css = await import("node:fs/promises").then(fs =>
      fs.readFile(new URL("../client/src/index.css", import.meta.url), "utf8")
    );
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain(".page-motion h1");
    expect(css).toContain("min-height: 2.75rem");
    expect(css).toContain("max-height: calc(100svh - 1.5rem)");
  });

  it("keeps the final Ajzakhana palette contract readable across themes", async () => {
    const css = await import("node:fs/promises").then(fs =>
      fs.readFile(new URL("../client/src/index.css", import.meta.url), "utf8")
    );
    expect(css).toContain("--ajzakhana-plum: #371931");
    expect(css).toContain("--ajzakhana-cream: #fff3e5");
    expect(css).toContain("--ajzakhana-gold: #9b7b3d");
    expect(css).toContain("html.dark .page-motion");
    expect(css).toContain("html:not(.dark) .page-motion");
    expect(css).toContain("--ajzakhana-dark-card: #5b334f");
    expect(css).toContain("--ajzakhana-light-muted: #705466");
    expect(css).toContain(".hero-supporting-copy");
    expect(css).toContain(".today-supporting-copy");
    expect(css).toContain(".hero-eyebrow");
    expect(css).toContain(".hero-benefits");
    expect(css).toContain(".hero-benefit-icon");
    expect(css).toContain("color: #fff3e5 !important");
    expect(css).toContain('html.dark .home-page :where([class*="bg-white/"])');
    expect(css).toContain("text-[#9b7b3d]");
    expect(css).toContain("color: #9b7b3d !important;");
    expect(css).toContain("background-color: #371931 !important;");
    expect(css).toMatch(
      /html\.dark\s+\.site-logo\.logo-light\s*\{[^}]*display:\s*none\s*!important;/
    );
    expect(css).toMatch(
      /html\.dark\s+\.site-logo\.logo-dark\s*\{[^}]*display:\s*block\s*!important;/
    );
    expect(css).toMatch(
      /html\.dark\s+\.logo-fragment\s*\{[^}]*background-image:\s*url\("\/logos\/wordmark-teal\.png"\)/
    );
  });

  it("loads the brand fonts with SF Saladin for display and The Year of The Camel for text", async () => {
    // SF Saladin leads the display stack and The Year of The Camel the reading
    // stack, with Zain and Lyon kept behind them as fallbacks rather than
    // removed — Saladin carries only 258 codepoints,
    // so anything it lacks still resolves to the older brand faces.
    const css = await import("node:fs/promises").then(fs =>
      fs.readFile(new URL("../client/src/index.css", import.meta.url), "utf8")
    );
    expect(css).toContain('font-family: "SF Saladin"');
    expect(css).toContain('font-family: "Uber Move AR"');
    expect(css).toContain('font-family: "The Year of The Camel"');
    expect(css).toContain('--font-saladin: "SF Saladin"');
    expect(css).toContain('--font-nizar: "Uber Move AR"');
    expect(css).toContain('--font-display: "SF Saladin"');

    // Small headings (h3 and below) use IBM Plex Sans Arabic; the large tier
    // stays SF Saladin.
    expect(css).toContain('font-family: "IBM Plex Sans Arabic"');
    expect(css).toContain('--font-plex: "IBM Plex Sans Arabic"');
    expect(css).toMatch(/h3,\s*h4,\s*h5,\s*h6\s*\{\s*font-family:\s*var\(--font-plex\);/);
    expect(css).toContain('--font-reading: "Uber Move AR"');
    // Fully replaced: no stack may still name the old face.
    expect(css).not.toContain('"SF Nizar"');

    // The older faces are still declared and still in every fallback chain.
    expect(css).toContain('font-family: "Ajzakhana Zain"');
    expect(css).toContain('font-family: "Ajzakhana Lyon"');
    expect(css).toMatch(/--font-display:[^;]*"Ajzakhana Zain"/);
    expect(css).toMatch(/--font-reading:[^;]*"Ajzakhana Lyon"/);

    expect(css).toMatch(
      /\.font-display\s*\{\s*font-family:\s*var\(--font-display\);\s*font-weight:\s*400;/
    );

    // RTL: neither new face may carry a unicode-range, which would clip Arabic.
    const faces = css.match(/@font-face\s*\{[^}]*(?:SF Saladin|Uber Move AR|The Year of The Camel|IBM Plex Sans Arabic)[^}]*\}/g) ?? [];
    expect(faces.length).toBeGreaterThanOrEqual(4);
    for (const block of faces) expect(block).not.toContain("unicode-range");
  });

  it("keeps the Home hero headline compact, ordered, and theme-readable", async () => {
    const html = renderToStaticMarkup(createElement(Home));
    const css = await import("node:fs/promises").then(fs =>
      fs.readFile(new URL("../client/src/index.css", import.meta.url), "utf8")
    );
    expect(html).toContain('aria-labelledby="hero-title"');
    expect(html).toContain("hero-title-accent");
    expect(css).toMatch(/font-size:\s*clamp\(2\.3rem,\s*4\.3vw,\s*4\.2rem\);/);
    expect(css).toMatch(
      /font-size:\s*clamp\(2\.2rem,\s*11\.6vw,\s*3\.05rem\);/
    );
    expect(css).toContain(".hero-title-main .hero-title-line");
    expect(css).toContain(".hero-title-main .hero-title-accent");
    expect(css).toContain(".today-hero-title");
    expect(css).toContain("color: #fff3e5 !important");
    expect(html).toContain("hero-title-main");
    expect(html).toContain("hero-title-line");
    expect(html).toContain("hero-supporting-copy");
    expect(html).toContain("hero-eyebrow");
    expect(html).toContain("hero-benefits");
    expect(html).toContain("hero-benefit-icon");
    expect(html).toContain("text-[#705466]");
    expect(html).toContain("text-[#705466]");
  });

  it("uses the solid opaque app icon as favicon across both themes", async () => {
    const app = await import("node:fs/promises").then(fs =>
      fs.readFile(new URL("../client/src/App.tsx", import.meta.url), "utf8")
    );
    expect(app).toContain("brandLogos.appIcon");
    expect(app).toContain("isOperatorPath");
    expect(app).toMatch(
      /favicon\.href\s*=\s*isDark\s*\?\s*darkThemeFavicon\s*:\s*lightThemeFavicon/
    );
  });

  it("renders Home with the Today CTA and marketing message", () => {
    const html = renderToStaticMarkup(createElement(Home));
    expect(html).toMatch(/افتح لوحة اليوم|شاهد يومك/);
    expect(html).toContain("fixed inset-x-0 top-0");
    expect(html).toContain("/logos/favicon-light.png");
    expect(html).toContain("يومك له شكلٌ أجمل");
    expect(html).toContain("hero-title");
    expect(html).toContain("hero-title-accent");
    expect(html).toContain('aria-labelledby="hero-title"');
    expect(html).toContain("مساحة واحدة تلمّ يومك على مهل");
    expect(html).toContain("التبديل إلى الوضع الليلي");
    expect(html).toContain("calligraphy--hero");
    expect(html).toContain("ticker-shell");
    expect(html).toContain("ticker-item");
    expect(html).toContain("/logos/wordmark-plum.png");
    expect(html).toContain("/logos/wordmark-teal.png");
    expect(html).toContain("شعار أجزخانة");
    expect(html).toContain("/images/ajzakhana-university-students.png");
    expect(html).not.toContain("/manus-storage/");
    expect(html).not.toContain(
      "ajzakhana-university-students-vector_5f970730.svg"
    );
    expect(html).not.toContain(
      "ajzakhana-university-students-vector_f4c0968e.png"
    );
    expect(html).not.toContain(
      "ajzakhana-university-students-transparent_b1721a6c.png"
    );
    expect(html).toContain("طلاب جامعيون يذاكرون ويتعاونون داخل مساحة أجزخانة");
    expect(html).not.toContain("صور مختارة من Unsplash");
    expect(html).not.toContain("أيقونة أجزخانة");
    expect(html).toContain('href="/subjects"');
    expect(html).not.toContain("tracking-[0.25em] text-[#7d6675]");
    expect(html).toContain('href="/space"');
    expect(html).toContain('href="/today#worship-section"');
    expect(html).toContain('href="/today#hisn-muslim-section"');
    expect(html).toContain('href="/space#canvas-section"');
    expect(html).toContain('href="/today#focus-timer"');
    expect(html).toContain('href="https://t.me/Ajzak7hana"');
    expect(html).toContain("مجتمع أجزخانة");
    expect(html).toContain("مجتمع Telegram");
  });

  it("keeps sidebar favorites navigation and native Select colors readable", async () => {
    const fs = await import("node:fs/promises");
    const layoutSource = await fs.readFile(
      new URL("../client/src/components/DashboardLayout.tsx", import.meta.url),
      "utf8"
    );
    const css = await fs.readFile(
      new URL("../client/src/index.css", import.meta.url),
      "utf8"
    );
    expect(layoutSource).toContain('label: "مصادري المفضلة"');
    expect(layoutSource).toContain('hash: "favorite-sources"');
    expect(layoutSource).not.toContain("إدارة أجزخانة");
    expect(css).toContain("select option");
    expect(css).toContain("html.dark select option");
    expect(css).toContain("background-color: #371931 !important");
    expect(css).toContain("color: #fff3e5 !important");
  });

  it("enforces the final light/dark readability contract", async () => {
    const fs = await import("node:fs/promises");
    const css = await fs.readFile(
      new URL("../client/src/index.css", import.meta.url),
      "utf8"
    );
    expect(css).toMatch(
      /html:not\(\.dark\)\s+\.page-motion\s+:where\(h1, h2, h3, h4, h5, h6\)/
    );
    expect(css).toMatch(
      /html\.dark\s+\.page-motion\s+:where\(h1, h2, h3, h4, h5, h6\)/
    );
    expect(css).toMatch(
      /html\.dark\s+\.page-motion\s+:where\(input, textarea, select\)/
    );
    expect(css).toContain("background-color: #371931 !important");
    expect(css).toContain("color: #fff3e5 !important");
    expect(css).toContain("color: #705466");
  });


  it("renders the interactive app preview with timer, prayer, task and wird cards", () => {
    const html = renderToStaticMarkup(
      createElement(LandingAppPreview, { onOpenApp: vi.fn() })
    );
    expect(html).toContain("جلسة تركيز");
    expect(html).toContain("الصلاة القادمة");
    expect(html).toContain("مراجعة محاضرة");
    expect(html).toContain("ورد القرآن");
    expect(html).toContain("preview-sheen");
    expect(html).toContain("preview-mini-card");
  });

  it("renders unified settings controls", () => {
    const html = renderToStaticMarkup(createElement(Settings));
    expect(html).toContain("الإعدادات");
    expect(html).toContain("المنطقة الزمنية");
    expect(html).toContain("مدينة الصلاة");
    expect(html).toContain("الدولة");
    expect(html).toContain("وردك القرآني");
    expect(html).toContain("اللون الأساسي");
    expect(html).toContain("#705466");
    expect(html).toContain("حفظ الإعدادات");
  });

  it("renders cached Quran wird content when the Quran query fails", () => {
    const previousWindow = (
      globalThis as typeof globalThis & { window?: unknown }
    ).window;
    const values = new Map<string, string>();
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: {
          getItem: (key: string) => values.get(key) ?? null,
          setItem: (key: string, value: string) => values.set(key, value),
        },
      },
    });
    saveQuranSnapshot(fixture.user.id, {
      title: "ورد مخزّن دون اتصال",
      subtitle: "نسخة محفوظة على جهازك",
      reciterLabel: "المنشاوي",
      mushafUrl: "https://quran.com/1",
      ayahCount: 1,
      ayahs: [{ number: 1, numberInSurah: 1, text: "بِسْمِ ٱللَّهِ" }],
      audioTracks: [],
    });
    fixture.quranError = true;
    const html = renderToStaticMarkup(createElement(QuranWird));
    expect(html).toContain("ورد مخزّن دون اتصال");
    expect(html).toContain("وردك جاهز للقراءة");
    expect(html).not.toContain("بِسْمِ ٱللَّهِ");
    expect(html).not.toContain("لمحة من الورد");
    expect(html).not.toContain("تعذر تحميل الورد الآن.");
    fixture.quranError = false;
    if (previousWindow === undefined)
      delete (globalThis as typeof globalThis & { window?: unknown }).window;
    else
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        value: previousWindow,
      });
  });

  it("renders QuranWird as a clean Mushaf-first experience without unreliable audio UI", () => {
    const html = renderToStaticMarkup(createElement(QuranWird));
    expect(html).toContain("وردك جاهز للقراءة");
    expect(html).toContain("فتح المصحف الآن");
    expect(html).toContain("https://quran.com");
    expect(html).not.toContain("<audio");
    expect(html).not.toContain("القارئ");
    expect(html).not.toContain("أزلنا مشغل الصوت غير الموثوق");
    expect(html).not.toContain("تعذر تشغيل هذا المقطع");
  });

  it("renders weekly analytics comparison and summary metrics", () => {
    const html = renderToStaticMarkup(createElement(Analytics));
    expect(html).toContain("تحليلات إيقاعك");
    expect(html).toContain("وقت الدراسة");
    expect(html).toContain("حضور العبادة");
    expect(html).toContain("مساحات الراحة");
    expect(html).toContain("مقارنة الأيام");
  });

  it("renders lecture cards with focus minutes, target, and a quick session action", () => {
    const html = renderToStaticMarkup(createElement(Subjects));
    expect(html).toContain("علم الأدوية");
    expect(html).toContain("محاضرة الجهاز العصبي");
    expect(html).toContain("25 د تركيز");
    expect(html).toContain("جلسة سريعة 25 د");
    expect(html).toContain("أضف محاضرة");
    expect(html).toContain("جلسة أطول في يومك");
  });

  it("renders first-day activation when the learner has no subjects yet", () => {
    const previous = fixture.subjects;
    fixture.subjects = [];
    try {
      const html = renderToStaticMarkup(createElement(Today));
      expect(html).toContain("أول يومك في ثلاث دقائق");
      expect(html).toContain("أول مادة هذا الترم");
      expect(html).not.toContain("جلسة سريعة 25 د");
    } finally {
      fixture.subjects = previous;
    }
  });

  it("renders today data including next prayer, focus session, tasks and wird", () => {
    const html = renderToStaticMarkup(createElement(Today));
    expect(html).toContain("مواقيت اليوم");
    expect(html).toContain("الصلاة القادمة");
    expect(html).toContain("today-hero-title");
    expect(html).toContain("today-supporting-copy");
    expect(html).toContain("الظهر");
    expect(html).toContain("12:58");
    expect(html).toContain("القاهرة، مصر");
    expect(html).toContain("جلسة جديدة");
    expect(html).toContain("مدة جلسة التركيز بالدقائق");
    expect(html).toContain("مراجعة المحاضرة");
    expect(html).toContain("ورد القرآن");
    expect(html).toContain("المصحف والتلاوة");
    expect(html).not.toContain("لمحة من الورد");
    expect(html).toContain("حصن المسلم");
    expect(html).toContain("رضيت بالله ربًا");
    expect(html).toContain("خريطة المواد");
    expect(html).toContain("غرف المذاكرة");
    expect(html).toContain("مساحتي");
    expect(html).toContain("التقويم");
  });

  it("renders Hisn Al-Muslim loading and error states", () => {
    fixture.hisnLoading = true;
    const loadingHtml = renderToStaticMarkup(createElement(Today));
    expect(loadingHtml).toContain("حصن المسلم");
    expect(loadingHtml).toContain("جارٍ تحميل الفصل");
    fixture.hisnLoading = false;
    fixture.hisnError = true;
    const errorHtml = renderToStaticMarkup(createElement(Today));
    expect(errorHtml).toContain("تعذر تحميل هذا الفصل الآن");
    expect(errorHtml).toContain("إعادة المحاولة");
    fixture.hisnError = false;
  });

  it("renders a public achievement share with badge metadata and Home return", () => {
    const html = renderToStaticMarkup(createElement(AchievementShare));
    expect(html).toContain("البداية المباركة");
    expect(html).toContain("أتممت أول جلسة مذاكرة.");
    expect(html).not.toContain("first-session");
    expect(html).toContain("الرئيسية");
  });

  it("renders rooms, shared timer resume state, and profile statistics", () => {
    const roomsHtml = renderToStaticMarkup(createElement(Rooms));
    const roomHtml = renderToStaticMarkup(createElement(RoomDetail));
    const profileHtml = renderToStaticMarkup(createElement(Profile));
    expect(roomsHtml).toContain("غرف المذاكرة");
    expect(roomsHtml).toContain("ادخل الغرفة");
    // FR-ROM-09: the room's specialization labels sit on the card and on the
    // room page, from the same chip renderer.
    expect(roomsHtml).toContain("صيدلة");
    expect(roomsHtml).toContain("امتحان نهائي");
    expect(roomHtml).toContain("امتحان نهائي");
    // FR-ROM-04: the member count is on the card and in the room header.
    expect(roomsHtml).toContain("2 أعضاء");
    expect(roomHtml).toContain("2 أعضاء في الغرفة");
    // FR-ROM-08: a same-college suggestion is visible, and says plainly that
    // being listed is not a way in.
    expect(roomsHtml).toContain("مقترحة لك");
    expect(roomsHtml).toContain("غرفة دفعتك للصيدلة");
    expect(roomsHtml).toContain("صيدلة إكلينيكية");
    expect(roomsHtml).toContain("للدخول اطلب كود الدعوة من قائد الغرفة");
    // No join control and no invite code on a suggestion: the only way in is
    // the code the leader gives out.
    expect(roomsHtml).not.toContain("AJZ-SUGGESTED");
    expect(roomsHtml.split("غرفة دفعتك للصيدلة")[1] ?? "").not.toContain("انضمام");
    expect(roomHtml).toContain("استئناف");
    expect(roomHtml).toContain("محضر يعيش بين الجلسات");
    expect(roomHtml).toContain("+ محاضرة");
    expect(roomHtml).toContain("ابحث في البورد");
    expect(roomHtml).toContain("تصدير PDF");
    expect(roomHtml).toContain("جدول امتحان");
    expect(roomHtml).toContain("+ كانبان");
    expect(roomHtml).toContain("+ رابط");
    expect(roomHtml).toContain("رتّب العناوين");
    expect(roomHtml).toContain("تعليق");
    expect(profileHtml).toContain("مساحتي الشخصية");
    expect(profileHtml).toContain("100");
  });

  it("renders loading and pending confirmation states for room actions", () => {
    fixture.roomsLoading = true;
    const loadingHtml = renderToStaticMarkup(createElement(Rooms));
    expect(loadingHtml).toContain("animate-pulse");
    fixture.roomsLoading = false;
    fixture.joinPending = true;
    const pendingHtml = renderToStaticMarkup(createElement(Rooms));
    expect(pendingHtml).toContain("جارٍ الانضمام");
    fixture.joinPending = false;
  });

  it("renders a dated study event in the weekly calendar", () => {
    const html = renderToStaticMarkup(createElement(Calendar));
    expect(html).toContain("أسبوعك الدراسي");
    expect(html).toContain("علم الأدوية");
    expect(html).toContain("اختبار الوحدة");
    expect(html).toContain("مفتاح ألوان التقويم");
    expect(html).toContain("محاضرة");
    expect(html).toContain("اختبار");
  });
});
