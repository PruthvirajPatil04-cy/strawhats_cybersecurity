import { describe, expect, it } from "vitest";
import {
  hasVerifiedUserEmail,
  isVerifiedConfiguredAdmin,
  resolveEffectiveRole,
} from "@/lib/admin-policy";
import { checkSlidingWindow } from "@/lib/rate-limit";
import {
  escapeHtml,
  getSafeNextPath,
  isAdminRoutePath,
  isSafeAttachmentPathForRequest,
  isValidRequestStatus,
  isValidTestType,
  isValidUuid,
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

describe("admin role resolution & unverified email defense", () => {
  const adminEmail = "owner@strawhatscyber.in";

  it("blocks admin elevation when OAuth email matching ADMIN_EMAIL is unverified", () => {
    const unverifiedUser = {
      id: "11111111-1111-1111-1111-111111111111",
      email: adminEmail,
      email_confirmed_at: null,
    };
    expect(hasVerifiedUserEmail(unverifiedUser)).toBe(false);
    expect(isVerifiedConfiguredAdmin(unverifiedUser, adminEmail)).toBe(false);
    expect(
      resolveEffectiveRole({
        user: unverifiedUser,
        configuredAdminEmail: adminEmail,
        hasAdminRow: true,
      })
    ).toBe("client");

    const metadataUnverified = {
      id: "11111111-1111-1111-1111-111111111111",
      email: adminEmail,
      email_confirmed_at: "2026-01-01T00:00:00Z",
      user_metadata: { email_verified: false },
    };
    expect(
      resolveEffectiveRole({
        user: metadataUnverified,
        configuredAdminEmail: adminEmail,
        hasAdminRow: false,
      })
    ).toBe("client");
  });

  it("ignores stale admins table rows when ADMIN_EMAIL is configured to another email", () => {
    const staleOldAdmin = {
      id: "22222222-2222-2222-2222-222222222222",
      email: "old-admin@example.com",
      email_confirmed_at: "2026-01-01T00:00:00Z",
    };
    expect(
      resolveEffectiveRole({
        user: staleOldAdmin,
        configuredAdminEmail: adminEmail,
        hasAdminRow: true,
      })
    ).toBe("client");
  });

  it("grants admin only to a verified user matching ADMIN_EMAIL", () => {
    const verifiedAdmin = {
      id: "33333333-3333-3333-3333-333333333333",
      email: "Owner@StrawhatsCyber.IN",
      email_confirmed_at: "2026-01-01T00:00:00Z",
    };
    expect(
      resolveEffectiveRole({
        user: verifiedAdmin,
        configuredAdminEmail: adminEmail,
        hasAdminRow: false,
      })
    ).toBe("admin");
  });
});

describe("OAuth open-redirect & attachment path isolation", () => {
  it("rejects protocol-relative, backslash, and control-character open redirects", () => {
    expect(getSafeNextPath("/dashboard")).toBe("/dashboard");
    expect(getSafeNextPath("/requests/new?step=1")).toBe("/requests/new?step=1");
    expect(getSafeNextPath("//evil.com")).toBeNull();
    expect(getSafeNextPath("/\\evil.com")).toBeNull();
    expect(getSafeNextPath("/\t/evil.com")).toBeNull();
    expect(getSafeNextPath("https://evil.com")).toBeNull();
    expect(getSafeNextPath(" /dashboard")).toBeNull();

    expect(isAdminRoutePath("/admin")).toBe(true);
    expect(isAdminRoutePath("/admin/settings?x=1")).toBe(true);
    expect(isAdminRoutePath("/dashboard")).toBe(false);
  });

  it("enforces strict tenant/request prefix for attachment storage paths", () => {
    const clientA = "11111111-1111-1111-1111-111111111111";
    const clientB = "22222222-2222-2222-2222-222222222222";
    const reqA = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const reqB = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";

    expect(
      isSafeAttachmentPathForRequest({
        filePath: `${clientA}/${reqA}/1234-screenshot.png`,
        clientId: clientA,
        requestId: reqA,
      })
    ).toBe(true);

    // Cross-client IDOR attempt pointing at victim folder
    expect(
      isSafeAttachmentPathForRequest({
        filePath: `${clientB}/${reqB}/secret-report.pdf`,
        clientId: clientA,
        requestId: reqA,
      })
    ).toBe(false);

    // Traversal / nested segment / invalid UUID
    expect(
      isSafeAttachmentPathForRequest({
        filePath: `${clientA}/${reqA}/../../${clientB}/${reqB}/secret.pdf`,
        clientId: clientA,
        requestId: reqA,
      })
    ).toBe(false);
    expect(
      isSafeAttachmentPathForRequest({
        filePath: `${clientA}/${reqA}/sub/file.pdf`,
        clientId: clientA,
        requestId: reqA,
      })
    ).toBe(false);
    expect(isValidUuid(clientA)).toBe(true);
    expect(isValidUuid("not-a-uuid")).toBe(false);
  });
});
