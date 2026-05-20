"use client";

import type { Resume } from "@/lib/resume";
import { forwardRef } from "react";

function nonEmpty(value: string) {
  return value.trim().length > 0;
}

export const ResumePreview = forwardRef<HTMLDivElement, { resume: Resume }>(
  ({ resume }, ref) => {
    const p = resume.personal;

    return (
      <div ref={ref} id="resume-preview-output" className="h-full overflow-auto bg-white">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          html, body { font-size: 11pt; line-height: 1.4; }
          .print-entry { break-inside: avoid; page-break-inside: avoid; }
        }
      `}</style>
      <div className="mx-auto w-full max-w-[820px] px-8 py-10 text-zinc-900">
        <header className="border-b pb-4">
          <h2 className="text-2xl font-semibold tracking-tight">{p.name}</h2>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-600">
            {nonEmpty(p.email) && <span>{p.email}</span>}
            {nonEmpty(p.phone) && <span>{p.phone}</span>}
            {nonEmpty(p.location) && <span>{p.location}</span>}
            {nonEmpty(p.linkedin) && <span>{p.linkedin}</span>}
            {nonEmpty(p.portfolio) && <span>{p.portfolio}</span>}
          </div>
        </header>

        {nonEmpty(resume.summary) && (
          <section className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
              Summary
            </h3>
            <p className="mt-2 text-sm leading-6 text-zinc-800">
              {resume.summary}
            </p>
          </section>
        )}

        {resume.experience.length > 0 && (
          <section className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
              Experience
            </h3>
            <div className="mt-2 flex flex-col gap-4">
              {resume.experience.map((e, idx) => (
                <div key={idx} className="text-sm print-entry">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-medium text-zinc-900">
                        {e.title || "Title"}{" "}
                        <span className="text-zinc-600">
                          — {e.company || "Company"}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-xs text-zinc-600">
                      {e.startDate || "Start"} —{" "}
                      {e.current ? "Present" : e.endDate || "End"}
                    </div>
                  </div>
                  {e.bullets.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-zinc-800">
                      {e.bullets
                        .filter(nonEmpty)
                        .slice(0, 8)
                        .map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {resume.projects.length > 0 && (
          <section className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
              Projects
            </h3>
            <div className="mt-2 flex flex-col gap-3 text-sm">
              {resume.projects.map((pr, idx) => (
                <div key={idx}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="font-medium">{pr.name || "Project"}</div>
                    {pr.url?.trim() ? (
                      <div className="text-xs text-zinc-600">{pr.url}</div>
                    ) : null}
                  </div>
                  <div className="mt-1 text-sm leading-6 text-zinc-800">
                    {pr.description}
                  </div>
                  {pr.techStack.length > 0 && (
                    <div className="mt-1 text-xs text-zinc-600">
                      Tech:{" "}
                      {pr.techStack
                        .filter(nonEmpty)
                        .slice(0, 12)
                        .join(", ")}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {resume.skills.length > 0 && (
          <section className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
              Skills
            </h3>
            <div className="mt-2 space-y-2 text-sm">
              {resume.skills.map((sg, idx) => (
                <div key={idx} className="leading-6">
                  <span className="font-medium text-zinc-900">
                    {sg.category || "Category"}:
                  </span>{" "}
                  <span className="text-zinc-800">
                    {sg.items.filter(nonEmpty).join(", ")}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {resume.education.length > 0 && (
          <section className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
              Education
            </h3>
            <div className="mt-2 space-y-3 text-sm">
              {resume.education.map((ed, idx) => (
                <div key={idx} className="flex justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-medium text-zinc-900">
                      {ed.institution || "Institution"}
                    </div>
                    <div className="text-zinc-800">
                      {(ed.degree || "Degree") +
                        (ed.field ? `, ${ed.field}` : "")}
                      {ed.gpa?.trim() ? ` • GPA ${ed.gpa}` : ""}
                    </div>
                  </div>
                  <div className="shrink-0 text-xs text-zinc-600">
                    {ed.graduationYear || "Year"}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {resume.certifications.length > 0 && (
          <section className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
              Certifications
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-zinc-800">
              {resume.certifications.map((c, idx) => (
                <li key={idx}>
                  <span className="font-medium">{c.name || "Name"}</span> —{" "}
                  {c.issuer || "Issuer"} ({c.date || "Date"})
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
    );
  }
);
