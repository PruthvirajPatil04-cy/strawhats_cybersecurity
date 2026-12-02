"use client";

import { useEffect, useRef, useState } from "react";

interface CyberRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

export function CyberReveal({
  children,
  className = "",
  delayMs = 0,
}: CyberRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={visible ? "true" : "false"}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`cyber-reveal ${className}`}
    >
      {children}
    </div>
  );
}
