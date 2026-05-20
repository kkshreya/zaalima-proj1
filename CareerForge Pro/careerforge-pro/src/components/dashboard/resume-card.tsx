"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ResumeCardData = {
  id: string;
  title: string;
  template: string;
  targetJobTitle: string | null;
  targetCompany: string | null;
  atsScoreSnapshot: number | null;
  updatedAtLabel: string;
  latestPdfUrl: string | null;
};

function scoreColor(score: number) {
  if (score < 50) return "bg-red-100 text-red-800 border-red-200";
  if (score < 75) return "bg-amber-100 text-amber-900 border-amber-200";
  return "bg-emerald-100 text-emerald-900 border-emerald-200";
}

export function ResumeCard({
  resume,
  blurred,
  isFreeUser,
}: {
  resume: ResumeCardData;
  blurred: boolean;
  isFreeUser: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(resume.title);
  const [saving, setSaving] = useState(false);

  async function saveTitle() {
    setSaving(true);
    try {
      await fetch(`/api/resumes/${resume.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title }),
      });
    } finally {
      setSaving(false);
      setEditing(false);
    }
  }

  async function duplicate() {
    await fetch(`/api/resumes/${resume.id}/duplicate`, { method: "POST" });
    window.location.reload();
  }

  async function del() {
    if (!confirm("Delete this resume?")) return;
    await fetch(`/api/resumes/${resume.id}`, { method: "DELETE" });
    window.location.reload();
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border bg-white p-5">
      <div className={blurred ? "pointer-events-none select-none blur-[3px]" : ""}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {editing ? (
              <div className="flex gap-2">
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
                <Button onClick={saveTitle} disabled={saving}>
                  Save
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="w-full text-left"
              >
                <div className="truncate text-base font-semibold text-zinc-900">
                  {resume.title}
                </div>
              </button>
            )}

            <div className="mt-1 text-xs text-zinc-500">
              Edited {resume.updatedAtLabel}
            </div>

            <div className="mt-3 flex flex-col gap-1 text-sm text-zinc-700">
              <div className="truncate">
                <span className="font-medium">Target:</span>{" "}
                {resume.targetJobTitle?.trim() ? resume.targetJobTitle : "—"}
              </div>
              <div className="truncate">
                <span className="font-medium">Company:</span>{" "}
                {resume.targetCompany?.trim() ? resume.targetCompany : "—"}
              </div>
            </div>
          </div>

          <div
            className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
              resume.atsScoreSnapshot === null
                ? "bg-zinc-100 text-zinc-700 border-zinc-200"
                : scoreColor(resume.atsScoreSnapshot)
            }`}
          >
            ATS {resume.atsScoreSnapshot ?? "—"}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={`/builder?resumeId=${resume.id}`}>Edit</Link>
          </Button>

          <Button
            variant="outline"
            onClick={() => {
              if (resume.latestPdfUrl) window.open(resume.latestPdfUrl, "_blank");
            }}
            disabled={!resume.latestPdfUrl}
          >
            Download PDF
          </Button>

          <Button variant="outline" onClick={duplicate}>
            Duplicate
          </Button>

          <Button variant="outline" onClick={del}>
            Delete
          </Button>
        </div>
      </div>

      {blurred && isFreeUser ? (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70 p-5">
          <div className="rounded-xl border bg-white p-4 text-center shadow-sm">
            <div className="text-sm font-semibold text-zinc-900">
              Upgrade to Pro
            </div>
            <div className="mt-1 text-xs text-zinc-600">
              Free plan shows 1 resume. Unlock unlimited resumes + templates.
            </div>
            <div className="mt-3">
              <Button asChild>
                <Link href="/pricing">View pricing</Link>
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

