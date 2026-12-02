"use client";

import { Lock, Radar, ShieldCheck, UserCheck } from "lucide-react";

const METRICS = [
  {
    code: "ROE-01",
    label: "Authorization gate",
    value: "100% Owner-Signed",
    icon: UserCheck,
  },
  {
    code: "SEC-02",
    label: "Automated probes",
    value: "0 Active Scanners",
    icon: ShieldCheck,
  },
  {
    code: "RLS-03",
    label: "Workspace privacy",
    value: "Row-Level Isolated",
    icon: Lock,
  },
  {
    code: "OPS-04",
    label: "Live telemetry",
    value: "Real-Time Portal Chat",
    icon: Radar,
  },
];

export function CyberRadarShield() {
  return (
    <div className="cyber-card p-6 sm:p-8 cyber-grid-bg overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-8 items-center">
        {/* Animated Cyber Radar Graphic */}
        <div className="relative flex items-center justify-center py-4">
          <div className="relative w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center">
            <svg
              viewBox="0 0 220 220"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="cyberRadarGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="cyberSweepBeam" x1="50%" y1="50%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
              </defs>

              <circle cx="110" cy="110" r="96" fill="url(#cyberRadarGlow)" />

              {/* Concentric rings */}
              <circle
                cx="110"
                cy="110"
                r="92"
                fill="none"
                stroke="var(--line)"
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
              <circle
                cx="110"
                cy="110"
                r="64"
                fill="none"
                stroke="var(--line)"
                strokeWidth="1.25"
              />
              <circle
                cx="110"
                cy="110"
                r="36"
                fill="none"
                stroke="var(--accent)"
                strokeOpacity="0.45"
                strokeWidth="1.25"
              />

              {/* Crosshairs */}
              <line
                x1="14"
                y1="110"
                x2="206"
                y2="110"
                stroke="var(--line)"
                strokeWidth="1"
              />
              <line
                x1="110"
                y1="14"
                x2="110"
                y2="206"
                stroke="var(--line)"
                strokeWidth="1"
              />

              {/* Expanding sonar ping ring */}
              <circle
                cx="110"
                cy="110"
                r="68"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.5"
                className="cyber-ping-ring"
              />

              {/* Rotating radar wedge & sweep line */}
              <g className="cyber-radar-sweep">
                <path
                  d="M 110 110 L 110 18 A 92 92 0 0 1 190 64 Z"
                  fill="url(#cyberSweepBeam)"
                  opacity="0.45"
                />
                <line
                  x1="110"
                  y1="110"
                  x2="110"
                  y2="18"
                  stroke="var(--accent)"
                  strokeWidth="2"
                />
              </g>

              {/* Blip indicators */}
              <circle cx="152" cy="70" r="4" fill="var(--pass)" />
              <circle cx="68" cy="140" r="4" fill="var(--accent)" />
              <circle cx="145" cy="156" r="3.5" fill="var(--warn)" />
            </svg>

            {/* Center Shield Core */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-16 h-16 rounded-2xl bg-[var(--surface)] border-[1.5px] border-[var(--accent)] flex flex-col items-center justify-center shadow-md">
                <ShieldCheck className="w-7 h-7 text-[var(--accent)]" />
                <span className="font-mono-tech text-[9.5px] font-bold text-[var(--ink)] mt-0.5">
                  VERIFIED
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Structured Security Telemetry Readouts */}
        <div className="space-y-4">
          <div>
            <div className="inline-flex items-center gap-2 font-mono-tech text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-1.5">
              <span className="cyber-beacon bg-[var(--accent)] text-[var(--accent)]" />
              <span>Human-led · Permission-gated</span>
            </div>
            <h3 className="text-[clamp(22px,3vw,28px)] font-bold tracking-[-0.02em] m-0">
              Enterprise rigor without enterprise bloat
            </h3>
            <p className="text-[var(--muted)] text-[15.5px] mt-2 mb-0">
              Every engagement runs inside a locked client workspace with explicit owner
              consent, manual device verification, and clear fix verification.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {METRICS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.code}
                  className="p-3.5 rounded-lg bg-[var(--surface)] border border-[var(--line)] flex items-start gap-3"
                >
                  <div className="p-2 rounded-md bg-[var(--accent)]/10 text-[var(--accent)] flex-none">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono-tech text-[11px] text-[var(--muted)]">
                      {item.code} · {item.label}
                    </div>
                    <div className="font-semibold text-[14.5px] text-[var(--ink)]">
                      {item.value}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
