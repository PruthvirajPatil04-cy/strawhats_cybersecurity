"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileText, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { validateAttachmentMeta } from "@/lib/validation";
import type { AttachmentRow, UserRole } from "@/types/database";

interface RequestAttachmentsProps {
  requestId: string;
  initialAttachments: AttachmentRow[];
  currentRole: UserRole;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function RequestAttachments({
  requestId,
  initialAttachments,
  currentRole,
}: RequestAttachmentsProps) {
  const [attachments, setAttachments] = useState<AttachmentRow[]>(initialAttachments);
  const [uploading, setUploading] = useState(false);
  const [markAsReport, setMarkAsReport] = useState(currentRole === "admin");
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`attachments-${requestId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "attachments",
          filter: `request_id=eq.${requestId}`,
        },
        (payload: { new: AttachmentRow }) => {
          setAttachments((prev) => {
            if (prev.some((a) => a.id === payload.new.id)) return prev;
            return [payload.new, ...prev];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [requestId]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    const check = validateAttachmentMeta({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    });
    if (!check.ok) {
      setError(check.error || "Invalid file.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setUploading(true);
    try {
      const prepRes = await fetch("/api/attachments/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          isReport: currentRole === "admin" && markAsReport,
        }),
      });

      const prepData = (await prepRes.json()) as {
        token?: string;
        path?: string;
        safeName?: string;
        error?: string;
      };

      if (!prepRes.ok || !prepData.token || !prepData.path) {
        setError(prepData.error || "Could not prepare upload.");
        return;
      }

      const supabase = createClient();
      const { error: uploadErr } = await supabase.storage
        .from("request-files")
        .uploadToSignedUrl(prepData.path, prepData.token, file, {
          contentType: file.type,
        });

      if (uploadErr) {
        setError(uploadErr.message || "Storage upload failed.");
        return;
      }

      const saveRes = await fetch("/api/attachments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          filePath: prepData.path,
          fileName: prepData.safeName || file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          isReport: currentRole === "admin" && markAsReport,
        }),
      });

      const saveData = (await saveRes.json()) as {
        attachment?: AttachmentRow;
        error?: string;
      };

      if (!saveRes.ok || !saveData.attachment) {
        setError(saveData.error || "Could not save file record.");
        return;
      }

      setAttachments((prev) => {
        if (prev.some((a) => a.id === saveData.attachment!.id)) return prev;
        return [saveData.attachment!, ...prev];
      });
    } catch {
      setError("Network error while uploading file.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[17px] font-bold">
            {currentRole === "admin" ? "Files & report PDFs" : "Screenshots & reports"}
          </h3>
          <p className="text-[13px] text-[var(--muted)] m-0">
            PDF, PNG, JPG, or WEBP up to 10 MB.
          </p>
        </div>

        <label className="btn-alt !py-2 !px-3.5 !text-[14px] cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>{uploading ? "Uploading..." : "Upload file"}</span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
            disabled={uploading}
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
      </div>

      {currentRole === "admin" && (
        <label className="flex items-center gap-2 text-[14px] text-[var(--muted)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={markAsReport}
            onChange={(e) => setMarkAsReport(e.target.checked)}
            className="w-4 h-4 accent-[var(--accent)]"
          />
          <span>Mark next upload as official Test Report</span>
        </label>
      )}

      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg border border-[var(--fail)]/40 bg-[var(--fail)]/10 text-[var(--fail)] text-[14px]"
        >
          {error}
        </div>
      )}

      {attachments.length === 0 ? (
        <p className="text-[14.5px] text-[var(--muted)] m-0 py-2">
          No files attached yet.
        </p>
      ) : (
        <ul className="list-none m-0 p-0 divide-y divide-[var(--line)]">
          {attachments.map((att) => (
            <li
              key={att.id}
              className="py-3 flex items-center justify-between gap-3 text-[14.5px]"
            >
              <div className="min-w-0 flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-[var(--muted)] flex-none" />
                <div className="min-w-0">
                  <div className="font-medium truncate text-[var(--ink)]">
                    {att.file_name}
                  </div>
                  <div className="text-[12.5px] text-[var(--muted)] flex flex-wrap items-center gap-2">
                    <span>{formatBytes(att.size_bytes)}</span>
                    <span>·</span>
                    <span>
                      {att.uploader_role === "admin" ? "Strawhats team" : "Client"}
                    </span>
                    {att.is_report && (
                      <span className="px-2 py-0.5 rounded-full text-[11.5px] font-semibold border border-[var(--pass)]/40 bg-[var(--pass)]/10 text-[var(--pass)]">
                        Report
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <a
                href={`/api/attachments/${att.id}/download`}
                className="btn-alt !py-1.5 !px-3 !text-[13.5px] flex-none"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
