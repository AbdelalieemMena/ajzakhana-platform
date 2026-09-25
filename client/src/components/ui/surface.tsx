// The shared design language: card, section group, icon tile, status pill,
// setting row.
//
// Built as primitives rather than applied inline across 45 files. Two reasons:
// a card style that lives in one place can be changed in one place, and the
// app already carries a large block of `!important` surface overrides in
// index.css — the fewer hand-rolled containers there are, the fewer of those
// have to be fought.
//
// Palette is unchanged throughout: plum, teal, cream, blush. Only structure
// and weight move.
import React, { type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * The card surface.
 *
 * Light cards sit ON the cream page rather than matching it. #fff3e5 on a
 * #fff3e5 canvas measures 1.00:1 — the same colour — so a card would be
 * readable only by its border. bg-white/70 gives 1.09:1, which is what makes
 * the rounded corner and the shadow read as a raised edge instead of a line.
 *
 * Dark cards go the other way: #2a1525 is darker than the #371931 page
 * (1.09:1) and leans on the ring, which is the usual way to show depth when
 * there is no light source to imply.
 */
export const surfaceCard =
  "rounded-2xl border border-[#ead9dd] bg-white/70 p-4 shadow-sm " +
  "dark:border-[#5b334f] dark:bg-[#2a1525] dark:shadow-none dark:ring-1 dark:ring-[#5b334f]/60";

export function Surface({
  className,
  as: Tag = "div",
  ...props
}: React.ComponentProps<"div"> & { as?: "div" | "section" | "article" }) {
  return <Tag className={cn(surfaceCard, className)} {...props} />;
}

/**
 * A rounded square behind an icon.
 *
 * Semi-transparent so it tints whatever surface it sits on rather than
 * punching a fixed colour through it — the same tile then works on a card, on
 * the cream page and on a plum panel without three variants.
 */
export function IconTile({
  children,
  tone = "plum",
  size = "md",
  className,
}: {
  children: ReactNode;
  tone?: "plum" | "teal" | "gold";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const tones = {
    plum: "bg-[#371931]/10 text-[#371931] dark:bg-white/10 dark:text-[#fff3e5]",
    teal: "bg-ajzakhana-teal/12 text-ajzakhana-teal dark:bg-ajzakhana-teal-dark/20 dark:text-ajzakhana-teal-dark",
    gold: "bg-[#9b7b3d]/15 text-[#9b7b3d] dark:bg-[#d4af5a]/15 dark:text-[#d4af5a]",
  } as const;
  const sizes = { sm: "h-8 w-8 rounded-lg", md: "h-10 w-10 rounded-xl", lg: "h-12 w-12 rounded-2xl" } as const;
  return (
    <span className={cn("grid shrink-0 place-items-center", sizes[size], tones[tone], className)} aria-hidden="true">
      {children}
    </span>
  );
}

/**
 * A pill carrying an icon and a word.
 *
 * Every tone is a tinted background with a foreground from the same hue, which
 * keeps the text above 4.5:1 on both themes — a mid-weight colour on a 12%
 * wash of itself stays legible where the same colour on the raw page does not.
 */
export function StatusPill({
  children,
  icon,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  icon?: ReactNode;
  tone?: "success" | "warning" | "danger" | "info" | "neutral" | "teal";
  className?: string;
}) {
  const tones = {
    success: "bg-[#2F6B4F]/12 text-[#245640] dark:bg-[#2F6B4F]/25 dark:text-[#8fd3b4]",
    warning: "bg-[#9b7b3d]/15 text-[#6b5027] dark:bg-[#d4af5a]/18 dark:text-[#d4af5a]",
    danger: "bg-[#A33B45]/12 text-[#8a2f38] dark:bg-[#A33B45]/25 dark:text-[#f2a7ad]",
    info: "bg-[#5b334f]/12 text-[#5b334f] dark:bg-white/12 dark:text-[#ead9dd]",
    neutral: "bg-[#371931]/8 text-[#705466] dark:bg-white/10 dark:text-[#ead9dd]",
    // #4a9d91 on its own 20% wash over #2a1525 is only 4.05:1; #7fc4b8 is
    // 6.51:1. The tint stays teal, the text lifts.
    teal: "bg-ajzakhana-teal/12 text-ajzakhana-teal dark:bg-ajzakhana-teal-dark/20 dark:text-[#7fc4b8]",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold leading-5",
        tones[tone],
        className
      )}
    >
      {icon ? <span className="grid h-3.5 w-3.5 place-items-center" aria-hidden="true">{icon}</span> : null}
      {children}
    </span>
  );
}

/**
 * A titled group of related cards.
 *
 * The label above the group is what makes a settings page scannable: it lets
 * someone find the row they want by reading six words instead of every card.
 * Rendered as a real <h2> so that scan works with a screen reader too.
 */
export function SectionGroup({
  label,
  title,
  description,
  children,
  className,
}: {
  label?: string;
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-3", className)} dir="rtl">
      {label || title ? (
        <header className="px-1">
          {label ? (
            <p className="section-kicker text-[11px] font-bold tracking-[0.14em] text-[#9b7b3d] dark:text-[#d4af5a]">{label}</p>
          ) : null}
          {title ? (
            <h2 className="mt-1 font-display text-2xl text-[#371931] dark:text-[#fff3e5]">{title}</h2>
          ) : null}
          {description ? (
            <p className="mt-1 text-sm leading-6 text-[#705466] dark:text-[#ead9dd]">{description}</p>
          ) : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}

/**
 * Label, description and a switch, as one row.
 *
 * A real <input type="checkbox"> under the visual switch rather than a styled
 * div: it keeps the control focusable, toggleable by keyboard and announced as
 * a checkbox, none of which a div reproduces for free. The whole row is the
 * label, so the tap target is the row and not a 20px square.
 */
export function SettingToggle({
  checked,
  onChange,
  title,
  description,
  icon,
  disabled = false,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl p-3 transition-colors",
        "hover:bg-[#ead9dd]/50 dark:hover:bg-white/5",
        disabled && "cursor-not-allowed opacity-60",
        className
      )}
    >
      {icon ? <IconTile size="sm" tone={checked ? "teal" : "plum"}>{icon}</IconTile> : null}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-[#371931] dark:text-[#fff3e5]">{title}</span>
        {description ? (
          <span className="mt-0.5 block text-xs leading-5 text-[#705466] dark:text-[#ead9dd]">{description}</span>
        ) : null}
      </span>
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      {/* The track. peer-focus-visible rather than peer-focus so a mouse click
          does not leave a ring behind on a control that shows its own state. */}
      <span
        aria-hidden="true"
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-200",
          "peer-focus-visible:ring-2 peer-focus-visible:ring-ajzakhana-teal peer-focus-visible:ring-offset-2",
          "peer-focus-visible:ring-offset-[#fff3e5] dark:peer-focus-visible:ring-offset-[#2a1525]",
          checked ? "bg-ajzakhana-teal dark:bg-ajzakhana-teal-dark" : "bg-[#371931]/20 dark:bg-white/20"
        )}
      >
        {/* RTL: the knob travels toward the start edge, not the right. */}
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all duration-200",
            // Mirrored for RTL: off rests at the inline-start (the right edge,
          // where reading begins) and the knob travels toward the end as it
          // turns on — the same gesture an LTR switch makes, not its opposite.
          checked ? "start-[1.375rem]" : "start-0.5"
          )}
        />
      </span>
    </label>
  );
}
