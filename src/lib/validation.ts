import {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  REQUEST_STATUS_ORDER,
  TEST_TYPE_LABELS,
  type RequestStatus,
  type TestType,
} from "@/types/database";

const IPV4_PATTERN = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isPrivateOrBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "::" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }

  // Block private IPv6 ranges (ULA fc00::/7, link-local fe80::/10)
  if (host.includes(":")) {
    const normalized = host.toLowerCase();
    if (
      normalized.startsWith("fc") ||
      normalized.startsWith("fd") ||
      normalized.startsWith("fe8") ||
      normalized.startsWith("fe9") ||
      normalized.startsWith("fea") ||
      normalized.startsWith("feb")
    ) {
      return true;
    }
  }

  const ipv4Match = host.match(IPV4_PATTERN);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number);
    if (octets.some((o) => Number.isNaN(o) || o < 0 || o > 255)) {
      return true;
    }
    const [a, b] = octets;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }

  return false;
}

export function validateWebsiteUrl(raw: string): {
  ok: boolean;
  normalized?: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Website URL is required." };
  }
  if (trimmed.length > 500) {
    return { ok: false, error: "Website URL must be under 500 characters." };
  }

  // Allow user to type example.com without scheme and normalize to https://
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z]+:/i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: "Please enter a valid website URL (e.g. https://yourshop.in)." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Only http:// and https:// website URLs are allowed." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: "Website URL must not include login credentials." };
  }

  const hostname = parsed.hostname;
  if (!hostname || !hostname.includes(".")) {
    return { ok: false, error: "Please enter a full domain name (e.g. https://yourshop.in)." };
  }

  const tld = hostname.split(".").pop() ?? "";
  if (!/^[a-z]{2,24}$/i.test(tld)) {
    return { ok: false, error: "Please enter a valid public domain name." };
  }

  if (isPrivateOrBlockedHost(hostname)) {
    return { ok: false, error: "Local or private network addresses are not allowed." };
  }

  return { ok: true, normalized: parsed.toString() };
}

export function validatePhoneWhatsapp(raw: string): {
  ok: boolean;
  normalized?: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (trimmed.length < 6 || trimmed.length > 32) {
    return { ok: false, error: "Enter a valid phone or WhatsApp number (6–32 characters)." };
  }
  if (!/^[0-9+\-\s()]{6,32}$/.test(trimmed)) {
    return {
      ok: false,
      error: "Phone or WhatsApp number can only contain digits, +, spaces, hyphens, or parentheses.",
    };
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    return { ok: false, error: "Please enter between 7 and 15 digits." };
  }
  return { ok: true, normalized: trimmed };
}

export function validateBusinessName(raw: string): {
  ok: boolean;
  normalized?: string;
  error?: string;
} {
  const normalized = raw.trim().replace(/\s+/g, " ");
  if (normalized.length < 2 || normalized.length > 160) {
    return { ok: false, error: "Business name must be between 2 and 160 characters." };
  }
  return { ok: true, normalized };
}

export function isValidTestType(value: string): value is TestType {
  return Object.prototype.hasOwnProperty.call(TEST_TYPE_LABELS, value);
}

export function isValidRequestStatus(value: string): value is RequestStatus {
  return (REQUEST_STATUS_ORDER as readonly string[]).includes(value);
}

export function sanitizeMessageBody(raw: string): {
  ok: boolean;
  sanitized?: string;
  error?: string;
} {
  // Strip ASCII control characters except tab (\x09) and newline (\x0A)
  const cleaned = raw
    .replace(/\r\n/g, "\n")
    .replace(/[\x00-\x08\x0B-\x1F\x7F]/g, "")
    .trim();

  if (!cleaned) {
    return { ok: false, error: "Message cannot be empty." };
  }
  if (cleaned.length > 2000) {
    return { ok: false, error: "Message cannot exceed 2,000 characters." };
  }
  return { ok: true, sanitized: cleaned };
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\//g, "&#x2F;");
}

export function sanitizeFileName(raw: string): string {
  const base = raw.split(/[/\\]/).pop() ?? "file";
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .slice(0, 120);
  return cleaned || "attachment";
}

export function validateAttachmentMeta(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): { ok: boolean; safeName?: string; error?: string } {
  const { fileName, mimeType, sizeBytes } = params;
  const lowerName = fileName.trim().toLowerCase();

  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      ok: false,
      error: "Only PDF, PNG, JPG, JPEG, and WEBP files are allowed.",
    };
  }

  if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(mimeType)) {
    return {
      ok: false,
      error: "Unsupported file type. Allowed: PDF, PNG, JPG, WEBP.",
    };
  }

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { ok: false, error: "File appears to be empty." };
  }

  if (sizeBytes > MAX_FILE_SIZE_BYTES) {
    return { ok: false, error: "File must be 10 MB or smaller." };
  }

  return { ok: true, safeName: sanitizeFileName(fileName) };
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string | null | undefined): boolean {
  if (!value) return false;
  return UUID_PATTERN.test(value.trim());
}

/**
 * Restricts post-login `next` redirect targets to safe same-origin relative paths,
 * rejecting protocol-relative URLs (`//`), backslash tricks (`/\evil.com`), and control characters.
 */
export function getSafeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (/[\x00-\x1f\x7f\\]/.test(raw)) return null;
  if (raw !== raw.trim()) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;

  try {
    const parsed = new URL(raw, "https://strawhats.invalid");
    if (parsed.origin !== "https://strawhats.invalid") {
      return null;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export function isAdminRoutePath(path: string | null | undefined): boolean {
  if (!path) return false;
  const pathname = path.split("?")[0]?.split("#")[0] ?? "";
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export function isSafeAttachmentPathForRequest(params: {
  filePath: string;
  clientId: string;
  requestId: string;
}): boolean {
  const { filePath, clientId, requestId } = params;
  if (!isValidUuid(clientId) || !isValidUuid(requestId)) return false;
  if (/[\x00-\x1f\x7f\\]/.test(filePath) || filePath.includes("..")) return false;

  const prefix = `${clientId}/${requestId}/`;
  if (!filePath.startsWith(prefix)) return false;

  const fileSegment = filePath.slice(prefix.length);
  return fileSegment.length > 0 && !fileSegment.includes("/");
}
