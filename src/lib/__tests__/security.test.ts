import { describe, expect, it } from "vitest";
import { checkSlidingWindow } from "@/lib/rate-limit";
import {
  escapeHtml,
  isValidRequestStatus,
  isValidTestType,
  sanitizeFileName,
  sanitizeMessageBody,
  validateAttachmentMeta,
  validateBusinessName,
  validatePhoneWhatsapp,
  validateWebsiteUrl,
} from "@/lib/validation";

describe("validateWebsiteUrl", () => {
  it("accepts and normalizes valid public https/http URLs", () => {
    expect(validateWebsiteUrl("https://kaverihandlooms.in/checkout")).toEqual({
      ok: true,
      normalized: "https://kaverihandlooms.in/checkout",
    });
    expect(validateWebsiteUrl("yourshop.co.in")).toEqual({
      ok: true,
      normalized: "https://yourshop.co.in/",
    });
  });

  it("rejects dangerous schemes, credentials, localhost, and private IPs", () => {
    expect(validateWebsiteUrl("javascript:alert(1)").ok).toBe(false);
    expect(validateWebsiteUrl("data:text/html,<script>alert(1)</script>").ok).toBe(false);
    expect(validateWebsiteUrl("http://localhost:3000").ok).toBe(false);
    expect(validateWebsiteUrl("http://127.0.0.1/admin").ok).toBe(false);
    expect(validateWebsiteUrl("http://192.168.1.10").ok).toBe(false);
    expect(validateWebsiteUrl("http://10.0.0.1").ok).toBe(false);
    expect(validateWebsiteUrl("http://169.254.169.254/latest/meta-data").ok).toBe(false);
    expect(validateWebsiteUrl("https://user:pass@example.com").ok).toBe(false);
    expect(validateWebsiteUrl("http://[::1]/").ok).toBe(false);
  });
});

describe("chat escaping & sanitization", () => {
  it("escapes HTML special characters against injection", () => {
    const raw = `<script>alert("xss")</script> & 'test' /`;
    expect(escapeHtml(raw)).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt; &amp; &#39;test&#39; &#x2F;"
    );
  });

  it("strips control characters and enforces length bounds", () => {
    expect(sanitizeMessageBody("  Hello\x00\x07 world \n line 2 ")).toEqual({
      ok: true,
      sanitized: "Hello world \n line 2",
    });
    expect(sanitizeMessageBody("   ").ok).toBe(false);
    expect(sanitizeMessageBody("a".repeat(2001)).ok).toBe(false);
  });
});

describe("attachment validation", () => {
  it("allows PDF, PNG, JPG, JPEG, WEBP up to 10 MB", () => {
    expect(
      validateAttachmentMeta({
        fileName: "Audit Report (Final).pdf",
        mimeType: "application/pdf",
        sizeBytes: 2 * 1024 * 1024,
      })
    ).toEqual({
      ok: true,
      safeName: "Audit_Report_Final_.pdf",
    });
  });

  it("rejects disallowed types, extensions, empty files, and >10 MB", () => {
    expect(
      validateAttachmentMeta({
        fileName: "payload.svg",
        mimeType: "image/svg+xml",
        sizeBytes: 1024,
      }).ok
    ).toBe(false);
    expect(
      validateAttachmentMeta({
        fileName: "script.html",
        mimeType: "text/html",
        sizeBytes: 1024,
      }).ok
    ).toBe(false);
    expect(
      validateAttachmentMeta({
        fileName: "huge.pdf",
        mimeType: "application/pdf",
        sizeBytes: 10 * 1024 * 1024 + 1,
      }).ok
    ).toBe(false);
  });

  it("sanitizes path traversal in file names", () => {
    expect(sanitizeFileName("../../etc/passwd.png")).toBe("passwd.png");
  });
});

describe("rate limiting sliding window", () => {
  it("blocks requests exceeding the limit within window and resets after expiry", () => {
    let timestamps: number[] = [];
    const windowMs = 60_000;
    const limit = 3;

    for (let i = 0; i < 3; i++) {
      const res = checkSlidingWindow(timestamps, 10_000 + i * 1000, windowMs, limit);
      expect(res.allowed).toBe(true);
      timestamps = res.nextTimestamps;
    }

    const blocked = checkSlidingWindow(timestamps, 15_000, windowMs, limit);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const afterWindow = checkSlidingWindow(timestamps, 75_000, windowMs, limit);
    expect(afterWindow.allowed).toBe(true);
  });
});

describe("business fields validation", () => {
  it("validates business name, phone, test types, and statuses", () => {
    expect(validateBusinessName("  Kaveri   Handlooms  ")).toEqual({
      ok: true,
      normalized: "Kaveri Handlooms",
    });
    expect(validatePhoneWhatsapp("+91 98450 11223").ok).toBe(true);
    expect(validatePhoneWhatsapp("123").ok).toBe(false);
    expect(isValidTestType("checkout_payment")).toBe(true);
    expect(isValidTestType("port_scan")).toBe(false);
    expect(isValidRequestStatus("report_ready")).toBe(true);
    expect(isValidRequestStatus("hacked")).toBe(false);
  });
});
