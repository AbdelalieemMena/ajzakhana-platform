// Friendly mascot empty state component used across core student surfaces.
import React from "react";
import { brandMascot } from "@/lib/brandAssets";

export function MascotEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      dir="rtl"
      className="flex flex-col items-center justify-center rounded-[2rem] border border-dashed border-[#371931]/18 bg-white/40 px-6 py-10 text-center dark:border-white/15 dark:bg-white/[.04]"
    >
      <div className="relative mb-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 rounded-full bg-[radial-gradient(circle,rgba(139,194,186,.26)_0%,transparent_72%)] blur-lg"
        />
        <picture className="relative block">
          <source srcSet={brandMascot.webp} type="image/webp" />
          <img
            src={brandMascot.png}
            alt="رفيق أجزخانة"
            className="tour-mascot-float h-24 w-24 object-contain"
            width={96}
            height={96}
          />
        </picture>
      </div>
      <h3 className="font-display text-2xl text-[#371931] dark:text-[#fff3e5]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-7 text-[#705466] dark:text-[#ead9dd]">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
