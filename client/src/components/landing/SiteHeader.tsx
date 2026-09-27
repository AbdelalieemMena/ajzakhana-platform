import React, { useState } from "react";
import { ArrowLeft, Menu, MoonStar, Sun, X } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { useTheme } from "@/contexts/ThemeContext";
import { brandLogos } from "@/lib/brandAssets";

// The public site header, shared by the landing page and the pages that read
// as part of it (أجزخانتك). Section links are in-page anchors on the landing
// page and "/#section" everywhere else, so the same header works on both.

type NavItem = {
  key: string;
  label: string;
  // "#section" on the landing page, or a route.
  href: string;
};

export function SiteHeader({
  t,
  onHome,
  current,
  onBegin,
}: {
  // CMS copy lookup for the nav labels (the landing page's CMS page).
  t: (key: string, fallback: string) => string;
  onHome: boolean;
  // The nav item for the page being shown, highlighted without a click.
  current?: string;
  onBegin: () => void;
}) {
  const { isAuthenticated, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState(current ?? "top");

  const items: NavItem[] = [
    { key: "features", label: t("nav.spaces", "المساحات"), href: "#features" },
    { key: "today", label: t("nav.today", "اليوم"), href: "#today" },
    { key: "ajzakhantak", label: "أجزخانتك", href: "/ajzakhantak" },
    { key: "ritual", label: t("nav.ritual", "إيقاعك"), href: "#ritual" },
    { key: "pricing", label: t("nav.pricing", "الباقات"), href: "/pricing" },
    { key: "footer", label: t("nav.about", "عن أجزخانة"), href: "#footer" },
  ];

  const resolve = (href: string) =>
    href.startsWith("#") && !onHome ? `/${href}` : href;

  // "اليوم" opens the dashboard for a signed-in student and otherwise shows
  // the Today preview on the landing page.
  const openToday = (event: React.MouseEvent) => {
    if (!isAuthenticated && !onHome) return;
    event.preventDefault();
    if (isAuthenticated) setLocation("/today");
    else document.getElementById("today")?.scrollIntoView({ behavior: "smooth" });
  };

  const themeLabel =
    theme === "dark" ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي";
  const ThemeIcon = theme === "dark" ? Sun : MoonStar;

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[#371931]/10 bg-[#fff3e5]/88 shadow-[0_8px_28px_rgba(55,25,49,.08)] backdrop-blur-xl dark:border-white/10 dark:bg-[#371931]/88">
      <div className="mx-auto flex h-[96px] max-w-7xl items-center justify-between px-5 lg:px-8">
        <a
          href={onHome ? "#top" : "/"}
          className="flex items-center gap-3"
          aria-label="أجزخانة الصفحة الرئيسية"
        >
          <picture className="site-logo-wrap shrink-0">
            <img
              src={brandLogos.wordmarkLight}
              alt="شعار أجزخانة"
              className="site-logo logo-light h-[54px] w-[210px] object-contain object-right sm:h-[70px] sm:w-[250px]"
            />
            <img
              src={brandLogos.wordmarkDark}
              alt="شعار أجزخانة"
              className="site-logo logo-dark hidden h-[54px] w-[210px] object-contain object-right sm:h-[70px] sm:w-[250px]"
            />
          </picture>
        </a>

        <nav
          className="hidden items-center gap-1.5 text-sm font-semibold text-[#705466] lg:flex"
          aria-label="التنقل الرئيسي"
        >
          {items.map(item => (
            <a
              key={item.key}
              href={resolve(item.href)}
              aria-current={current === item.key ? "page" : undefined}
              onClick={event => {
                setActiveNav(item.key);
                if (item.key === "today") openToday(event);
              }}
              className={`rounded-full px-3.5 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/65 hover:text-[#371931] ${activeNav === item.key ? "bg-[#ead9dd] text-[#371931]" : ""} ${item.key === "ajzakhantak" ? "nav-ajzakhantak" : ""}`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated && (
            <span className="text-sm text-[#705466]">
              أهلًا، {user?.name ?? "صديقنا"}
            </span>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="theme-toggle grid h-11 w-11 place-items-center rounded-full border border-[#371931]/15 bg-white/45 text-[#371931] transition duration-200 hover:-translate-y-0.5 hover:bg-white/75 active:scale-[.94]"
            aria-label={themeLabel}
            title={theme === "dark" ? "الوضع النهاري" : "الوضع الليلي"}
          >
            <ThemeIcon className="h-5 w-5" />
          </button>
          <button onClick={onBegin} className="btn btn-primary btn-sm">
            {isAuthenticated ? t("nav.enter", "ادخل مساحتك") : t("nav.start", "ابدأ يومك")}
            <span className="btn-icon">
              <ArrowLeft className="h-4 w-4" />
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            className="theme-toggle grid h-11 w-11 place-items-center rounded-full border border-[#371931]/15 bg-white/45 text-[#371931] transition duration-200 hover:bg-white/75 active:scale-[.94]"
            aria-label={themeLabel}
          >
            <ThemeIcon className="h-5 w-5" />
          </button>
          <button
            onClick={() => setMobileMenuOpen(open => !open)}
            className="grid h-11 w-11 place-items-center rounded-full border border-[#371931]/15 bg-white/35"
            aria-label="فتح القائمة"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {mobileMenuOpen && (
        <div className="mobile-nav-panel border-t border-[#371931]/10 bg-[#fff3e5]/95 px-5 py-5 lg:hidden">
          <nav className="flex flex-col gap-4 text-sm font-bold">
            {items
              .filter(item => item.key !== "footer")
              .map(item => (
                <a
                  key={item.key}
                  href={resolve(item.href)}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.label}
                </a>
              ))}
            <button
              onClick={onBegin}
              className="mt-2 rounded-full bg-[#371931] px-5 py-3 text-[#fff3e5]"
            >
              ابدأ يومك
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
