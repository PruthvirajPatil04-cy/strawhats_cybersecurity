"use client";

import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { MessageRow, UserRole } from "@/types/database";

interface RealtimeChatProps {
  initialMessages: MessageRow[];
  currentUserId: string;
  currentRole: UserRole;
  clientId: string;
  requestId: string | null;
  counterpartName?: string;
  emptyPrompt?: string;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function RealtimeChat({
  initialMessages,
  currentUserId,
  currentRole,
  clientId,
  requestId,
  counterpartName,
  emptyPrompt = "No messages yet. Say hello and let us know how we can help.",
}: RealtimeChatProps) {
  const [messages, setMessages] = useState<MessageRow[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Mark incoming messages from the other party as read on mount / thread switch
    fetch("/api/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, clientId }),
    }).catch(() => {});
  }, [requestId, clientId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length]);

  useEffect(() => {
    const supabase = createClient();
    const channelName = requestId
      ? `chat-req-${requestId}`
      : `chat-general-${clientId}`;

    const filter = requestId
      ? `request_id=eq.${requestId}`
      : `client_id=eq.${clientId}`;

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter,
        },
        (payload: { new: MessageRow }) => {
          const incoming = payload.new;
          if (requestId === null && incoming.request_id !== null) return;
          if (requestId !== null && incoming.request_id !== requestId) return;

          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, incoming];
          });

          if (incoming.sender_role !== currentRole) {
            fetch("/api/messages", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ requestId, clientId }),
            }).catch(() => {});
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [requestId, clientId, currentRole]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    setError(null);
    setSending(true);

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          clientId,
          body: trimmed,
        }),
      });

      const data = (await res.json()) as { message?: MessageRow; error?: string };
      if (!res.ok || !data.message) {
        setError(data.error || "Could not send message.");
        return;
      }

      setDraft("");
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.message!.id)) return prev;
        return [...prev, data.message!];
      });
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="card flex flex-col h-[460px]">
      <div className="px-5 py-3.5 border-b border-[var(--line)] flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[17px] font-bold">
            {currentRole === "admin"
              ? `Chat with ${counterpartName || "Client"}`
              : "Chat with Strawhats team"}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0">
            Messages update live in real time.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--pass)]">
          <span className="w-2 h-2 rounded-full bg-[var(--pass)]" />
          Live
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <p className="text-[15px] text-[var(--muted)] text-center py-10 m-0">
            {emptyPrompt}
          </p>
        ) : (
          messages.map((msg) => {
            const isMine =
              msg.sender_id === currentUserId || msg.sender_role === currentRole;
            const senderLabel =
              msg.sender_role === "admin"
                ? currentRole === "admin"
                  ? "You (Admin)"
                  : "Strawhats Team"
                : currentRole === "client"
                  ? "You"
                  : counterpartName || "Client";

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
              >
                <div className="text-[12px] text-[var(--muted)] mb-1 px-1">
                  <strong className="font-semibold text-[var(--ink)]">
                    {senderLabel}
                  </strong>{" "}
                  · {formatTime(msg.created_at)}
                </div>
                <div
                  className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-[15px] whitespace-pre-wrap break-words ${
                    isMine
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
                  }`}
                >
                  {msg.body}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="p-3.5 border-t border-[var(--line)] space-y-2"
      >
        {error && (
          <p role="alert" className="text-[13.5px] text-[var(--fail)] m-0">
            {error}
          </p>
        )}
        <div className="flex gap-2 items-end">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSend(e);
              }
            }}
            rows={2}
            maxLength={2000}
            placeholder="Write a message... (Press Enter to send, Shift+Enter for new line)"
            className="field !py-2.5 resize-none text-[15px]"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="btn !px-4 !py-3 flex-none"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{sending ? "Sending" : "Send"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
