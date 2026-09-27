import React, { type CSSProperties, type ReactNode } from "react";

// Student tools drifting behind a hero. Pure decoration: every shape is
// aria-hidden, and the drift stops under prefers-reduced-motion (see
// .floating-tool in index.css).
//
// The shapes live in one dictionary; each page picks a layout (where each
// tool sits, how big, how fast). Layouts keep tools small and toward the
// edges and the side away from the headline, so they read as a scatter of
// desk things rather than as illustrations competing with the copy.

const plum = "#5b334f";
const gold = "#c9a45c";
const rose = "#e8b9c6";
const sage = "#8fb3a6";
const cream = "#fff3e5";
const sky = "#a9c6d9";

const shapes = {
  pencil: (
    <svg viewBox="0 0 64 64">
      <rect x="26" y="4" width="12" height="40" rx="2" fill={gold} />
      <rect x="26" y="4" width="12" height="7" rx="2" fill={rose} />
      <rect x="26" y="11" width="12" height="3" fill={plum} opacity=".5" />
      <path d="M26 44h12l-6 14z" fill="#f2d7a6" />
      <path d="M30 53.5h4L32 58z" fill={plum} />
    </svg>
  ),
  book: (
    <svg viewBox="0 0 64 64">
      <path d="M6 14c9-3 18-2 26 4v36c-8-6-17-7-26-4z" fill={plum} />
      <path d="M58 14c-9-3-18-2-26 4v36c8-6 17-7 26-4z" fill="#7a4a6c" />
      <path d="M10 18c7-2 14-1 20 3v28c-6-4-13-5-20-3z" fill={cream} />
      <path d="M54 18c-7-2-14-1-20 3v28c6-4 13-5 20-3z" fill={cream} />
      <path d="M14 26h12M14 31h12M14 36h9M38 26h12M38 31h12M38 36h9" stroke={rose} strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  ruler: (
    <svg viewBox="0 0 64 64">
      <rect x="2" y="24" width="60" height="16" rx="3" fill={rose} />
      <path d="M8 24v6M14 24v4M20 24v6M26 24v4M32 24v6M38 24v4M44 24v6M50 24v4M56 24v6" stroke={plum} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 64 64">
      <circle cx="18" cy="12" r="7" fill={gold} />
      <circle cx="46" cy="12" r="7" fill={gold} />
      <circle cx="32" cy="36" r="22" fill={gold} />
      <circle cx="32" cy="36" r="17" fill={cream} />
      <path d="M32 24v12l8 5" stroke={plum} strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M18 56l-4 5M46 56l4 5" stroke={gold} strokeWidth="4" strokeLinecap="round" />
    </svg>
  ),
  square: (
    <svg viewBox="0 0 64 64">
      <path d="M6 58V6l52 52z" fill={sage} opacity=".9" />
      <path d="M16 48V30l18 18z" fill={cream} />
    </svg>
  ),
  notebook: (
    <svg viewBox="0 0 64 64">
      <rect x="12" y="6" width="42" height="52" rx="5" fill={plum} />
      <rect x="20" y="14" width="28" height="10" rx="2" fill={rose} />
      {[12, 20, 28, 36, 44, 52].map(y => (
        <circle key={y} cx="12" cy={y} r="3" fill="none" stroke={gold} strokeWidth="2" />
      ))}
    </svg>
  ),
  calculator: (
    <svg viewBox="0 0 64 64">
      <rect x="12" y="4" width="40" height="56" rx="7" fill={sage} />
      <rect x="18" y="10" width="28" height="12" rx="2" fill={cream} />
      {[30, 40, 50].flatMap(y =>
        [22, 32, 42].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" fill={cream} />)
      )}
    </svg>
  ),
  paperclip: (
    <svg viewBox="0 0 64 64">
      <path d="M40 18v28a10 10 0 0 1-20 0V16a7 7 0 0 1 14 0v28a3 3 0 0 1-6 0V20" fill="none" stroke={gold} strokeWidth="4" strokeLinecap="round" />
    </svg>
  ),
  eraser: (
    <svg viewBox="0 0 64 64">
      <rect x="8" y="22" width="48" height="20" rx="5" fill={rose} transform="rotate(-18 32 32)" />
      <rect x="8" y="22" width="18" height="20" rx="5" fill={sky} transform="rotate(-18 32 32)" />
    </svg>
  ),
  highlighter: (
    <svg viewBox="0 0 64 64">
      <rect x="24" y="6" width="16" height="36" rx="4" fill={gold} />
      <rect x="24" y="30" width="16" height="6" fill={plum} opacity=".35" />
      <path d="M26 42h12l-2 10h-8z" fill="#f2d7a6" />
      <path d="M29 52h6l-1 6h-4z" fill="#e0b54f" />
    </svg>
  ),
  bulb: (
    <svg viewBox="0 0 64 64">
      <path d="M32 6a18 18 0 0 0-10 33c2 2 3 4 3 7h14c0-3 1-5 3-7A18 18 0 0 0 32 6z" fill="#f4dc92" />
      <rect x="25" y="48" width="14" height="4" rx="2" fill={plum} />
      <rect x="27" y="54" width="10" height="4" rx="2" fill={plum} />
      <path d="M27 30l5 5 5-5" stroke={gold} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  ),
  compass: (
    <svg viewBox="0 0 64 64">
      <circle cx="32" cy="10" r="5" fill={plum} />
      <path d="M30 14 16 56M34 14l14 42" stroke={plum} strokeWidth="4" strokeLinecap="round" />
      <path d="M21 40h22" stroke={gold} strokeWidth="3" strokeLinecap="round" />
      <path d="M48 56l2 4" stroke={gold} strokeWidth="3" strokeLinecap="round" />
    </svg>
  ),
  sticky: (
    <svg viewBox="0 0 64 64">
      <path d="M10 8h44v34L40 56H10z" fill="#f4dc92" />
      <path d="M40 56V42h14z" fill={gold} />
      <path d="M18 20h26M18 28h26M18 36h16" stroke={plum} strokeWidth="2" strokeLinecap="round" opacity=".55" />
    </svg>
  ),
  mug: (
    <svg viewBox="0 0 64 64">
      <path d="M12 22h32v24a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10z" fill={plum} />
      <path d="M44 28h4a7 7 0 0 1 0 14h-4" fill="none" stroke={plum} strokeWidth="4" />
      <path d="M22 8c-3 4 3 6 0 10M32 6c-3 4 3 6 0 10" stroke={gold} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  ),
  cap: (
    <svg viewBox="0 0 64 64">
      <path d="M32 12 4 26l28 14 28-14z" fill={plum} />
      <path d="M16 32v12c0 5 32 5 32 0V32l-16 8z" fill="#7a4a6c" />
      <path d="M54 29v14" stroke={gold} strokeWidth="2.5" />
      <circle cx="54" cy="45" r="3" fill={gold} />
    </svg>
  ),
  bookmark: (
    <svg viewBox="0 0 64 64">
      <path d="M18 6h28v52L32 46 18 58z" fill={rose} />
      <path d="M24 16h16M24 23h10" stroke={plum} strokeWidth="2.5" strokeLinecap="round" opacity=".6" />
    </svg>
  ),
} satisfies Record<string, ReactNode>;

type ShapeName = keyof typeof shapes;

// [shape, top %, left %, size px, tilt deg, seconds per cycle, start offset,
//  shown on phones]
type Placement = [ShapeName, number, number, number, number, number, number, boolean?];

// Landing hero: the headline sits on the right (RTL), so most tools gather on
// the left around the app preview, with a few along the top and bottom edges.
const landing: Placement[] = [
  ["pencil", 8, 4, 44, -28, 7, 0, true],
  ["clock", 5, 44, 38, 8, 6.5, -1, true],
  ["book", 74, 38, 46, 10, 8.5, -2],
  ["ruler", 88, 6, 52, -12, 9, -4],
  ["square", 42, 2, 36, 18, 10, -6],
  ["notebook", 86, 54, 40, -8, 8, -3],
  ["calculator", 7, 70, 34, 14, 7.5, -5, true],
  ["paperclip", 92, 72, 28, 35, 6, -2.5],
  ["eraser", 24, 40, 30, -10, 7.2, -3.4],
  ["highlighter", 58, 45, 34, 22, 8.2, -1.6],
  ["bulb", 18, 22, 32, 6, 6.8, -4.2, true],
  ["compass", 64, 16, 34, -14, 9.4, -2.2],
  ["sticky", 36, 28, 30, 9, 7.8, -5.5],
  ["mug", 94, 30, 32, 0, 8.8, -1.1],
  ["cap", 12, 92, 32, -6, 7.4, -3.8],
  ["bookmark", 52, 95, 26, 12, 6.6, -2.8],
];

// أجزخانتك hero: same idea, a denser desk scatter with more paper things.
const notebook: Placement[] = [
  ["sticky", 6, 6, 34, -10, 7.4, 0, true],
  ["pencil", 16, 30, 36, 24, 6.8, -1.4, true],
  ["paperclip", 4, 48, 26, 40, 6.2, -2.6],
  ["highlighter", 30, 3, 32, -18, 8, -3.2],
  ["bulb", 46, 22, 34, 8, 7.2, -0.6, true],
  ["eraser", 70, 6, 30, 12, 7.8, -4.4],
  ["notebook", 84, 26, 36, -6, 8.6, -2.1],
  ["mug", 90, 48, 30, 0, 9, -3.6],
  ["compass", 60, 40, 30, -12, 8.2, -5],
  ["bookmark", 26, 44, 24, 10, 6.4, -1.8],
  ["clock", 8, 68, 30, 6, 7, -2.9],
  ["book", 92, 70, 36, -8, 8.4, -1.2],
  ["cap", 10, 93, 30, -8, 7.6, -4.8, true],
  ["ruler", 50, 96, 40, 80, 9.2, -3.3],
  ["calculator", 80, 90, 28, 10, 7.4, -0.9],
  ["square", 38, 60, 26, 16, 8.8, -2.4],
];

// App pages: a light sprinkle in the head band, in the side gutters only,
// outside the page content column.
const app: Placement[] = [
  ["pencil", 22, 1.5, 24, -24, 7.4, 0],
  ["bulb", 62, 4, 22, 8, 6.8, -2],
  ["sticky", 18, 6.5, 20, -8, 7.8, -3.5],
  ["bookmark", 70, 9, 18, 10, 7, -4],
  ["paperclip", 20, 96, 18, 36, 6.4, -1.2],
  ["compass", 66, 97.5, 20, -12, 8.4, -2.6],
]

const layouts = { landing, notebook, app } as const;

export function FloatingTools({
  layout = "landing",
  className = "",
}: {
  layout?: keyof typeof layouts;
  className?: string;
}) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      {layouts[layout].map(([shape, top, left, size, tilt, duration, delay, mobile], index) => (
        <span
          key={`${shape}-${index}`}
          className={`floating-tool floating-tool--${layout} absolute ${mobile ? "" : "hidden md:block"}`}
          style={
            {
              top: `${top}%`,
              left: `${left}%`,
              width: size,
              height: size,
              "--tilt": `${tilt}deg`,
              animationDuration: `${duration}s`,
              animationDelay: `${delay}s`,
            } as CSSProperties
          }
        >
          {shapes[shape]}
        </span>
      ))}
    </div>
  );
}
