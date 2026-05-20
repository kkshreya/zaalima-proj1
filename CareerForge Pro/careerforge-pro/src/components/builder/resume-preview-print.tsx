import type { Resume } from "@/lib/resume";

function nonEmpty(value: string) {
  return value.trim().length > 0;
}

export function ResumePreviewPrint({ resume }: { resume: Resume }) {
  const p = resume.personal;

  // This is used server-side for HTML rendering.
  return (
    <div>
      <style>{`
        html, body { font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; }
        body { margin: 0; }
        .no-print { display: none !important; }
        .page { padding: 24px 28px; color: #18181b; }
        .h1 { font-size: 20px; font-weight: 700; margin: 0; }
        .meta { margin-top: 8px; font-size: 12px; color: #52525b; display: flex; flex-wrap: wrap; gap: 12px; }
        .section { margin-top: 18px; }
        .sectionTitle { font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #3f3f46; }
        .p { margin-top: 8px; font-size: 12.5px; line-height: 1.4; color: #27272a; }
        .entry { margin-top: 10px; break-inside: avoid; page-break-inside: avoid; }
        .row { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
        .title { font-weight: 600; color: #18181b; font-size: 12.5px; }
        .muted { color: #52525b; font-weight: 500; }
        .date { color: #52525b; font-size: 11.5px; white-space: nowrap; }
        ul { margin: 8px 0 0; padding-left: 18px; }
        li { margin: 4px 0; font-size: 12.5px; line-height: 1.4; }
        @media print {
          html, body { font-size: 11pt; line-height: 1.4; }
        }
      `}</style>

      <div className="page">
        <div style={{ borderBottom: "1px solid #e4e4e7", paddingBottom: 12 }}>
          <h1 className="h1">{p.name}</h1>
          <div className="meta">
            {nonEmpty(p.email) && <span>{p.email}</span>}
            {nonEmpty(p.phone) && <span>{p.phone}</span>}
            {nonEmpty(p.location) && <span>{p.location}</span>}
            {nonEmpty(p.linkedin) && <span>{p.linkedin}</span>}
            {nonEmpty(p.portfolio) && <span>{p.portfolio}</span>}
          </div>
        </div>

        {nonEmpty(resume.summary) && (
          <div className="section">
            <div className="sectionTitle">Summary</div>
            <div className="p">{resume.summary}</div>
          </div>
        )}

        {resume.experience.length > 0 && (
          <div className="section">
            <div className="sectionTitle">Experience</div>
            {resume.experience.map((e, idx) => (
              <div className="entry" key={idx}>
                <div className="row">
                  <div className="title">
                    {e.title || "Title"} <span className="muted">— {e.company || "Company"}</span>
                  </div>
                  <div className="date">
                    {e.startDate || "Start"} — {e.current ? "Present" : e.endDate || "End"}
                  </div>
                </div>
                {e.bullets.filter(nonEmpty).length > 0 && (
                  <ul>
                    {e.bullets.filter(nonEmpty).slice(0, 10).map((b, bi) => (
                      <li key={bi}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {resume.projects.length > 0 && (
          <div className="section">
            <div className="sectionTitle">Projects</div>
            {resume.projects.map((pr, idx) => (
              <div className="entry" key={idx}>
                <div className="row">
                  <div className="title">{pr.name || "Project"}</div>
                  {pr.url?.trim() ? <div className="date">{pr.url}</div> : <div />}
                </div>
                {nonEmpty(pr.description) && <div className="p">{pr.description}</div>}
                {pr.techStack.filter(nonEmpty).length > 0 && (
                  <div className="p" style={{ marginTop: 4, fontSize: 11.5, color: "#52525b" }}>
                    Tech: {pr.techStack.filter(nonEmpty).slice(0, 14).join(", ")}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {resume.skills.length > 0 && (
          <div className="section">
            <div className="sectionTitle">Skills</div>
            {resume.skills.map((sg, idx) => (
              <div className="p" key={idx} style={{ marginTop: 6 }}>
                <span style={{ fontWeight: 600, color: "#18181b" }}>{sg.category || "Category"}:</span>{" "}
                {sg.items.filter(nonEmpty).join(", ")}
              </div>
            ))}
          </div>
        )}

        {resume.education.length > 0 && (
          <div className="section">
            <div className="sectionTitle">Education</div>
            {resume.education.map((ed, idx) => (
              <div className="entry" key={idx}>
                <div className="row">
                  <div className="title">{ed.institution || "Institution"}</div>
                  <div className="date">{ed.graduationYear || "Year"}</div>
                </div>
                <div className="p">
                  {(ed.degree || "Degree") + (ed.field ? `, ${ed.field}` : "")}
                  {ed.gpa?.trim() ? ` • GPA ${ed.gpa}` : ""}
                </div>
              </div>
            ))}
          </div>
        )}

        {resume.certifications.length > 0 && (
          <div className="section">
            <div className="sectionTitle">Certifications</div>
            <ul>
              {resume.certifications.map((c, idx) => (
                <li key={idx}>
                  <span style={{ fontWeight: 600 }}>{c.name || "Name"}</span> — {c.issuer || "Issuer"} (
                  {c.date || "Date"})
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

