"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TEST_TYPE_LABELS, type TestType } from "@/types/database";

export function NewRequestForm() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [testType, setTestType] = useState<TestType>("checkout_payment");
  const [phoneWhatsapp, setPhoneWhatsapp] = useState("");
  const [notes, setNotes] = useState("");
  const [permissionConfirmed, setPermissionConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          websiteUrl,
          testType,
          phoneWhatsapp,
          notes,
          permissionConfirmed,
        }),
      });

      const data = (await res.json()) as {
        request?: { id: string };
        error?: string;
      };

      if (!res.ok || !data.request) {
        setError(data.error || "Could not submit request.");
        setSubmitting(false);
        return;
      }

      router.push(`/requests/${data.request.id}`);
      router.refresh();
    } catch {
      setError("Network error while submitting request.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-5 max-w-[620px]">
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-lg border border-[var(--fail)]/40 bg-[var(--fail)]/10 text-[var(--fail)] text-[14.5px]"
        >
          {error}
        </div>
      )}

      <label className="grid gap-1.5 font-semibold text-[15px]">
        <span>Business name</span>
        <input
          type="text"
          required
          minLength={2}
          maxLength={160}
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder="e.g. Kaveri Handlooms Bengaluru"
          className="field"
        />
      </label>

      <label className="grid gap-1.5 font-semibold text-[15px]">
        <span>Website URL</span>
        <input
          type="text"
          required
          maxLength={500}
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
          placeholder="https://yourbusiness.in"
          className="field"
        />
        <span className="font-normal text-[13px] text-[var(--muted)]">
          We only record this URL for your request. Our portal never scans or
          automatically visits any website.
        </span>
      </label>

      <label className="grid gap-1.5 font-semibold text-[15px]">
        <span>What should we test?</span>
        <select
          value={testType}
          onChange={(e) => setTestType(e.target.value as TestType)}
          className="field"
        >
          {(Object.entries(TEST_TYPE_LABELS) as [TestType, string][]).map(
            ([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            )
          )}
        </select>
      </label>

      <label className="grid gap-1.5 font-semibold text-[15px]">
        <span>Phone or WhatsApp number</span>
        <input
          type="tel"
          required
          minLength={6}
          maxLength={32}
          value={phoneWhatsapp}
          onChange={(e) => setPhoneWhatsapp(e.target.value)}
          placeholder="+91 98450 12345"
          className="field"
        />
      </label>

      <label className="grid gap-1.5 font-semibold text-[15px]">
        <span>Notes (optional)</span>
        <textarea
          rows={4}
          maxLength={3000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Tell us which phones/browsers your customers use, or any problem you've noticed."
          className="field"
        />
      </label>

      <label className="flex items-start gap-3 p-3.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] cursor-pointer">
        <input
          type="checkbox"
          required
          checked={permissionConfirmed}
          onChange={(e) => setPermissionConfirmed(e.target.checked)}
          className="mt-1 w-4 h-4 accent-[var(--accent)] flex-none"
        />
        <span className="text-[14.5px] font-medium leading-snug">
          I own this website or have permission to have it tested
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" disabled={submitting} className="btn">
          {submitting ? "Sending request..." : "Send test request"}
        </button>
      </div>
    </form>
  );
}
