import React, { type ReactNode } from "react";
import {
  Activity,
  Bell,
  CalendarRange,
  ChevronDown,
  CirclePlus,
  Command,
  ExternalLink,
  FilePenLine,
  LayoutDashboard,
  LogOut,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useLocation } from "wouter";
import { BrandWordmark } from "@/components/BrandWordmark";
import { InitialsAvatar, ghostBtn } from "./widgets";
import type { SuperAdminSection } from "@shared/superAdmin";
import { SUPER_ADMIN_GROUPS } from "@shared/superAdmin";

const DATE_RANGES = ["اليوم", "آخر 7 أيام", "آخر 30 يومًا", "هذا الشهر", "نطاق مخصص"];

export default function SuperAdminShell({
  section,
  onSection,
  search,
  onSearch,
  range,
  onRange,
  adminName,
  adminEmail,
  systemLabel,
  children,
  onQuickAction,
  onLogout,
  surface = "admin",
}: {
  section: SuperAdminSection;
  onSection: (id: SuperAdminSection) => void;
  search: string;
  onSearch: (value: string) => void;
  range: string;
  onRange: (value: string) => void;
  adminName: string;
  adminEmail: string;
  systemLabel: string;
  children: ReactNode;
  onQuickAction: () => void;
  onLogout: () => void;
  surface?: "admin" | "studio";
}) {
  const [, setLocation] = useLocation();
  const studioActive = surface === "studio";

  return (
    <div className="min-h-screen bg-[#F6F3F5] text-[#371931]" dir="rtl">
      <aside className="fixed inset-y-0 right-0 z-30 hidden w-[272px] flex-col border-l border-white/10 bg-[#371931] text-[#fff3e5] lg:flex">
        <div className="border-b border-white/10 px-5 py-5">
          <BrandWordmark imageClassName="h-9 w-40 brightness-0 invert" />
          <p className="mt-3 text-[11px] font-bold tracking-wide text-[#9b7b3d]">مركز تحكم سوبر أدمن</p>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          <div>
            <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.16em] text-[#9b7b3d]">التشغيل</p>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => setLocation("/admin")}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm ${!studioActive ? "bg-white/12 font-bold text-white" : "text-[#ead9dd] hover:bg-white/8"}`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" /> لوحة التشغيل
              </button>
              <button
                type="button"
                onClick={() => setLocation("/studio")}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm ${studioActive ? "bg-white/12 font-bold text-white" : "text-[#ead9dd] hover:bg-white/8"}`}
              >
                <FilePenLine className="h-3.5 w-3.5" /> استوديو المحتوى
              </button>
            </div>
          </div>
          {SUPER_ADMIN_GROUPS.map((group) => (
            <div key={group.id}>
              <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.16em] text-[#9b7b3d]">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSection(item.id)}
                    className={`flex w-full items-center rounded-xl px-3 py-2 text-sm ${!studioActive && section === item.id ? "bg-white/12 font-bold text-white" : "text-[#ead9dd] hover:bg-white/8"}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="space-y-2 border-t border-white/10 p-4">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center gap-2 text-xs text-[#ead9dd]"
          >
            <ExternalLink className="h-3.5 w-3.5" /> فتح الموقع العام
          </a>
          <button type="button" onClick={onLogout} className="flex w-full items-center gap-2 text-xs text-[#ead9dd]">
            <LogOut className="h-3.5 w-3.5" /> خروج
          </button>
        </div>
      </aside>

      <div className="lg:pr-[272px]">
        <header className="sticky top-0 z-20 border-b border-[#371931]/8 bg-white/95 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 xl:px-6">
            <label className="relative min-w-[220px] flex-1">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#705466]" />
              <input
                value={search}
                onChange={(event) => onSearch(event.target.value)}
                placeholder="ابحث عن مستخدم، عملية، مادة، أو شكوى"
                className="w-full rounded-xl border border-[#371931]/10 bg-[#FAF7F8] py-2.5 pr-10 pl-3 text-sm outline-none"
              />
            </label>
            <label className="relative">
              <CalendarRange className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#705466]" />
              <select value={range} onChange={(event) => onRange(event.target.value)} className="appearance-none rounded-xl border border-[#371931]/10 bg-[#FAF7F8] py-2.5 pr-10 pl-8 text-sm">
                {DATE_RANGES.map((item) => <option key={item}>{item}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[#705466]" />
            </label>
            <span className="inline-flex items-center gap-2 rounded-xl border border-[#2F6B4F]/20 bg-[#E7F3EC] px-3 py-2 text-xs font-bold text-[#2F6B4F]">
              <span className="h-2 w-2 rounded-full bg-[#2F6B4F]" /> {systemLabel}
            </span>
            <button type="button" className={ghostBtn} aria-label="الإشعارات">
              <Bell className="h-4 w-4" />
            </button>
            <button type="button" onClick={onQuickAction} className="inline-flex items-center gap-2 rounded-xl bg-[#371931] px-3 py-2.5 text-sm font-bold text-white">
              <CirclePlus className="h-4 w-4" /> إجراء سريع
            </button>
            <div className="flex items-center gap-2 rounded-xl border border-[#371931]/8 bg-[#FAF7F8] px-2 py-1.5">
              <InitialsAvatar name={adminName} />
              <div className="hidden sm:block">
                <p className="text-xs font-bold">{adminName}</p>
                <p className="text-[10px] text-[#705466]" dir="ltr">{adminEmail}</p>
              </div>
              <ShieldCheck className="h-4 w-4 text-[#9b7b3d]" />
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto border-t border-[#371931]/6 px-4 py-2 lg:hidden">
            <button
              type="button"
              onClick={() => setLocation("/admin")}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${!studioActive ? "bg-[#371931] text-white" : "bg-white text-[#705466]"}`}
            >
              التشغيل
            </button>
            <button
              type="button"
              onClick={() => setLocation("/studio")}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${studioActive ? "bg-[#371931] text-white" : "bg-white text-[#705466]"}`}
            >
              الاستوديو
            </button>
            {SUPER_ADMIN_GROUPS.map((group) =>
              group.items.map((item) => (
                <button key={item.id} type="button" onClick={() => onSection(item.id)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${!studioActive && section === item.id ? "bg-[#371931] text-white" : "bg-white text-[#705466]"}`}>
                  {item.label}
                </button>
              ))
            )}
          </div>
        </header>
        <div className="mx-auto max-w-[1400px] px-4 py-6 xl:px-6">{children}</div>
      </div>
      <span className="sr-only"><Command className="h-4 w-4" /><Activity className="h-4 w-4" /></span>
    </div>
  );
}
