"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Terminal } from "lucide-react";

interface ScenarioCheck {
  code: string;
  status: "PASS" | "FAIL" | "WARN";
  label: string;
  detail: string;
}

interface AuditScenario {
  id: string;
  tabLabel: string;
  targetTitle: string;
  deviceMatrix: string;
  summary: string;
  checks: ScenarioCheck[];
}

const SCENARIOS: AuditScenario[] = [
  {
    id: "shop",
    tabLabel: "Shop · UPI",
    targetTitle: "kaverihandlooms.in — Checkout & UPI flow",
    deviceMatrix: "2 browsers · 3 Android phones",
    summary: "2 failed · 1 slow · 2 passed · Fix list included",
    checks: [
      {
        code: "CHK-01",
        status: "PASS",
        label: "Catalog search & filters",
        detail: "Instant results",
      },
      {
        code: "CHK-02",
        status: "PASS",
        label: "Add to cart & coupon calc",
        detail: "Verified",
      },
      {
        code: "CHK-03",
        status: "FAIL",
        label: "UPI payment triggers blank screen on Android",
        detail: "Critical",
      },
      {
        code: "CHK-04",
        status: "WARN",
        label: "Home page takes 7.1s on 4G mobile data",
        detail: "Latency",
      },
      {
        code: "CHK-05",
        status: "FAIL",
        label: "Order confirmation email never dispatches",
        detail: "Broken SMTP",
      },
    ],
  },
  {
    id: "clinic",
    tabLabel: "Clinic · Booking",
    targetTitle: "arogyadental.in — Patient booking & HTTPS",
    deviceMatrix: "Desktop Chrome · iOS & Android",
    summary: "1 failed · 1 warning · 3 passed · Actionable report",
    checks: [
      {
        code: "SEC-01",
        status: "PASS",
        label: "TLS certificate & HTTPS redirect",
        detail: "TLS 1.3",
      },
      {
        code: "FRM-02",
        status: "FAIL",
        label: "Booking date picker freezes on Safari mobile",
        detail: "Critical",
      },
      {
        code: "SEC-03",
        status: "WARN",
        label: "Missing rate limit on enquiry submission",
        detail: "Spam risk",
      },
      {
        code: "UX-04",
        status: "PASS",
        label: "WhatsApp appointment button deep-link",
        detail: "Verified",
      },
      {
        code: "MAP-05",
        status: "PASS",
        label: "Click-to-call & Google Maps pin",
        detail: "Verified",
      },
    ],
  },
  {
    id: "coaching",
    tabLabel: "Institute · Auth",
    targetTitle: "vidyapath.edu.in — Fee portal & student login",
    deviceMatrix: "Chrome · Edge · Budget Android",
    summary: "2 failed · 1 warning · 2 passed · Security hardened",
    checks: [
      {
        code: "AUTH-01",
        status: "FAIL",
        label: "Password reset token stays valid after reuse",
        detail: "Security",
      },
      {
        code: "HDR-02",
        status: "WARN",
        label: "Missing Content-Security-Policy & X-Frame headers",
        detail: "Hardening",
      },
      {
        code: "PAY-03",
        status: "FAIL",
        label: "Receipt PDF download returns 404 on mobile",
        detail: "Critical",
      },
      {
        code: "FRM-04",
        status: "PASS",
        label: "Demo-class enquiry validation",
        detail: "Clean",
      },
      {
        code: "TLS-05",
        status: "PASS",
        label: "Student session cookies set HttpOnly",
        detail: "Verified",
      },
    ],
  },
];

const STATUS_BADGE: Record<ScenarioCheck["status"], string> = {
  PASS: "border-[var(--pass)]/40 bg-[var(--pass)]/12 text-[var(--pass)]",
  WARN: "border-[var(--warn)]/40 bg-[var(--warn)]/12 text-[var(--warn)]",
  FAIL: "border-[var(--fail)]/40 bg-[var(--fail)]/12 text-[var(--fail)]",
};

export function CyberHeroTerminal() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SCENARIOS.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [paused]);

  const active = SCENARIOS[activeIndex];

  return (
    <div
      className="cyber-card overflow-hidden shadow-sm"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Interactive example audit console"
    >
      {/* Sweeping vertical cyber laser scanline */}
      <div className="cyber-scanline" aria-hidden="true" />

      {/* Terminal Chrome Bar */}
      <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--bg)]/75 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-4 h-4 text-[var(--accent)] flex-none" />
          <span className="font-mono-tech text-[12px] font-semibold tracking-[0.04em] text-[var(--ink)] truncate">
            STRAWHATS // SAMPLE AUDIT CONSOLE
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11.5px] font-mono-tech font-semibold text-[var(--pass)] flex-none">
          <span className="cyber-beacon bg-[var(--pass)] text-[var(--pass)]" />
          <span>DEMO</span>
        </div>
      </div>

      {/* Scenario Switcher Tabs */}
      <div className="px-4 py-2.5 border-b border-[var(--line)] flex flex-wrap items-center gap-1.5 bg-[var(--surface)]">
        {SCENARIOS.map((sc, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
                setPaused(true);
              }}
              className={`px-2.5 py-1 rounded-md text-[12px] font-mono-tech font-medium transition-colors cursor-pointer border ${
                isSelected
                  ? "bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)]"
                  : "bg-transparent text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)] hover:border-[var(--ink)]/40"
              }`}
            >
              {sc.tabLabel}
            </button>
          );
        })}
      </div>

      {/* Console Body */}
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3.5">
          <div>
            <h2 className="text-[16.5px] font-bold m-0">{active.targetTitle}</h2>
            <p className="font-mono-tech text-[12px] text-[var(--muted)] m-0 mt-0.5">
              MATRIX: {active.deviceMatrix}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono-tech text-[var(--accent)] px-2 py-0.5 rounded border border-[var(--accent)]/30 bg-[var(--accent)]/8">
            <ShieldCheck className="w-3.5 h-3.5" />
            OWNER APPROVED
          </span>
        </div>

        <ul key={active.id} className="list-none m-0 p-0 divide-y divide-[var(--line)]">
          {active.checks.map((check, i) => (
            <li
              key={check.code}
              style={{ animationDelay: `${i * 75}ms` }}
              className="cyber-row-in py-2.5 flex items-center justify-between gap-3 text-[14px]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`font-mono-tech text-[11px] font-bold px-2 py-0.5 rounded border flex-none ${STATUS_BADGE[check.status]}`}
                >
                  [{check.status}]
                </span>
                <span className="text-[var(--ink)] truncate sm:whitespace-normal">
                  {check.label}
                </span>
              </div>
              <span className="hidden sm:inline font-mono-tech text-[11.5px] text-[var(--muted)] flex-none">
                {check.detail}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-3.5 pt-3 border-t-[1.5px] border-[var(--ink)] flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-[14px] text-[var(--ink)]">
            {active.summary}
          </span>
          <span className="font-mono-tech text-[11px] text-[var(--muted)]">
            SIMULATED PREVIEW · NO AUTO-SCAN
          </span>
        </div>
      </div>
    </div>
  );
}
