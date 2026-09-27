import React, { type CSSProperties, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

// Handwritten-notebook pieces for أجزخانتك: sheets, tape, and marks drawn
// over the text. Styling lives in index.css (.paper, .tape, .scribble,
// .sticky-note); these components only place them and animate the ink.

type Tilt = { tilt?: number; style?: CSSProperties; className?: string };

export function PaperSheet({
  tilt = 0,
  grid = false,
  torn = false,
  tape,
  className = "",
  style,
  children,
}: Tilt & {
  grid?: boolean;
  torn?: boolean;
  // Where the tape strip sits, if any.
  tape?: "top" | "corner";
  children: ReactNode;
}) {
  return (
    <div
      className={`paper ${grid ? "paper--grid" : ""} ${torn ? "paper--torn" : ""} ${className}`}
      style={{ "--tilt": `${tilt}deg`, ...style } as CSSProperties}
    >
      {tape === "top" ? (
        <span aria-hidden className="tape" style={{ top: "-0.9rem", left: "calc(50% - 3.75rem)", "--tape-tilt": `${-tilt * 2 - 2}deg` } as CSSProperties} />
      ) : null}
      {tape === "corner" ? (
        <span aria-hidden className="tape" style={{ top: "-0.6rem", left: "-1.6rem", "--tape-tilt": "-38deg" } as CSSProperties} />
      ) : null}
      {children}
    </div>
  );
}

export function PinnedPhoto({
  src,
  alt,
  caption,
  ratio,
  tilt = 0,
  className = "",
}: Tilt & {
  src: string;
  alt: string;
  caption?: string;
  // CSS aspect-ratio for the print, e.g. "3 / 4" for a portrait. Default 4 / 3.
  ratio?: string;
}) {
  const webp = src.replace(/\.(jpe?g|png)$/i, ".webp");
  return (
    <figure
      className={`pinned-photo ${className}`}
      style={{ "--tilt": `${tilt}deg`, ...(ratio ? { "--photo-ratio": ratio } : {}) } as CSSProperties}
    >
      <span aria-hidden className="tape" style={{ top: "-0.85rem", left: "calc(50% - 3.75rem)", "--tape-tilt": `${tilt > 0 ? -5 : 4}deg` } as CSSProperties} />
      <picture>
        <source srcSet={webp} type="image/webp" />
        <img src={src} alt={alt} loading="lazy" decoding="async" />
      </picture>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}

export function StickyNote({
  color,
  tilt = 0,
  className = "",
  children,
}: Tilt & { color: string; children: ReactNode }) {
  return (
    <div
      className={`sticky-note ${className}`}
      style={{ "--tilt": `${tilt}deg`, backgroundColor: color } as CSSProperties}
    >
      {children}
    </div>
  );
}

// Marks drawn over a word: a wavy strike, a loose circle, a double underline,
// a curved arrow, a check mark. Each path draws in once when it scrolls into view.
const SCRIBBLES = {
  strike: { viewBox: "0 0 200 24", d: "M4 14 C 30 6, 50 20, 80 11 S 130 5, 160 13 S 190 10, 196 9" },
  circle: { viewBox: "0 0 220 90", d: "M28 20 C 70 2, 170 4, 205 30 C 226 52, 180 82, 110 84 C 44 86, 6 70, 12 44 C 16 28, 40 16, 70 12" },
  underline: { viewBox: "0 0 220 22", d: "M6 8 C 60 3, 150 4, 214 9 M 22 17 C 80 13, 150 14, 196 18" },
  arrow: { viewBox: "0 0 120 90", d: "M110 8 C 80 10, 30 26, 22 72 M 10 58 L 22 74 L 38 62" },
  check: { viewBox: "0 0 40 40", d: "M5 21 C 9 25, 12 29, 16 33 C 22 22, 28 13, 37 4" },
} as const;

export function Scribble({
  kind,
  tone = "gold",
  width = 3,
  delay = 0,
  className = "",
  style,
}: {
  kind: keyof typeof SCRIBBLES;
  tone?: "gold" | "red" | "plum";
  width?: number;
  delay?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const reduceMotion = useReducedMotion();
  const shape = SCRIBBLES[kind];
  return (
    <svg
      aria-hidden
      viewBox={shape.viewBox}
      preserveAspectRatio="none"
      className={`scribble scribble--${tone} ${className}`}
      style={style}
    >
      <motion.path
        d={shape.d}
        strokeWidth={width}
        initial={reduceMotion ? false : { pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.9, delay, ease: [0.65, 0, 0.35, 1] }}
      />
    </svg>
  );
}
