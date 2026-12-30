import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { BrandWordmark } from "@/components/BrandWordmark";
import { brandLogos } from "@/lib/brandAssets";
import { startLogin } from "@/const";
import { useIsMobile } from "@/hooks/useMobile";
import {
  BarChart3,
  BookOpen,
  Bookmark,
  CalendarClock,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Compass,
  GraduationCap,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  PanelLeft,
  ScrollText,
  Search,
  Send,
  Settings2,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from "./DashboardLayoutSkeleton";
import { AchievementSharePrompt } from "./AchievementSharePrompt";
import { ProfileOnboardingModal } from "./PersonalProfileCard";
import { NavbarOnboardingTour, hasSeenNavbarTour } from "./NavbarOnboardingTour";
import { QuickSearchPalette } from "./QuickSearchPalette";
import { FloatingFocusBar } from "./FloatingFocusBar";
import { PrayerAdhanWatcher } from "./PrayerAdhanWatcher";
import { SidebarStreakPulse } from "./SidebarStreakPulse";
import { WelcomeDuaModal, hasSeenWelcomeDua } from "./WelcomeDuaModal";
import { WhatsNewBell } from "./WhatsNewBell";
import { trpc } from "@/lib/trpc";
import { readStorage, writeStorage } from "@/lib/safeStorage";
import { useAnnounceEvents } from "@/hooks/useAnnounceEvents";
import { AppBackdrop } from "@/components/landing/AppBackdrop";
import { Calligraphy } from "@/components/Calligraphy";
import { FloatingTools } from "@/components/FloatingTools";
import { Button } from "./ui/button";
import {
  adaptSidebarLabel,
  resolveUserExperience,
  shouldShowSidebarPath,
} from "@shared/userExperience";

const menuItems = [
  { icon: Home, label: "الرئيسية", path: "/" },
  { icon: LayoutDashboard, label: "لوحة اليوم", path: "/today" },
  { icon: BookOpen, label: "خريطة مادتي", path: "/subjects" },
  { icon: Layers, label: "البطاقات", path: "/flashcards" },
  { icon: CalendarClock, label: "امتحاناتي", path: "/exams" },
  { icon: CalendarDays, label: "التقويم", path: "/calendar" },
  { icon: Clock3, label: "الجدول الجامعي", path: "/schedule" },
  { icon: GraduationCap, label: "المعدل التراكمي", path: "/gpa" },
  { icon: Sparkles, label: "مساحتي", path: "/space" },
  {
    icon: Bookmark,
    label: "مصادري المفضلة",
    path: "/space",
    hash: "favorite-sources",
  },
  { icon: Users, label: "غرف المذاكرة", path: "/rooms" },
  { icon: CircleDollarSign, label: "الباقات", path: "/pricing" },
  { icon: UserRound, label: "ملفي الشخصي", path: "/profile" },
  { icon: BarChart3, label: "تحليلاتي", path: "/analytics" },
  { icon: Settings2, label: "الإعدادات", path: "/settings" },
];

const worshipItems = [
  { icon: BookOpen, label: "الورد القرآني", path: "/today#quran-wird-section" },
  { icon: Sparkles, label: "حصن المسلم", path: "/today#hisn-muslim-section" },
  { icon: ScrollText, label: "الأربعون النووية", path: "/nawawi" },
];

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 280;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = Number.parseInt(readStorage(SIDEBAR_WIDTH_KEY) ?? "", 10);
    return Number.isFinite(saved) ? saved : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();

  useEffect(() => {
    writeStorage(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) {
    return <DashboardLayoutSkeleton />;
  }

  if (!user) {
    return (
      <div className="relative isolate flex items-center justify-center min-h-screen overflow-hidden bg-[#fff3e5] text-[#371931] dark:bg-[#371931] dark:text-[#fff3e5]">
        <div aria-hidden className="home-glow pointer-events-none absolute inset-0 -z-10" />
        <Calligraphy variant="seam" drift={16} />
        <FloatingTools layout="notebook" />
        <div className="flex flex-col items-center gap-8 p-8 max-w-md w-full">
          <BrandWordmark imageClassName="h-14 w-56" />
          <div className="flex flex-col items-center gap-6">
            <h1 className="font-display text-3xl font-bold tracking-tight text-center text-[#371931] dark:text-[#fff3e5]">
              سجّل دخولك لمساحتك
            </h1>
            <p className="text-sm text-[#705466] text-center max-w-sm leading-7 dark:text-[#ead9dd]">
              لوحة أجزخانة تحفظ خطتك وموادك وروتينك الشخصي.
            </p>
          </div>
          <Button
            onClick={() => startLogin()}
            size="lg"
            className="w-full rounded-full bg-[#371931] text-[#fff3e5] shadow-lg hover:bg-[#5b334f] hover:shadow-xl transition-all dark:bg-[#9b7b3d] dark:text-[#371931] dark:hover:bg-[#ead9dd]"
          >
            ابدأ الدخول
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider
      dir="rtl"
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
};

function RoomNotificationListener() {
  const pending = trpc.product.rooms.notifications.useQuery(undefined, {
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
  });
  const markSeen = trpc.product.rooms.markNotificationSeen.useMutation();

  useAnnounceEvents(
    "rooms",
    pending.data,
    event => toast.info(event.title, { description: event.content }),
    id => markSeen.mutate({ id })
  );

  return null;
}

function ReminderNotificationListener() {
  const pending = trpc.notifications.pending.useQuery(undefined, {
    refetchInterval: 60000,
  });
  const markSeen = trpc.notifications.markSeen.useMutation();
  useAnnounceEvents(
    "reminders",
    pending.data,
    event =>
      toast.info(event.title, { description: event.content, duration: 7000 }),
    id => markSeen.mutate({ id })
  );
  return null;
}
function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: DashboardLayoutContentProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar, setOpenMobile } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const profileQuery = trpc.profile.getAcademic.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const settingsQuery = trpc.product.settings.get.useQuery(undefined, {
    enabled: Boolean(user),
    staleTime: 60_000,
  });
  const [navbarTourOpen, setNavbarTourOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const experience = resolveUserExperience(
    profileQuery.data as { userCategory?: string | null; studentLevel?: string | null } | null | undefined
  );
  const visibleMenuItems = menuItems
    .filter(item => shouldShowSidebarPath(experience, item.path))
    .map(item => ({
      ...item,
      label: adaptSidebarLabel(experience, item.path, item.label),
    }));
  const activeMenuItem = visibleMenuItems.find(item => item.path === location);
  const isMobile = useIsMobile();
  const closeMobileIfOpen = () => {
    if (isMobile) setOpenMobile(false);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Show the joyful mascot + prophetic dua welcome once after the user's
  // personal profile is saved. The navbar spotlight tour waits until it closes.
  useEffect(() => {
    if (!user?.id || !profileQuery.data) return;
    if (!hasSeenWelcomeDua(user.id)) {
      const timer = window.setTimeout(() => setWelcomeOpen(true), 300);
      return () => window.clearTimeout(timer);
    }
  }, [user?.id, profileQuery.data]);

  // Auto-run the interactive navbar spotlight tour once on /today after the
  // user's personal profile already exists AND the welcome dua has been seen.
  useEffect(() => {
    if (location !== "/today") return;
    if (!user?.id || !profileQuery.data) return;
    if (!hasSeenWelcomeDua(user.id)) return;
    if (hasSeenNavbarTour(user.id)) return;
    const timer = window.setTimeout(() => setNavbarTourOpen(true), 450);
    return () => window.clearTimeout(timer);
  }, [location, user?.id, profileQuery.data, welcomeOpen]);

  useEffect(() => {
    if (
      user?.id &&
      readStorage("ajzakhana-login-confirmed", "session") !== String(user.id)
    ) {
      toast.success("مرحبًا بعودتك إلى أجزخانة");
      writeStorage("ajzakhana-login-confirmed", String(user.id), "session");
    }
  }, [user?.id]);

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarRight = sidebarRef.current?.getBoundingClientRect().right ?? window.innerWidth;
      const newWidth = sidebarRight - e.clientX;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <RoomNotificationListener />
      <ReminderNotificationListener />
      <PrayerAdhanWatcher />
      <div className="relative shrink-0" ref={sidebarRef}>
        <Sidebar
          side="right"
          collapsible="icon"
          className="border-l border-[#371931]/10 bg-[linear-gradient(180deg,#fffaf4_0%,#f8ede8_100%)] text-[#371931] shadow-[0_18px_60px_rgba(55,25,49,.12)] backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(180deg,#2a1525_0%,#1f101c_100%)] dark:text-[#fff3e5] dark:shadow-[0_18px_60px_rgba(0,0,0,.45)]"
          disableTransition={isResizing}
        >
          <SidebarHeader className="h-16 md:h-20 justify-center border-b border-[#371931]/8 dark:border-white/10">
            <div className="flex items-center justify-between gap-3 px-2 transition-all w-full">
              <button
                onClick={toggleSidebar}
                className="h-9 w-9 flex items-center justify-center rounded-xl border border-[#371931]/10 bg-white/75 text-[#371931] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#ead9dd] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d] shrink-0 dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]"
                aria-label={isMobile ? "إغلاق القائمة" : "تبديل التنقل"}
              >
                <PanelLeft className="h-4 w-4" />
              </button>
              {!isCollapsed || isMobile ? (
                <BrandWordmark
                  className="min-w-0 flex-1"
                  imageClassName="h-9 md:h-10 w-[8.5rem] md:w-[9.5rem]"
                />
              ) : (
                <picture className="site-logo-wrap shrink-0">
                  <img
                    src={brandLogos.faviconLight}
                    alt="أجزخانة"
                    className="site-logo logo-light h-8 w-8 rounded-lg object-contain"
                  />
                  <img
                    src={brandLogos.faviconDark}
                    alt=""
                    className="site-logo logo-dark hidden h-8 w-8 rounded-lg object-contain"
                  />
                </picture>
              )}
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0">
            <div className="px-2 pt-2">
              {!isCollapsed || isMobile ? (
                <button
                  type="button"
                  data-tour-id="quick-search"
                  onClick={() => {
                    closeMobileIfOpen();
                    setSearchOpen(true);
                  }}
                  className="mb-1 flex w-full items-center justify-between gap-2 rounded-2xl border border-[#371931]/10 bg-white/70 px-3 py-2 text-xs font-bold text-[#705466] transition hover:border-[#9b7b3d]/50 hover:bg-white dark:border-white/10 dark:bg-white/10 dark:text-[#ead9dd]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Search className="h-3.5 w-3.5 text-[#9b7b3d]" />
                    بحث سريع…
                  </span>
                  <kbd className="rounded bg-[#ead9dd] px-1.5 py-0.5 font-mono text-[10px] text-[#5b334f] dark:bg-white/10 dark:text-[#d4af5a]" dir="ltr">
                    Ctrl+K
                  </kbd>
                </button>
              ) : (
                <button
                  type="button"
                  data-tour-id="quick-search"
                  onClick={() => setSearchOpen(true)}
                  aria-label="بحث سريع"
                  title="بحث سريع (Ctrl+K)"
                  className="mx-auto mb-1 grid h-9 w-9 place-items-center rounded-xl border border-[#371931]/10 bg-white/70 text-[#705466] transition hover:bg-white dark:border-white/10 dark:bg-white/10 dark:text-[#d4af5a]"
                >
                  <Search className="h-4 w-4" />
                </button>
              )}
              <WhatsNewBell userId={user?.id} collapsed={isCollapsed && !isMobile} />
            </div>
            <SidebarMenu className="px-2 py-1">
              {visibleMenuItems
                .map(item => {
                  const isActive = item.hash
                    ? location === item.path &&
                      window.location.hash === `#${item.hash}`
                    : item.path === "/rooms"
                      ? location === "/rooms" || location.startsWith("/rooms/")
                      : location === item.path;
                  return (
                    <SidebarMenuItem
                      key={`${item.path}-${item.hash ?? "page"}`}
                    >
                      <SidebarMenuButton
                        data-tour-id={item.hash ? `${item.path}#${item.hash}` : item.path}
                        isActive={isActive}
                        onClick={() => {
                          setLocation(item.path);
                          closeMobileIfOpen();
                          if (item.hash)
                            window.setTimeout(() => {
                              window.history.replaceState(
                                null,
                                "",
                                `${item.path}#${item.hash}`
                              );
                              document
                                .getElementById(item.hash)
                                ?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "start",
                                });
                            }, 40);
                        }}
                        tooltip={item.label}
                        className={`group relative h-12 rounded-2xl px-3 font-bold transition-all duration-200 hover:-translate-x-1 hover:bg-[#ead9dd]/75 data-[active=true]:bg-[#371931] data-[active=true]:text-[#fff3e5] data-[active=true]:shadow-[0_10px_24px_rgba(55,25,49,.16)]`}
                      >
                        <span
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-colors ${isActive ? "bg-[#fff3e5]/15 text-[#9b7b3d]" : "bg-white/60 text-[#705466] group-hover:bg-[#fff3e5]"}`}
                        >
                          <item.icon className="h-4 w-4" />
                        </span>
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
            </SidebarMenu>
            <div data-tour-id="worship-section">
              {!isCollapsed ? (
                <p className="px-4 pb-2 pt-4 text-[11px] font-bold tracking-[.18em] text-[#9b7b3d]">
                  عبادتي
                </p>
              ) : null}
              <SidebarMenu className="px-2 pb-2">
                {worshipItems.map(item => {
                  const isActive =
                    location === item.path ||
                    (item.path.startsWith("/today#") &&
                      location === "/today" &&
                      window.location.hash === item.path.slice("/today".length));
                  return (
                    <SidebarMenuItem key={item.path}>
                      <SidebarMenuButton
                        isActive={isActive}
                        onClick={() => {
                          const [path, hash] = item.path.split("#");
                          setLocation(path);
                          closeMobileIfOpen();
                          if (hash)
                            window.setTimeout(
                              () =>
                                document.getElementById(hash)?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "start",
                                }),
                              40
                            );
                        }}
                        tooltip={item.label}
                        className="group relative h-11 rounded-2xl px-3 font-bold transition-all duration-200 hover:-translate-x-1 hover:bg-[#ead9dd]/75 data-[active=true]:bg-[#371931] data-[active=true]:text-[#fff3e5]"
                      >
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl transition-colors ${isActive ? "bg-[#fff3e5]/15 text-[#9b7b3d]" : "bg-[#ead9dd]/75 text-[#705466] group-hover:bg-[#fff3e5]"}`}
                        >
                          <item.icon className="h-4 w-4" />
                        </span>
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </div>
          </SidebarContent>

          <SidebarFooter className="p-3">
            {!isCollapsed || isMobile ? (
              <button
                type="button"
                onClick={() => {
                  closeMobileIfOpen();
                  setNavbarTourOpen(true);
                }}
                className="mb-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#d4af5a]/45 bg-[#371931] px-3 py-2.5 text-xs font-bold text-[#fff3e5] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#5b334f] dark:bg-[#9b7b3d] dark:text-[#2a1525]"
              >
                <Compass className="h-4 w-4 text-[#d4af5a] dark:text-[#2a1525]" />
                <span>جولة في القائمة (بصوت)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setNavbarTourOpen(true)}
                aria-label="جولة في القائمة"
                title="جولة في القائمة"
                className="mb-2 grid h-10 w-10 place-items-center rounded-xl bg-[#371931] text-[#d4af5a] transition hover:-translate-y-0.5 dark:bg-[#9b7b3d] dark:text-[#2a1525]"
              >
                <Compass className="h-4 w-4" />
              </button>
            )}
            <div data-tour-id="streak-pulse">
              <SidebarStreakPulse
                collapsed={isCollapsed && !isMobile}
                onOpenToday={() => {
                  setLocation("/today");
                  closeMobileIfOpen();
                  window.setTimeout(
                    () =>
                      document
                        .getElementById("focus-timer")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
                    60
                  );
                }}
              />
            </div>
            {!isCollapsed ? (
              <a
                data-tour-id="telegram-community"
                href="https://t.me/Ajzak7hana"
                target="_blank"
                rel="noreferrer"
                className="mb-3 flex items-center gap-3 rounded-2xl border border-[#5b334f]/20 bg-[#ead9dd]/75 px-3 py-3 text-right text-xs font-bold text-[#9b7b3d] transition hover:-translate-y-0.5 hover:bg-[#9b7b3d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d]"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#5b334f] text-white">
                  <Send className="h-4 w-4" />
                </span>
                <span>
                  <span className="block">مجتمع أجزخانة</span>
                  <span className="mt-1 block text-[10px] font-medium text-[#9b7b3d]">
                    انضم إلينا على Telegram
                  </span>
                </span>
              </a>
            ) : (
              <a
                data-tour-id="telegram-community"
                href="https://t.me/Ajzak7hana"
                target="_blank"
                rel="noreferrer"
                aria-label="مجتمع أجزخانة على Telegram"
                className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-[#5b334f] text-white transition hover:-translate-y-0.5"
              >
                <Send className="h-4 w-4" />
              </a>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-lg px-1 py-1 hover:bg-accent/50 transition-colors w-full text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="h-9 w-9 border shrink-0">
                    <AvatarFallback className="text-xs font-medium">
                      {user?.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-medium truncate leading-none">
                      {user?.name || "-"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-1.5">
                      {user?.email || "-"}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>تسجيل الخروج</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>
        <div
          className={`absolute top-0 left-0 w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed || isMobile ? "hidden" : ""}`}
          onMouseDown={() => {
            if (isCollapsed || isMobile) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset className="min-w-0 overflow-x-hidden bg-[#fff3e5] dark:bg-[#371931]">
        {isMobile && (
          <header className="sticky top-0 z-40 flex min-h-14 items-center justify-between gap-2 border-b border-[#371931]/10 bg-[#fff3e5]/95 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-white/10 dark:bg-[#2a1525]/95">
            <div className="flex min-w-0 items-center gap-2.5">
              <SidebarTrigger className="h-10 w-10 shrink-0 rounded-xl border border-[#371931]/10 bg-white/75 text-[#371931] shadow-sm dark:border-white/10 dark:bg-white/10 dark:text-[#fff3e5]" />
              <span className="truncate text-sm font-bold text-[#371931] dark:text-[#fff3e5]">
                {activeMenuItem?.label ?? "أجزخانة"}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <WhatsNewBell userId={user?.id} compact />
              <button
                type="button"
                onClick={() => setLocation("/today")}
                className="shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b7b3d]"
                aria-label="الذهاب إلى لوحة اليوم"
              >
                <BrandWordmark imageClassName="h-7 w-[6.5rem]" />
              </button>
            </div>
          </header>
        )}
        <main className="page-motion relative isolate flex-1 min-w-0 overflow-x-hidden px-3.5 py-4 sm:px-5 md:p-6 lg:p-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <AppBackdrop />
          <ProfileOnboardingModal />
          <WelcomeDuaModal
            open={welcomeOpen}
            onClose={() => setWelcomeOpen(false)}
            onStartTour={
              user?.id && !hasSeenNavbarTour(user.id)
                ? () => setNavbarTourOpen(true)
                : undefined
            }
            userId={user?.id}
            userName={user?.name}
            soundEnabled={settingsQuery.data?.soundEnabled ?? true}
            soundVolume={settingsQuery.data?.soundVolume ?? 70}
          />
          <NavbarOnboardingTour
            open={navbarTourOpen}
            onClose={() => setNavbarTourOpen(false)}
            userId={user?.id}
            userName={user?.name}
            experience={experience}
            isMobile={isMobile}
            soundEnabled={settingsQuery.data?.soundEnabled ?? true}
            soundVolume={settingsQuery.data?.soundVolume ?? 70}
          />
          <QuickSearchPalette
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            experience={experience}
          />
          <FloatingFocusBar
            soundEnabled={settingsQuery.data?.soundEnabled ?? true}
            soundVolume={settingsQuery.data?.soundVolume ?? 70}
          />
          <AchievementSharePrompt />
          {children}
        </main>
      </SidebarInset>
    </>
  );
}
