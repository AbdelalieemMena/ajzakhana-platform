import React from "react";

// One chip renderer for every surface that shows a room's specialization.
export function RoomLabelChips({ labels, tone = "light" }: { labels: readonly string[]; tone?: "light" | "dark" }) {
  if (!labels.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {labels.map((label) => (
        <span
          key={label}
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
            tone === "dark" ? "bg-white/15 text-[#fff3e5]" : "bg-[#9b7b3d]/15 text-[#5b334f]"
          }`}
        >
          {label}
        </span>
      ))}
    </div>
  );
}
