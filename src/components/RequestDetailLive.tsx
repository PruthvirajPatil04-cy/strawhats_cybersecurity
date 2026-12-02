"use client";

import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { StatusTimeline } from "@/components/StatusTimeline";
import { createClient } from "@/lib/supabase/client";
import {
  TEST_TYPE_LABELS,
  type ClientRequestRow,
  type RequestStatus,
} from "@/types/database";

export function RequestDetailLive({
  initialRequest,
}: {
  initialRequest: ClientRequestRow;
}) {
  const [status, setStatus] = useState<RequestStatus>(initialRequest.status);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`req-status-${initialRequest.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "request_live_updates",
          filter: `request_id=eq.${initialRequest.id}`,
        },
        (payload: { new: { status?: RequestStatus } }) => {
          if (payload.new?.status) {
            setStatus(payload.new.status);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [initialRequest.id]);

  return (
    <div className="space-y-5">
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h1 className="text-[clamp(24px,3.5vw,34px)] font-extrabold tracking-[-0.02em] mb-1">
              {initialRequest.business_name}
            </h1>
            <p className="text-[15px] text-[var(--muted)] m-0 break-all">
              {initialRequest.website_url}
            </p>
          </div>
          <StatusBadge status={status} />
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[var(--line)] text-[14.5px] m-0">
          <div>
            <dt className="text-[var(--muted)]">What to test</dt>
            <dd className="font-semibold m-0 mt-0.5">
              {TEST_TYPE_LABELS[initialRequest.test_type]}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--muted)]">Phone / WhatsApp</dt>
            <dd className="font-semibold m-0 mt-0.5">
              {initialRequest.phone_whatsapp}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--muted)]">Submitted</dt>
            <dd className="font-semibold m-0 mt-0.5">
              {new Date(initialRequest.created_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </dd>
          </div>
        </dl>

        {initialRequest.notes && (
          <div className="mt-4 pt-4 border-t border-[var(--line)]">
            <div className="text-[13px] text-[var(--muted)] mb-1">Your notes</div>
            <p className="text-[15px] m-0 whitespace-pre-wrap break-words">
              {initialRequest.notes}
            </p>
          </div>
        )}
      </div>

      <StatusTimeline status={status} />
    </div>
  );
}
