// Instant Ctrl+K / Cmd+K quick search & navigation palette inside DashboardLayout.
// Searches pages, subjects, lectures, flashcard decks, exams, and rooms with zero
// extra backend endpoints — reuses cached tRPC queries cleanly.
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarDays,
  Clock3,
  GraduationCap,
  Home,
  Layers,
  LayoutDashboard,
  Search,
  Settings2,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { adaptSidebarLabel, shouldShowSidebarPath, type UserExperience } from "@shared/userExperience";

type SearchEntry = {
  id: string;
  label: string;
  meta: string;
  href: string;
  icon: typeof Search;
};

const BASE_PAGES: Array<{ path: string; label: string; meta: string; icon: typeof Search }> = [
  { path: "/", label: "الرئيسية", meta: "صفحة", icon: Home },
  { path: "/today", label: "لوحة اليوم", meta: "صفحة", icon: LayoutDashboard },
  { path: "/subjects", label: "خريطة مادتي", meta: "صفحة", icon: BookOpen },
  { path: "/flashcards", label: "البطاقات", meta: "صفحة", icon: Layers },
  { path: "/exams", label: "امتحاناتي", meta: "صفحة", icon: CalendarClock },
  { path: "/calendar", label: "التقويم", meta: "صفحة", icon: CalendarDays },
  { path: "/schedule", label: "الجدول الجامعي", meta: "صفحة", icon: Clock3 },
  { path: "/gpa", label: "المعدل التراكمي", meta: "صفحة", icon: GraduationCap },
  { path: "/space", label: "مساحتي", meta: "صفحة", icon: Sparkles },
  { path: "/rooms", label: "غرف المذاكرة", meta: "صفحة", icon: Users },
  { path: "/analytics", label: "تحليلاتي", meta: "صفحة", icon: BarChart3 },
  { path: "/profile", label: "ملفي الشخصي", meta: "صفحة", icon: UserRound },
  { path: "/settings", label: "الإعدادات", meta: "صفحة", icon: Settings2 },
];

export function QuickSearchPalette({
  open,
  onClose,
  experience,
}: {
  open: boolean;
  onClose: () => void;
  experience: UserExperience;
}) {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");

  const subjects = trpc.product.study.list.useQuery(undefined, { enabled: open, staleTime: 30_000 });
  const decks = trpc.product.flashcards.listDecks.useQuery(undefined, { enabled: open, staleTime: 30_000 });
  const exams = trpc.product.exams.listExams.useQuery(undefined, { enabled: open, staleTime: 30_000 });
  const rooms = trpc.product.rooms.list.useQuery(undefined, { enabled: open, staleTime: 30_000 });

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const entries = useMemo<SearchEntry[]>(() => {
    const pages: SearchEntry[] = BASE_PAGES
      .filter((p) => shouldShowSidebarPath(experience, p.path))
      .map((p) => ({
        id: `page:${p.path}`,
        label: adaptSidebarLabel(experience, p.path, p.label),
        meta: p.meta,
        href: p.path,
        icon: p.icon,
      }));

    const subjectEntries: SearchEntry[] = (subjects.data ?? []).flatMap((s) => [
      {
        id: `subj:${s.id}`,
        label: s.title,
        meta: experience === "graduate" ? "مسار / كورس" : "مادة",
        href: `/subjects/${s.id}`,
        icon: BookOpen,
      },
      ...s.items.slice(0, 6).map((item) => ({
        id: `item:${item.id}`,
        label: item.title,
        meta: s.title,
        href: `/subjects/${s.id}`,
        icon: Clock3,
      })),
    ]);

    const deckEntries: SearchEntry[] = (decks.data ?? []).map((d) => ({
      id: `deck:${d.id}`,
      label: d.title,
      meta: `بطاقات · ${d.dueCount} مستحقة`,
      href: "/flashcards",
      icon: Layers,
    }));

    const examEntries: SearchEntry[] = (exams.data ?? []).map((ex) => ({
      id: `exam:${ex.id}`,
      label: `امتحان ${ex.subject}`,
      meta: "ليلة الامتحان",
      href: `/exams/${ex.id}/sprint`,
      icon: CalendarClock,
    }));

    const roomEntries: SearchEntry[] = (rooms.data ?? []).map((r) => ({
      id: `room:${r.id}`,
      label: r.title,
      meta: "غرفة",
      href: `/rooms/${r.id}`,
      icon: Users,
    }));

    return [...pages, ...subjectEntries, ...deckEntries, ...examEntries, ...roomEntries];
  }, [experience, subjects.data, decks.data, exams.data, rooms.data]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return entries.slice(0, 12);
    return entries
      .filter((e) => e.label.toLowerCase().includes(needle) || e.meta.toLowerCase().includes(needle))
      .slice(0, 16);
  }, [entries, query]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[140] grid place-items-start justify-center bg-[#1c0c19]/65 px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="بحث سريع في أجزخانة"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#d4af5a]/30 bg-[#fffaf4] text-[#371931] shadow-[0_28px_90px_rgba(0,0,0,.45)] dark:bg-[#241021] dark:text-[#fff3e5]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#371931]/10 px-4 py-3.5 dark:border-white/10">
          <Search className="h-4 w-4 shrink-0 text-[#9b7b3d]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن صفحة، مادة، محاضرة، امتحان، بطاقات، غرفة…"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#705466]/70 dark:placeholder:text-[#ead9dd]/60"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث"
            className="grid h-7 w-7 place-items-center rounded-full text-[#705466] hover:bg-[#ead9dd] dark:text-[#ead9dd] dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="tour-no-scrollbar max-h-[58vh] overflow-y-auto p-2">
          {filtered.length ? (
            filtered.map((entry) => {
              const Icon = entry.icon;
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setLocation(entry.href);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-right transition hover:bg-[#ead9dd]/75 dark:hover:bg-white/10"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#ead9dd] text-[#5b334f] dark:bg-white/10 dark:text-[#d4af5a]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="truncate text-sm font-bold">{entry.label}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-[#705466] dark:text-[#ead9dd]/75">
                      {entry.meta}
                    </span>
                  </button>
                </li>
              );
            })
          ) : (
            <li className="px-4 py-8 text-center text-sm text-[#705466] dark:text-[#ead9dd]">
              مفيش نتائج مطابقة لـ «{query}».
            </li>
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-[#371931]/10 px-4 py-2 text-[11px] text-[#705466] dark:border-white/10 dark:text-[#ead9dd]/75">
          <span>اضغط Esc للإغلاق</span>
          <span className="font-mono" dir="ltr">Ctrl + K</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
