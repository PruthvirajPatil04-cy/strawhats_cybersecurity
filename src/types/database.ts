export type UserRole = "client" | "admin";

export type RequestStatus =
  | "new"
  | "in_review"
  | "testing"
  | "report_ready"
  | "fixing"
  | "done";

export type TestType =
  | "checkout_payment"
  | "booking_form"
  | "enquiry_form"
  | "overall_check"
  | "security_check";

export const REQUEST_STATUS_ORDER: RequestStatus[] = [
  "new",
  "in_review",
  "testing",
  "report_ready",
  "fixing",
  "done",
];

export const REQUEST_STATUS_META: Record<
  RequestStatus,
  { label: string; description: string; tone: "neutral" | "accent" | "warn" | "pass" }
> = {
  new: {
    label: "New",
    description: "We received your request and will review your details shortly.",
    tone: "accent",
  },
  in_review: {
    label: "In review",
    description: "We are confirming the test scope and permission with you.",
    tone: "neutral",
  },
  testing: {
    label: "Testing",
    description: "We are testing your flow across real phones and browsers.",
    tone: "warn",
  },
  report_ready: {
    label: "Report ready",
    description: "Your plain-language report and screenshots are ready to download.",
    tone: "pass",
  },
  fixing: {
    label: "Fixing",
    description: "We are helping you or your developer fix the issues found.",
    tone: "accent",
  },
  done: {
    label: "Done",
    description: "Fixes are re-tested and verified.",
    tone: "pass",
  },
};

export const TEST_TYPE_LABELS: Record<TestType, string> = {
  checkout_payment: "Checkout or payment",
  booking_form: "Booking form",
  enquiry_form: "Enquiry form",
  overall_check: "Overall check",
  security_check: "Security check",
};

export interface ProfileRow {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  provider: string;
  created_at: string;
  updated_at: string;
}

export interface ClientRequestRow {
  id: string;
  client_id: string;
  business_name: string;
  website_url: string;
  test_type: TestType;
  notes: string | null;
  phone_whatsapp: string;
  permission_confirmed: boolean;
  status: RequestStatus;
  client_last_read_at: string;
  created_at: string;
  updated_at: string;
}

export interface AdminRequestRow extends ClientRequestRow {
  internal_notes: string;
  admin_last_read_at: string | null;
  profiles?: Pick<ProfileRow, "id" | "name" | "email" | "avatar_url" | "provider"> | null;
  unread_client_messages?: number;
}

export interface MessageRow {
  id: string;
  request_id: string | null;
  client_id: string;
  sender_id: string;
  sender_role: UserRole;
  body: string;
  read_by_admin: boolean;
  read_by_client: boolean;
  created_at: string;
}

export interface AttachmentRow {
  id: string;
  request_id: string;
  uploader_id: string;
  uploader_role: UserRole;
  file_name: string;
  file_path: string;
  mime_type: string;
  size_bytes: number;
  is_report: boolean;
  created_at: string;
}

export const REQUEST_CLIENT_COLUMNS =
  "id, client_id, business_name, website_url, test_type, notes, phone_whatsapp, permission_confirmed, status, client_last_read_at, created_at, updated_at";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const ALLOWED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg", ".webp"] as const;

export const RATE_LIMITS = {
  REQUESTS_PER_HOUR: 5,
  MESSAGES_PER_MINUTE: 20,
} as const;
