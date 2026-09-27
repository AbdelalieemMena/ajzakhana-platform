import React, { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

// The calligraphy signature of the landing page.
//
// One artwork (public/images/calligraphy-mask.webp, an alpha mask made from the
// brand's calligraphy panel) painted through CSS mask-image, so it takes the
// ink colour of whatever it sits on — plum on cream, gold on plum — instead of
// being a grey picture laid on top. Each variant is a different crop of the
// same panel with its own fade (see .calligraphy--* in index.css), placed
// where a section has empty space to frame, never behind headings or buttons.
//
// Parallax is a slow drift of at most `drift` px across the element's pass
// through the viewport, and is off under prefers-reduced-motion.

export type CalligraphyVariant = "hero" | "header" | "seam" | "seam-alt" | "rise" | "corner";

export function Calligraphy({
  variant,
  onDark = false,
  drift = 40,
  className = "",
}: {
  variant: CalligraphyVariant;
  onDark?: boolean;
  drift?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [drift, -drift]);
  // A gentle reveal: the ink settles in as the section arrives, rather than
  // being fully present before the reader gets there.
  const reveal = useTransform(scrollYProgress, [0, 0.25], reduceMotion ? [1, 1] : [0.35, 1]);

  return (
    // The variant sets the crop, fade and resting opacity on the frame; the
    // inner layer inherits them and adds the scroll drift and reveal on top.
    <div
      ref={ref}
      aria-hidden
      className={`calligraphy-frame calligraphy--${variant} ${onDark ? "calligraphy--on-dark" : ""} ${className}`}
    >
      <motion.div style={{ y, opacity: reveal }} className="calligraphy" />
    </div>
  );
}
