import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext";
import BrandLoadingScreen from "@/components/BrandLoadingScreen";
import { brandLogos } from "@/lib/brandAssets";
import { BOOT_HOLD_MS, BOOT_READY_MS, BOOT_ENTER_MS, SPLASH_SESSION_KEY } from "@shared/brandMotion";
import { isOperatorPath } from "@shared/operator";

const Home = lazy(() => import("./pages/Home"));
const InstallPrompt = lazy(() => import("@/components/InstallPrompt"));
const NovemberBanner = lazy(() => import("@/components/NovemberBanner"));
const SupportHub = lazy(() => import("@/components/SupportHub"));
const Today = lazy(() => import("./pages/Today"));
const Flashcards = lazy(() => import("./pages/Flashcards"));
const DeckShare = lazy(() => import("./pages/DeckShare"));
const Exams = lazy(() => import("./pages/Exams"));
const ExamSprint = lazy(() => import("./pages/ExamSprint"));
const GPA = lazy(() => import("./pages/GPA"));
const Schedule = lazy(() => import("./pages/Schedule"));
const Subjects = lazy(() => import("./pages/Subjects"));
const SubjectDetail = lazy(() => import("./pages/SubjectDetail"));
const Space = lazy(() => import("./pages/Space"));
const Calendar = lazy(() => import("./pages/Calendar"));
const Rooms = lazy(() => import("./pages/Rooms"));
const RoomDetail = lazy(() => import("./pages/RoomDetail"));
const Profile = lazy(() => import("./pages/Profile"));
const AchievementShare = lazy(() => import("./pages/AchievementShare"));
const Settings = lazy(() => import("./pages/Settings"));
const Analytics = lazy(() => import("./pages/Analytics"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AnNawawi = lazy(() => import("./pages/AnNawawi"));
const Pricing = lazy(() => import("./pages/Pricing"));
const Login = lazy(() => import("@/pages/Login"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Ajzakhantak = lazy(() => import("./pages/Ajzakhantak"));
const Studio = lazy(() => import("./pages/Studio"));
const CmsSeo = lazy(() => import("@/components/CmsSeo"));
const CmsTracker = lazy(() => import("@/components/CmsTracker"));

const lightThemeFavicon = brandLogos.appIcon;
const darkThemeFavicon = brandLogos.appIcon;
const lightThemeColor = "#fff3e5";
const darkThemeColor = "#371931";

function PrimaryColorSync() {
  useEffect(() => {
    try {
      const color = localStorage.getItem("ajzakhana-primary-color");
      if (color && /^#[0-9a-fA-F]{6}$/.test(color))
        document.documentElement.style.setProperty(
          "--ajzakhana-primary",
          color
        );
    } catch {
      /* local storage may be unavailable */
    }
  }, []);
  return null;
}

function FaviconSync() {
  const { theme } = useTheme();

  useEffect(() => {
    const isDark = theme === "dark";
    const favicon = document.querySelector<HTMLLinkElement>(
      'link[data-theme-favicon="true"]'
    );
    if (favicon) favicon.href = isDark ? darkThemeFavicon : lightThemeFavicon;
    const themeColor = document.querySelector<HTMLMetaElement>(
      'meta[data-theme-color="true"]'
    );
    if (themeColor)
      themeColor.content = isDark ? darkThemeColor : lightThemeColor;
  }, [theme]);

  return null;
}

function HashScrollManager() {
  const [location] = useLocation();

  useEffect(() => {
    const scrollToHash = () => {
      const rawHash = window.location.hash.slice(1);
      if (!rawHash) return;
      const id = decodeURIComponent(rawHash);
      const target = document.getElementById(id);
      if (!target) return;
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      window.requestAnimationFrame(() =>
        target.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        })
      );
    };

    const timer = window.setTimeout(scrollToHash, 0);
    window.addEventListener("hashchange", scrollToHash);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, [location]);

  return null;
}

type BootPhase = "loading" | "entered" | "exiting" | "ready";

// Shown once per tab session. sessionStorage is wrapped because it throws in a
// private window and where site data is blocked, and a splash that crashed the
// app would be a spectacular way to fail at saying hello.
function readInitialBootPhase(): BootPhase {
  if (typeof window === "undefined") return "ready";
  if (isOperatorPath(window.location.pathname)) return "ready";
  try {
    if (window.sessionStorage.getItem(SPLASH_SESSION_KEY) === "true") return "ready";
  } catch {
    /* storage unavailable: show the splash, which is the harmless branch */
  }
  return "loading";
}

function AppShell() {
  const [location] = useLocation();
  const operator = isOperatorPath(location);
  // Shown once per tab session. sessionStorage is wrapped because it throws in
  // a private window and on a machine with site data blocked — and a splash
  // that crashed the app would be a spectacular way to fail at saying hello.
  const [initialBootPhase] = useState<BootPhase>(readInitialBootPhase);
  const [bootPhase, setBootPhase] = useState<BootPhase>(initialBootPhase);

  // Scheduled exactly once, and deliberately NOT keyed on bootPhase.
  //
  // It used to depend on it, and that deadlocked the app: the first timer set
  // the phase, the phase change re-ran the effect, the cleanup cancelled the
  // two timers that had not fired yet, and the `!== "loading"` guard then
  // returned before scheduling replacements. The splash sat at full opacity
  // over the app forever. A sequence of timers must not live in an effect that
  // re-runs on the state those timers set.
  const bootScheduled = useRef(false);
  useEffect(() => {
    if (operator) {
      setBootPhase("ready");
      return;
    }
    if (bootScheduled.current) return;
    bootScheduled.current = true;
    // Already satisfied by the session guard: nothing to play.
    if (initialBootPhase !== "loading") return;

    const enterTimer = window.setTimeout(() => setBootPhase("entered"), BOOT_ENTER_MS);
    const exitTimer = window.setTimeout(() => setBootPhase("exiting"), BOOT_HOLD_MS);
    const readyTimer = window.setTimeout(() => {
      setBootPhase("ready");
      try {
        window.sessionStorage.setItem(SPLASH_SESSION_KEY, "true");
      } catch {
        /* nothing to do: the splash simply shows again next reload */
      }
    }, BOOT_READY_MS);
    return () => {
      window.clearTimeout(enterTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(readyTimer);
    };
  }, [operator]);

  const appContent = (
    <TooltipProvider>
      <Toaster />
      <PrimaryColorSync />
      <FaviconSync />
      <HashScrollManager />
      <Suspense fallback={null}>
        <CmsSeo />
        <CmsTracker />
      </Suspense>
      {!operator ? (
        <Suspense fallback={null}>
          <NovemberBanner />
        </Suspense>
      ) : null}
      <Router />
      {!operator ? (
        <Suspense fallback={null}>
          <InstallPrompt />
          <SupportHub />
        </Suspense>
      ) : null}
    </TooltipProvider>
  );

  if (operator) {
    return (
      <div className="app-shell">
        <div className="app-content-enter">{appContent}</div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {bootPhase !== "loading" ? (
        <div className="app-content-enter">{appContent}</div>
      ) : null}
      {bootPhase !== "ready" ? (
        <BrandLoadingScreen
          phase={bootPhase === "loading" ? "enter" : bootPhase === "exiting" ? "exit" : "hold"}
          isExiting={bootPhase === "exiting"}
        />
      ) : null}
    </div>
  );
}

function OperatorRouteFallback() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-[#F6F3F5] px-6" dir="rtl">
      <p className="text-sm text-[#705466]">جارٍ فتح مركز التحكم…</p>
    </div>
  );
}

function Router() {
  const [location] = useLocation();
  const operator = isOperatorPath(location);
  return (
    <Suspense fallback={operator ? <OperatorRouteFallback /> : <BrandLoadingScreen />}>
      <Switch>
        <Route path={"/studio"} component={Studio} />
        <Route path={"/studio/:pageKey"} component={Studio} />
        <Route path={"/"} component={Home} />
        <Route path={"/today"} component={Today} />
        <Route path={"/flashcards"} component={Flashcards} />
        <Route path={"/exams/:examId/sprint"} component={ExamSprint} />
        <Route path={"/exams"} component={Exams} />
        <Route path={"/gpa"} component={GPA} />
        <Route path={"/schedule"} component={Schedule} />
        <Route path={"/subjects"} component={Subjects} />
        <Route path={"/subjects/:subjectId"} component={SubjectDetail} />
        <Route path={"/calendar"} component={Calendar} />
        <Route path={"/space"} component={Space} />
        <Route path={"/rooms/:roomId"} component={RoomDetail} />
        <Route path={"/rooms"} component={Rooms} />
        <Route path={"/profile"} component={Profile} />
        <Route path={"/analytics"} component={Analytics} />
        <Route path={"/settings"} component={Settings} />
        <Route path={"/nawawi"} component={AnNawawi} />
        <Route path={"/admin/:section"} component={AdminDashboard} />
        <Route path={"/admin"} component={AdminDashboard} />
        <Route path={"/login"} component={Login} />
        <Route path={"/pricing"} component={Pricing} />
        <Route path={"/privacy"} component={Privacy} />
        <Route path={"/ajzakhantak"} component={Ajzakhantak} />
        <Route
          path={"/share/achievement/:shareToken"}
          component={AchievementShare}
        />
        <Route
          path={"/share/deck/:shareToken"}
          component={DeckShare}
        />
        <Route path={"/404"} component={NotFound} />
        {/* Final fallback route */}
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <AppShell />
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
