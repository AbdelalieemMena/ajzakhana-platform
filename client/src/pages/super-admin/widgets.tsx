import React, { type ReactNode } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { StatusPill } from "@/components/ui/surface";

export function AdminCard({
  children,
  className = "",
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={`flex h-full flex-col rounded-2xl border border-[#371931]/8 bg-white shadow-[0_8px_24px_rgba(55,25,49,.04)] ${padded ? "p-5" : ""} ${className}`}>
      {children}
    </section>
  );
}

export function SectionTitle({ kicker, title, action }: { kicker?: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        {kicker ? <p className="section-kicker text-xs font-bold tracking-wide text-[#9b7b3d]">{kicker}</p> : null}
        <h2 className="mt-1 font-display text-2xl text-[#371931]">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/**
 * The operator panel's badge, now a thin wrapper over the shared StatusPill so
 * there is one badge in the app rather than two that drift.
 *
 * The palette it carried was measured and one tone failed: #B86A1E on #FFF1DE
 * is 3.69:1 — and that was the "قيد المراجعة" pill on the payments queue, the
 * badge an operator looks at more than any other. The shared tones sit between
 * 5.29 and 8.44 on this panel's white cards, and carry dark variants the old
 * map did not have.
 */
export function StatusBadge({ label, tone }: { label: string; tone: "success" | "warning" | "danger" | "info" | "neutral" }) {
  return <StatusPill tone={tone}>{label}</StatusPill>;
}

export function KpiCard({
  label,
  value,
  change,
  compare,
  icon,
}: {
  label: string;
  value: string;
  change?: number;
  compare: string;
  icon: ReactNode;
}) {
  const up = (change ?? 0) >= 0;
  return (
    <AdminCard className="min-h-[158px] justify-between">
      <div className="flex items-start justify-between">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F3EEF1] text-[#371931]">{icon}</span>
        {typeof change === "number" ? (
          <span className={`inline-flex items-center gap-1 text-xs font-bold ${up ? "text-[#2F6B4F]" : "text-[#A33B45]"}`}>
            {up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {up ? "+" : ""}{change}%
          </span>
        ) : null}
      </div>
      <div>
        <p className="text-xs font-bold text-[#705466]">{label}</p>
        <p className="mt-1 font-display text-3xl leading-none text-[#371931]">{value}</p>
        <p className="mt-2 text-[11px] leading-5 text-[#705466]">{compare}</p>
      </div>
    </AdminCard>
  );
}

export function InitialsAvatar({ name }: { name?: string | null }) {
  const letter = (name?.trim()[0] || "أ").toUpperCase();
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#ead9dd] text-xs font-bold text-[#371931]">
      {letter}
    </span>
  );
}

export function MiniBars({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex h-10 items-end gap-1">
      {values.map((value, index) => (
        <span key={index} className="w-1.5 rounded-t bg-[#371931]/70" style={{ height: `${Math.max(12, (value / max) * 100)}%` }} />
      ))}
    </div>
  );
}

export type EmptyStateProps = { title: string; text: string };

export function EmptyState({ title, text }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-[#371931]/15 bg-[#FAF7F8] px-6 py-10 text-center">
      <p className="font-display text-xl text-[#371931]">{title}</p>
      <p className="mt-2 text-sm text-[#705466]">{text}</p>
    </div>
  );
}

export function LoadingGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="h-32 animate-pulse rounded-2xl bg-[#EDE6EA]" />
      ))}
    </div>
  );
}

export function AdminTable({
  headers,
  rows,
  empty,
  rowClassName,
}: {
  headers: string[];
  rows: ReactNode[][];
  empty?: string;
  /** Per-row classes, for cases like the amber expiry warning on subscriptions. */
  rowClassName?: (index: number) => string;
}) {
  if (!rows.length) return <EmptyState title="لا بيانات في هذا النطاق" text={empty ?? "غيّر المرشح أو أضف سجلًا جديدًا."} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-right text-sm">
        <thead>
          <tr className="border-b border-[#371931]/8 text-[11px] text-[#705466]">
            {headers.map((header) => (
              <th key={header} className="px-3 py-3 font-bold">{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className={`border-b border-[#371931]/6 last:border-0 ${rowClassName?.(index) ?? ""}`}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-3 py-3 align-middle text-[#371931]">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-xs font-bold text-[#705466]">
      {label}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export const fieldClass =
  "w-full rounded-xl border border-[#371931]/10 bg-[#FAF7F8] px-3 py-2.5 text-sm text-[#371931] outline-none focus:border-[#371931]/30";

export const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#371931] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#5b334f]";

export const ghostBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#371931]/12 bg-white px-3 py-2 text-sm font-bold text-[#371931] hover:bg-[#FAF7F8]";
