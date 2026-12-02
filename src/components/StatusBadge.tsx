import { REQUEST_STATUS_META, type RequestStatus } from "@/types/database";

export function StatusBadge({ status }: { status: RequestStatus }) {
  const meta = REQUEST_STATUS_META[status];

  const toneClass =
    meta.tone === "pass"
      ? "border-[var(--pass)]/40 bg-[var(--pass)]/10 text-[var(--pass)]"
      : meta.tone === "warn"
        ? "border-[var(--warn)]/40 bg-[var(--warn)]/10 text-[var(--warn)]"
        : meta.tone === "accent"
          ? "border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)]"
          : "border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[13px] font-semibold border ${toneClass}`}
    >
      {meta.label}
    </span>
  );
}
