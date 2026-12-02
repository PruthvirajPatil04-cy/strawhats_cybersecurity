import { Check } from "lucide-react";
import {
  REQUEST_STATUS_META,
  REQUEST_STATUS_ORDER,
  type RequestStatus,
} from "@/types/database";

export function StatusTimeline({ status }: { status: RequestStatus }) {
  const activeIdx = REQUEST_STATUS_ORDER.indexOf(status);

  return (
    <div className="card p-5">
      <h2 className="text-[17px] font-bold mb-4">Request progress</h2>
      <ol className="list-none m-0 p-0 grid grid-cols-2 sm:grid-cols-6 gap-3">
        {REQUEST_STATUS_ORDER.map((step, idx) => {
          const isCompleted = idx < activeIdx || status === "done";
          const isCurrent = idx === activeIdx && status !== "done";
          const meta = REQUEST_STATUS_META[step];

          return (
            <li
              key={step}
              className={`rounded-lg border p-3 ${
                isCurrent
                  ? "border-[var(--accent)] bg-[var(--accent)]/8"
                  : isCompleted
                    ? "border-[var(--pass)]/40 bg-[var(--pass)]/8"
                    : "border-[var(--line)] bg-[var(--bg)] opacity-75"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`w-5 h-5 rounded-full text-[11.5px] font-bold inline-flex items-center justify-center ${
                    isCompleted
                      ? "bg-[var(--pass)] text-white"
                      : isCurrent
                        ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "bg-[var(--line)] text-[var(--muted)]"
                  }`}
                >
                  {isCompleted ? <Check className="w-3 h-3" /> : idx + 1}
                </span>
                <span className="font-semibold text-[13.5px]">{meta.label}</span>
              </div>
              <p className="text-[12px] text-[var(--muted)] m-0 leading-snug">
                {isCurrent ? meta.description : isCompleted ? "Completed" : "Upcoming"}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
