import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { lazy, Suspense, useEffect, useState } from "react";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext";
import BrandLoadingScreen from "@/components/BrandLoadingScreen";
import { brandLogos } from "@/lib/brandAssets";
import { BOOT_HOLD_MS, BOOT_READY_MS } from "@shared/brandMotion";
import { isOperatorPath } from "@shared/operator";

const Home = lazy(() => import("./pages/Home"));
const InstallPrompt = lazy(() => import("@/components/InstallPrompt"));
const NovemberBanner = lazy(() => import("@/components/NovemberBanner"));
const SupportHub = lazy(() => import("@/components/SupportHub"));
const Today = lazy(() => import("./pages/Today"));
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
const Studio = lazy(() => import("./pages/Studio"));
const CmsSeo = lazy(() => import("@/components/CmsSeo"));
const CmsTracker = lazy(() => import("@/components/CmsTracker"));

const lightThemeFavicon = brandLogos.faviconLight;
const darkThemeFavicon = brandLogos.faviconDark;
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

function AppShell() {
  const [location] = useLocation();
  const operator = isOperatorPath(location);
  const [bootPhase, setBootPhase] = useState<"loading" | "exiting" | "ready">(
    () => (typeof window !== "undefined" && isOperatorPath(window.location.pathname) ? "ready" : "loading")
  );

  useEffect(() => {
    if (operator) {
      setBootPhase("ready");
      return;
    }
    if (bootPhase !== "loading") return;
    const exitTimer = window.setTimeout(() => setBootPhase("exiting"), BOOT_HOLD_MS);
    const readyTimer = window.setTimeout(() => setBootPhase("ready"), BOOT_READY_MS);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(readyTimer);
    };
  }, [operator, bootPhase]);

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
        <BrandLoadingScreen isExiting={bootPhase === "exiting"} />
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
        <Route
          path={"/share/achievement/:shareToken"}
          component={AchievementShare}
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
