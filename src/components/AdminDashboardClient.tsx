"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, Lock, MessageSquare, Search, X } from "lucide-react";
import { RealtimeChat } from "@/components/RealtimeChat";
import { RequestAttachments } from "@/components/RequestAttachments";
import { StatusBadge } from "@/components/StatusBadge";
import { createClient } from "@/lib/supabase/client";
import {
  REQUEST_STATUS_META,
  REQUEST_STATUS_ORDER,
  TEST_TYPE_LABELS,
  type AdminRequestRow,
  type AttachmentRow,
  type MessageRow,
  type ProfileRow,
  type RequestStatus,
  type TestType,
} from "@/types/database";

export interface AdminGeneralThread {
  client: Pick<ProfileRow, "id" | "name" | "email" | "avatar_url" | "provider">;
  messages: MessageRow[];
  unreadCount: number;
  lastMessageAt: string;
}

interface ToastItem {
  id: string;
  title: string;
  subtitle: string;
  requestId?: string | null;
  clientId?: string;
}

interface AdminDashboardClientProps {
  adminUserId: string;
  initialRequests: AdminRequestRow[];
  initialGeneralThreads: AdminGeneralThread[];
}

export function AdminDashboardClient({
  adminUserId,
  initialRequests,
  initialGeneralThreads,
}: AdminDashboardClientProps) {
  const [tab, setTab] = useState<"requests" | "general">("requests");
  const [requests, setRequests] = useState<AdminRequestRow[]>(initialRequests);
  const [generalThreads, setGeneralThreads] =
    useState<AdminGeneralThread[]>(initialGeneralThreads);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | RequestStatus>("all");
  const [testTypeFilter, setTestTypeFilter] = useState<"all" | TestType>("all");

  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    initialRequests[0]?.id ?? null
  );
  const [selectedMessages, setSelectedMessages] = useState<MessageRow[]>([]);
  const [selectedAttachments, setSelectedAttachments] = useState<AttachmentRow[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [internalNotesDraft, setInternalNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSavedLabel, setNotesSavedLabel] = useState<string | null>(null);
  const [savingStatusId, setSavingStatusId] = useState<string | null>(null);

  const [selectedGeneralClientId, setSelectedGeneralClientId] = useState<string | null>(
    initialGeneralThreads[0]?.client.id ?? null
  );

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const selectedRequest = useMemo(
    () => requests.find((r) => r.id === selectedRequestId) ?? null,
    [requests, selectedRequestId]
  );

  const selectedGeneralThread = useMemo(
    () =>
      generalThreads.find((t) => t.client.id === selectedGeneralClientId) ?? null,
    [generalThreads, selectedGeneralClientId]
  );

  const totalUnreadRequests = useMemo(
    () =>
      requests.filter(
        (r) => !r.admin_last_read_at || (r.unread_client_messages ?? 0) > 0
      ).length,
    [requests]
  );

  const totalUnreadGeneral = useMemo(
    () => generalThreads.reduce((sum, t) => sum + t.unreadCount, 0),
    [generalThreads]
  );

  function pushToast(toast: Omit<ToastItem, "id">) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 7000);
  }

  // Load selected request detail (messages, attachments, mark read)
  useEffect(() => {
    if (!selectedRequestId || tab !== "requests") return;
    let cancelled = false;

    async function loadDetail() {
      setDetailLoading(true);
      try {
        const res = await fetch(`/api/admin/requests/${selectedRequestId}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          request: AdminRequestRow;
          messages: MessageRow[];
          attachments: AttachmentRow[];
        };
        if (cancelled) return;

        setSelectedMessages(data.messages);
        setSelectedAttachments(data.attachments);
        setInternalNotesDraft(data.request.internal_notes ?? "");
        setNotesSavedLabel(null);

        // Mark request and messages read by admin
        await fetch(`/api/admin/requests/${selectedRequestId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ markRead: true }),
        });
        await fetch("/api/messages", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId: selectedRequestId }),
        });

        setRequests((prev) =>
          prev.map((r) =>
            r.id === selectedRequestId
              ? {
                  ...r,
                  admin_last_read_at: new Date().toISOString(),
                  unread_client_messages: 0,
                }
              : r
          )
        );
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    }

    void loadDetail();
    return () => {
      cancelled = true;
    };
  }, [selectedRequestId, tab]);

  // Realtime subscriptions for new requests & new client messages
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("admin-realtime-feed")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "request_live_updates" },
        async (payload: {
          new: {
            request_id: string;
            client_id: string;
            business_name: string;
            test_type: TestType;
            status: RequestStatus;
            created_at: string;
            updated_at: string;
          };
        }) => {
          const incoming = payload.new;
          let fullRow: AdminRequestRow | null = null;

          try {
            const res = await fetch(`/api/admin/requests/${incoming.request_id}`);
            if (res.ok) {
              const detail = (await res.json()) as { request: AdminRequestRow };
              fullRow = { ...detail.request, unread_client_messages: 0 };
            }
          } catch {
            // fallback handled below if transient error
          }

          if (!fullRow) return;

          setRequests((prev) => {
            if (prev.some((r) => r.id === fullRow!.id)) return prev;
            return [fullRow!, ...prev];
          });

          pushToast({
            title: "New test request arrived",
            subtitle: `${fullRow.business_name} · ${TEST_TYPE_LABELS[fullRow.test_type]}`,
            requestId: fullRow.id,
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "request_live_updates" },
        (payload: {
          new: {
            request_id: string;
            status: RequestStatus;
            updated_at: string;
          };
        }) => {
          const updated = payload.new;
          setRequests((prev) =>
            prev.map((r) =>
              r.id === updated.request_id
                ? { ...r, status: updated.status, updated_at: updated.updated_at }
                : r
            )
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        async (payload: { new: MessageRow }) => {
          const msg = payload.new;
          if (msg.sender_role !== "client") return;

          if (msg.request_id) {
            setRequests((prev) =>
              prev.map((r) => {
                if (r.id !== msg.request_id) return r;
                const isViewing = tab === "requests" && selectedRequestId === r.id;
                return {
                  ...r,
                  unread_client_messages: isViewing
                    ? 0
                    : (r.unread_client_messages ?? 0) + 1,
                };
              })
            );

            pushToast({
              title: "New client message",
              subtitle: msg.body.slice(0, 80),
              requestId: msg.request_id,
            });
          } else {
            // Refresh general threads list cleanly
            try {
              const res = await fetch("/api/admin/general-chats");
              if (res.ok) {
                const data = (await res.json()) as {
                  threads: AdminGeneralThread[];
                };
                setGeneralThreads(data.threads);
              }
            } catch {
              // ignore transient error
            }

            pushToast({
              title: "New Talk-to-us message",
              subtitle: msg.body.slice(0, 80),
              requestId: null,
              clientId: msg.client_id,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tab, selectedRequestId]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (testTypeFilter !== "all" && r.test_type !== testTypeFilter) return false;
      if (!q) return true;
      return (
        r.business_name.toLowerCase().includes(q) ||
        r.website_url.toLowerCase().includes(q) ||
        r.phone_whatsapp.toLowerCase().includes(q) ||
        (r.profiles?.name ?? "").toLowerCase().includes(q) ||
        (r.profiles?.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [requests, search, statusFilter, testTypeFilter]);

  async function handleStatusChange(requestId: string, nextStatus: RequestStatus) {
    setSavingStatusId(requestId);
    try {
      const res = await fetch(`/api/admin/requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setRequests((prev) =>
          prev.map((r) => (r.id === requestId ? { ...r, status: nextStatus } : r))
        );
      }
    } finally {
      setSavingStatusId(null);
    }
  }

  async function handleSaveInternalNotes() {
    if (!selectedRequest) return;
    setSavingNotes(true);
    setNotesSavedLabel(null);
    try {
      const res = await fetch(`/api/admin/requests/${selectedRequest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ internalNotes: internalNotesDraft }),
      });
      if (res.ok) {
        setRequests((prev) =>
          prev.map((r) =>
            r.id === selectedRequest.id
              ? { ...r, internal_notes: internalNotesDraft }
              : r
          )
        );
        setNotesSavedLabel("Saved");
      }
    } finally {
      setSavingNotes(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Realtime Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-[360px] w-full pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto card p-4 border-2 border-[var(--accent)] shadow-lg flex items-start gap-3"
            >
              <Bell className="w-5 h-5 text-[var(--accent)] flex-none mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[14.5px]">{t.title}</div>
                <div className="text-[13.5px] text-[var(--muted)] truncate">
                  {t.subtitle}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (t.requestId) {
                      setTab("requests");
                      setSelectedRequestId(t.requestId);
                    } else if (t.clientId) {
                      setTab("general");
                      setSelectedGeneralClientId(t.clientId);
                    }
                    setToasts((prev) => prev.filter((item) => item.id !== t.id));
                  }}
                  className="mt-1.5 text-[13px] font-semibold text-[var(--accent)] bg-transparent border-0 p-0 cursor-pointer underline"
                >
                  Open now
                </button>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() =>
                  setToasts((prev) => prev.filter((item) => item.id !== t.id))
                }
                className="text-[var(--muted)] hover:text-[var(--ink)] bg-transparent border-0 p-0.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Top Tabs + Live Unread Badges */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-1">
            Admin panel
          </p>
          <h1 className="text-[clamp(26px,3.8vw,36px)] font-extrabold tracking-[-0.02em]">
            Requests &amp; Client Chats
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("requests")}
            className={tab === "requests" ? "btn !py-2 !px-4" : "btn-alt !py-2 !px-4"}
          >
            <span>Test requests ({requests.length})</span>
            {totalUnreadRequests > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[12px] font-bold bg-[var(--fail)] text-white">
                {totalUnreadRequests} unread
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab("general")}
            className={tab === "general" ? "btn !py-2 !px-4" : "btn-alt !py-2 !px-4"}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Talk to us ({generalThreads.length})</span>
            {totalUnreadGeneral > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[12px] font-bold bg-[var(--fail)] text-white">
                {totalUnreadGeneral}
              </span>
            )}
          </button>
        </div>
      </div>

      {tab === "requests" ? (
        <div className="space-y-6">
          {/* Search & Filters */}
          <div className="card p-4 grid grid-cols-1 sm:grid-cols-[1.4fr_0.8fr_0.8fr] gap-3">
            <label className="relative block">
              <span className="sr-only">Search requests</span>
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search business, URL, client, or phone..."
                className="field !pl-9 !py-2.5 text-[15px]"
              />
            </label>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | RequestStatus)}
              className="field !py-2.5 text-[15px]"
            >
              <option value="all">All statuses</option>
              {REQUEST_STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {REQUEST_STATUS_META[s].label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by test type"
              value={testTypeFilter}
              onChange={(e) => setTestTypeFilter(e.target.value as "all" | TestType)}
              className="field !py-2.5 text-[15px]"
            >
              <option value="all">All test types</option>
              {(Object.entries(TEST_TYPE_LABELS) as [TestType, string][]).map(
                ([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                )
              )}
            </select>
          </div>

          {/* Requests Table */}
          <div className="card overflow-x-auto">
            <table className="w-full text-left border-collapse text-[14.5px]">
              <thead>
                <tr className="border-b border-[var(--line)] text-[var(--muted)] text-[13px]">
                  <th className="py-3 px-4 font-semibold">Business &amp; Site</th>
                  <th className="py-3 px-4 font-semibold">Client</th>
                  <th className="py-3 px-4 font-semibold">Test Type</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Unread</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 px-4 text-center text-[var(--muted)]"
                    >
                      No matching requests found.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((req) => {
                    const isNewUnread = !req.admin_last_read_at;
                    const unreadMsgs = req.unread_client_messages ?? 0;
                    const isSelected = req.id === selectedRequestId;

                    return (
                      <tr
                        key={req.id}
                        className={
                          isSelected
                            ? "bg-[var(--accent)]/8"
                            : "hover:bg-[var(--bg)]/60"
                        }
                      >
                        <td className="py-3 px-4 align-top">
                          <div className="font-bold text-[var(--ink)]">
                            {req.business_name}
                          </div>
                          <div className="text-[13px] text-[var(--muted)] break-all max-w-[240px]">
                            {req.website_url}
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div>{req.profiles?.name || "Client"}</div>
                          <div className="text-[12.5px] text-[var(--muted)]">
                            {req.phone_whatsapp}
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top">
                          {TEST_TYPE_LABELS[req.test_type]}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <select
                            aria-label={`Change status for ${req.business_name}`}
                            value={req.status}
                            disabled={savingStatusId === req.id}
                            onChange={(e) =>
                              void handleStatusChange(
                                req.id,
                                e.target.value as RequestStatus
                              )
                            }
                            className="field !py-1.5 !px-2.5 text-[13.5px] min-w-[130px]"
                          >
                            {REQUEST_STATUS_ORDER.map((s) => (
                              <option key={s} value={s}>
                                {REQUEST_STATUS_META[s].label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="flex flex-wrap gap-1.5">
                            {isNewUnread && (
                              <span className="px-2 py-0.5 rounded-full text-[11.5px] font-bold bg-[var(--fail)] text-white">
                                New
                              </span>
                            )}
                            {unreadMsgs > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[11.5px] font-bold bg-[var(--accent)] text-[var(--accent-ink)]">
                                {unreadMsgs} msg
                              </span>
                            )}
                            {!isNewUnread && unreadMsgs === 0 && (
                              <span className="text-[var(--muted)] text-[13px]">
                                —
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top">
                          <button
                            type="button"
                            onClick={() => setSelectedRequestId(req.id)}
                            className={
                              isSelected
                                ? "btn !py-1.5 !px-3 !text-[13.5px]"
                                : "btn-alt !py-1.5 !px-3 !text-[13.5px]"
                            }
                          >
                            {isSelected ? "Open" : "Manage"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Selected Request Detail Workspace */}
          {selectedRequest && (
            <section className="space-y-5 pt-2">
              <div className="card p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 mb-1">
                      <h2 className="text-[24px] font-extrabold">
                        {selectedRequest.business_name}
                      </h2>
                      <StatusBadge status={selectedRequest.status} />
                    </div>
                    <p className="text-[14.5px] text-[var(--muted)] m-0 break-all">
                      {selectedRequest.website_url} · Submitted{" "}
                      {new Date(selectedRequest.created_at).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] text-[var(--muted)]">
                      Status:
                    </span>
                    <select
                      value={selectedRequest.status}
                      disabled={savingStatusId === selectedRequest.id}
                      onChange={(e) =>
                        void handleStatusChange(
                          selectedRequest.id,
                          e.target.value as RequestStatus
                        )
                      }
                      className="field !py-2 !px-3 text-[14.5px] min-w-[155px]"
                    >
                      {REQUEST_STATUS_ORDER.map((s) => (
                        <option key={s} value={s}>
                          {REQUEST_STATUS_META[s].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-4 border-t border-[var(--line)] text-[14.5px] m-0">
                  <div>
                    <dt className="text-[var(--muted)]">Client</dt>
                    <dd className="font-semibold m-0 mt-0.5">
                      {selectedRequest.profiles?.name || "Client"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">Email &amp; provider</dt>
                    <dd className="font-semibold m-0 mt-0.5 break-all">
                      {selectedRequest.profiles?.email || "—"} (
                      {selectedRequest.profiles?.provider || "oauth"})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">Phone / WhatsApp</dt>
                    <dd className="font-semibold m-0 mt-0.5">
                      {selectedRequest.phone_whatsapp}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">Owner permission</dt>
                    <dd className="font-semibold text-[var(--pass)] m-0 mt-0.5">
                      {selectedRequest.permission_confirmed
                        ? "Confirmed by client"
                        : "Not confirmed"}
                    </dd>
                  </div>
                </dl>

                {selectedRequest.notes && (
                  <div className="pt-4 border-t border-[var(--line)]">
                    <div className="text-[13px] text-[var(--muted)] mb-1">
                      Client notes
                    </div>
                    <p className="text-[15px] m-0 whitespace-pre-wrap break-words">
                      {selectedRequest.notes}
                    </p>
                  </div>
                )}

                {/* Internal Admin-Only Notes */}
                <div className="pt-4 border-t border-[var(--line)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="internal-notes"
                      className="inline-flex items-center gap-1.5 font-bold text-[15px]"
                    >
                      <Lock className="w-4 h-4 text-[var(--warn)]" />
                      <span>Internal notes (admin-only — never visible to clients)</span>
                    </label>
                    {notesSavedLabel && (
                      <span className="text-[13px] font-semibold text-[var(--pass)]">
                        {notesSavedLabel}
                      </span>
                    )}
                  </div>
                  <textarea
                    id="internal-notes"
                    rows={3}
                    maxLength={5000}
                    value={internalNotesDraft}
                    onChange={(e) => setInternalNotesDraft(e.target.value)}
                    placeholder="Track test observations, devices used, developer follow-ups..."
                    className="field text-[15px]"
                  />
                  <div>
                    <button
                      type="button"
                      disabled={savingNotes}
                      onClick={handleSaveInternalNotes}
                      className="btn-alt !py-2 !px-4 !text-[14px]"
                    >
                      {savingNotes ? "Saving..." : "Save internal notes"}
                    </button>
                  </div>
                </div>
              </div>

              {detailLoading ? (
                <div className="card p-8 text-center text-[var(--muted)]">
                  Loading chat and attachments...
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
                  <RealtimeChat
                    key={`req-chat-${selectedRequest.id}`}
                    initialMessages={selectedMessages}
                    currentUserId={adminUserId}
                    currentRole="admin"
                    clientId={selectedRequest.client_id}
                    requestId={selectedRequest.id}
                    counterpartName={selectedRequest.profiles?.name || "Client"}
                    emptyPrompt="No messages on this request yet. Send a confirmation message to the client."
                  />

                  <RequestAttachments
                    key={`req-att-${selectedRequest.id}`}
                    requestId={selectedRequest.id}
                    initialAttachments={selectedAttachments}
                    currentRole="admin"
                  />
                </div>
              )}
            </section>
          )}
        </div>
      ) : (
        /* General "Talk to us" Chats Tab */
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6 items-start">
          <div className="card overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--line)] font-bold text-[15px]">
              Pre-request conversations
            </div>
            {generalThreads.length === 0 ? (
              <p className="p-5 text-[14.5px] text-[var(--muted)] m-0">
                No &ldquo;Talk to us&rdquo; messages yet.
              </p>
            ) : (
              <ul className="list-none m-0 p-0 divide-y divide-[var(--line)]">
                {generalThreads.map((t) => {
                  const active = t.client.id === selectedGeneralClientId;
                  return (
                    <li key={t.client.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGeneralClientId(t.client.id);
                          setGeneralThreads((prev) =>
                            prev.map((item) =>
                              item.client.id === t.client.id
                                ? { ...item, unreadCount: 0 }
                                : item
                            )
                          );
                        }}
                        className={`w-full text-left p-4 border-0 cursor-pointer flex items-start justify-between gap-2 ${
                          active
                            ? "bg-[var(--accent)]/10"
                            : "bg-transparent hover:bg-[var(--bg)]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[15px] text-[var(--ink)] truncate">
                            {t.client.name || "Client"}
                          </div>
                          <div className="text-[12.5px] text-[var(--muted)] truncate">
                            {t.client.email}
                          </div>
                        </div>
                        {t.unreadCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11.5px] font-bold bg-[var(--fail)] text-white flex-none">
                            {t.unreadCount}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div>
            {selectedGeneralThread ? (
              <RealtimeChat
                key={`gen-chat-${selectedGeneralThread.client.id}`}
                initialMessages={selectedGeneralThread.messages}
                currentUserId={adminUserId}
                currentRole="admin"
                clientId={selectedGeneralThread.client.id}
                requestId={null}
                counterpartName={selectedGeneralThread.client.name || "Client"}
              />
            ) : (
              <div className="card p-10 text-center text-[var(--muted)]">
                Select a conversation on the left to reply.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
