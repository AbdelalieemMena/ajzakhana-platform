import React, { type CSSProperties, type ReactNode } from "react";

// A full-width tinted band whose top and bottom edges curve, the same arc the
// footer opens with. Three shapes so consecutive bands don't repeat: a
// symmetric dip, a tilted sweep, a wave.
//
// The curve is cut out of the band with a mask rather than painted over it in
// the page colour: the page has a soft glow behind it, so a painted cap never
// quite matched and its rectangle showed as a faint straight line.

// Each path is the visible part of an edge in a 1440×90 box: everything
// below the curve (for the top edge). The bottom edge is the same shape
// mirrored vertically.
const EDGES = {
  dip: "M1440 12C1080 86 360 86 0 12V90H1440Z",
  tilt: "M1440 10C1100 74 420 98 0 42V90H1440Z",
  wave: "M1440 34C1270 74 1090 74 900 44S560 2 380 30 100 76 0 46V90H1440Z",
} as const;

export type ArcShape = keyof typeof EDGES;

function edgeMask(shape: ArcShape, side: "top" | "bottom") {
  const flip = side === "bottom" ? ` transform='matrix(1 0 0 -1 0 90)'` : "";
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 90' preserveAspectRatio='none'><path d='${EDGES[shape]}'${flip}/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function ArcBand({
  tone = "rose",
  top = "dip",
  bottom = "dip",
  className = "",
  children,
}: {
  tone?: "rose" | "sand";
  // The curve on each edge, or false for a straight edge.
  top?: ArcShape | false;
  bottom?: ArcShape | false;
  className?: string;
  children: ReactNode;
}) {
  const layers: string[] = [];
  const sizes: string[] = [];
  const positions: string[] = [];
  if (top) {
    layers.push(edgeMask(top, "top"));
    sizes.push("100% var(--arc-h)");
    positions.push("top");
  }
  if (bottom) {
    layers.push(edgeMask(bottom, "bottom"));
    sizes.push("100% var(--arc-h)");
    positions.push("bottom");
  }
  // The straight middle, between the two curves.
  layers.push("linear-gradient(#000, #000)");
  sizes.push(`100% calc(100% - ${(top ? 1 : 0) + (bottom ? 1 : 0)} * var(--arc-h) + 2px)`);
  positions.push("center");

  const mask = {
    WebkitMaskImage: layers.join(", "),
    maskImage: layers.join(", "),
    WebkitMaskSize: sizes.join(", "),
    maskSize: sizes.join(", "),
    WebkitMaskPosition: positions.join(", "),
    maskPosition: positions.join(", "),
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
  } as CSSProperties;

  return (
    <div className={`arc-band ${className}`}>
      <div aria-hidden className={`arc-band__bg arc-band__bg--${tone}`} style={mask} />
      {children}
    </div>
  );
}
