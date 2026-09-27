import React from "react";
import { Calligraphy } from "@/components/Calligraphy";
import { FloatingTools } from "@/components/FloatingTools";

// The landing page's identity behind every dashboard page: a tinted head band
// that ends in the footer's arc, the calligraphy framing its empty side, and
// a light sprinkle of desk tools. It sits behind the page content (z -1), so
// pages keep their own layout and nothing here takes a click.
export function AppBackdrop() {
  return (
    <div aria-hidden className="app-backdrop">
      <Calligraphy variant="header" drift={16} />
      <FloatingTools layout="app" />
      <svg className="arc-band__edge arc-band__edge--bottom" viewBox="0 0 1440 90" preserveAspectRatio="none">
        <path d="M0 0H1440V12C1080 86 360 86 0 12Z" />
      </svg>
    </div>
  );
}
