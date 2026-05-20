"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useResumeStore } from "@/store/useResumeStore";
import { ResumePreview } from "@/components/builder/resume-preview";
import { AtsScoreDisplay } from "@/components/builder/ats-score-display";
import type { Keyword } from "@/lib/ats-score";
import { SparklesIcon, DownloadIcon, Loader2 } from "lucide-react";
import { Packer } from "docx";
import html2pdf from "html2pdf.js";
import { toast } from "@/components/ui/toast";

function FieldLabel({ children }: { children: string }) {
  return <div className="text-xs font-medium text-zinc-700">{children}</div>;
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{children}</div>;
}

export default function BuilderPage() {
  const resume = useResumeStore((s) => s.resume);
  const atsScore = useResumeStore((s) => s.atsScore);
  const ats = useResumeStore((s) => s.ats);
  const jobDescription = useResumeStore((s) => s.jobDescription);
  const keywords = useResumeStore((s) => s.keywords);
  const jdAnalysis = useResumeStore((s) => s.jdAnalysis);
  const coverLetter = useResumeStore((s) => s.coverLetter);

  const updateField = useResumeStore((s) => s.updateField);
  const addItem = useResumeStore((s) => s.addItem);
  const removeItem = useResumeStore((s) => s.removeItem);
  const setJD = useResumeStore((s) => s.setJD);
  const setKeywords = useResumeStore((s) => s.setKeywords);
  const setJdAnalysis = useResumeStore((s) => s.setJdAnalysis);
  const setCoverLetterTone = useResumeStore((s) => s.setCoverLetterTone);
  const setCoverLetterContent = useResumeStore((s) => s.setCoverLetterContent);

  const [analyzing, setAnalyzing] = useState(false);
  const [rewriting, setRewriting] = useState<Record<string, boolean>>({});
  const [coverGenerating, setCoverGenerating] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const [downloadingCoverPdf, setDownloadingCoverPdf] = useState(false);
  const [showAtsDetails, setShowAtsDetails] = useState(false);
  const resumeRef = useRef<HTMLDivElement>(null);

  // JD parsing state
  const parsedJD = useMemo(() => {
    if (!jobDescription.trim()) return null;

    const lines = jobDescription.split('\n').filter(l => l.trim());

    // Extract required skills
    const techSkills = ['javascript', 'typescript', 'react', 'next.js', 'node.js', 'python',
      'java', 'sql', 'nosql', 'mongodb', 'postgresql', 'aws', 'docker', 'kubernetes',
      'git', 'rest', 'graphql', 'css', 'html', 'tailwind', 'vue', 'angular', 'express',
      'prisma', 'redis', 'figma', 'ci/cd', 'agile', 'scrum', 'rust', 'go', 'swift',
      'kotlin', 'ruby', 'php', 'laravel', 'django', 'flask', 'spring', '.net', 'c#',
      'c++', 'linux', 'ubuntu', 'windows', 'macos', 'ios', 'android', 'flutter',
      'react native', 'electron', 'unity', 'unreal', 'tensorflow', 'pytorch', 'pandas',
      'numpy', 'matplotlib', 'jupyter', 'tableau', 'power bi', 'excel', 'sap', 'salesforce'];

    const foundSkills = techSkills.filter(skill =>
      jobDescription.toLowerCase().includes(skill.toLowerCase())
    );

    // Extract experience level
    let experienceLevel = 'Not specified';
    if (/senior|lead|principal|staff/i.test(jobDescription)) experienceLevel = 'Senior';
    else if (/mid.?level|intermediate|3.?5 years|4.?6 years/i.test(jobDescription)) experienceLevel = 'Mid-level';
    else if (/junior|entry.?level|0.?2 years|1.?2 years|fresh/i.test(jobDescription)) experienceLevel = 'Junior';

    // Extract employment type
    let employmentType = 'Not specified';
    if (/full.?time/i.test(jobDescription)) employmentType = 'Full-time';
    if (/part.?time/i.test(jobDescription)) employmentType = 'Part-time';
    if (/contract|freelance/i.test(jobDescription)) employmentType = 'Contract';
    if (/remote/i.test(jobDescription)) employmentType += ' · Remote';
    if (/hybrid/i.test(jobDescription)) employmentType += ' · Hybrid';

    // Extract responsibilities (lines with action verbs)
    const actionVerbs = /^[\s\-•*]*(design|build|develop|create|manage|lead|maintain|implement|work|collaborate|own|drive|write|test|deploy|optimize)/i;
    const responsibilities = lines.filter(l => actionVerbs.test(l)).slice(0, 6);

    return { foundSkills, experienceLevel, employmentType, responsibilities };
  }, [jobDescription]);

  const accordionDefault = useMemo(
    () => ["personal", "summary", "experience"] as const,
    [],
  );

  const scoreBadgeClass =
    atsScore < 50
      ? "bg-red-100 text-red-800 border-red-200"
      : atsScore < 75
        ? "bg-amber-100 text-amber-900 border-amber-200"
        : "bg-emerald-100 text-emerald-900 border-emerald-200";

  async function analyzeJD() {
    setAnalyzing(true);
    try {
      const res = await fetch("/api/analyze-jd", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobDescription }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: "Unknown error" }));
        console.error("JD analysis failed:", errorData);
        return;
      }
      const data = (await res.json()) as {
        keywords: Keyword[];
        requiredYears: number;
        seniorityLevel: string;
        topSkills: string[];
        responsibilities: string[];
        cultureSignals: string[];
        error?: string;
      };
      
      if (data.error) {
        console.error("JD analysis error:", data.error);
        return;
      }

      if (Array.isArray(data.keywords)) setKeywords(data.keywords);
      
      setJdAnalysis({
        requiredYears: data.requiredYears || 0,
        seniorityLevel: data.seniorityLevel || "",
        topSkills: data.topSkills || [],
        responsibilities: data.responsibilities || [],
        cultureSignals: data.cultureSignals || [],
      });
    } finally {
      setAnalyzing(false);
    }
  }

  async function aiRewriteBullet(expIdx: number, bulletIdx: number) {
    const current = resume.experience[expIdx]?.bullets[bulletIdx] ?? "";
    const key = `${expIdx}:${bulletIdx}`;
    setRewriting((m) => ({ ...m, [key]: true }));

    try {
      const res = await fetch("/api/rewrite-bullet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          bullet: current,
          keywords: keywords.map((k) => k.term),
          tone: "balanced",
        }),
      });
      if (!res.ok || !res.body) return;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });

        const nextBullets = [...(resume.experience[expIdx]?.bullets ?? [])];
        nextBullets[bulletIdx] = acc;
        updateField(`experience.${expIdx}.bullets`, nextBullets);
      }
    } finally {
      setRewriting((m) => ({ ...m, [key]: false }));
    }
  }

  async function generateCoverLetter() {
    setCoverGenerating(true);
    setCoverError(null);
    setCoverLetterContent("");

    try {
      const res = await fetch("/api/generate-cover-letter", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          resume,
          jobDescription,
          tone: coverLetter.tone,
        }),
      });

      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setCoverError(data?.error ?? "Failed to generate cover letter");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setCoverLetterContent(acc);
      }
    } catch {
      setCoverError("Network interruption. Please try again.");
    } finally {
      setCoverGenerating(false);
    }
  }

  async function copyCoverLetter() {
    await navigator.clipboard.writeText(coverLetter.content);
  }

  async function downloadCoverLetterDocx() {
    const { Document, Paragraph } = await import("docx");
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: coverLetter.content
            .split("\n")
            .map((line) => new Paragraph({ text: line })),
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cover-letter.docx";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function downloadCoverLetterPdf() {
    setDownloadingCoverPdf(true);

    try {
      const firstName = resume.personal.name.split(" ")[0] || "cover";
      const lastName = resume.personal.name.split(" ").slice(1).join("_") || "";
      const filename = `${firstName}_${lastName}_Cover_Letter.pdf`;

      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();

      // Add cover letter content
      const lines = coverLetter.content.split("\n");
      let yPosition = 20;
      const lineHeight = 7;
      const margin = 20;
      const pageWidth = doc.internal.pageSize.getWidth();
      const maxWidth = pageWidth - margin * 2;

      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");

      for (const line of lines) {
        const wrappedLines = doc.splitTextToSize(line, maxWidth);
        
        for (const wrappedLine of wrappedLines) {
          if (yPosition > 280) {
            doc.addPage();
            yPosition = 20;
          }
          doc.text(wrappedLine, margin, yPosition);
          yPosition += lineHeight;
        }
      }

      doc.save(filename);
    } catch (error) {
      console.error("Cover letter PDF download error:", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setDownloadingCoverPdf(false);
    }
  }

  async function downloadResumePdf() {
    setDownloadingPdf(true);
    try {
      console.log('[PDF DEBUG] Starting PDF download...');

      // Get the resume preview element
      let target = document.getElementById('resume-preview-output');
      console.log('[PDF DEBUG] Element found by ID:', !!target);

      if (!target) {
        // Try fallback selectors
        target = document.querySelector('[data-resume-preview]')
          || document.querySelector('.resume-preview')
          || document.querySelector('.resume-output')
          || document.querySelector('main .preview');
        console.log('[PDF DEBUG] Fallback element found:', !!target);
      }

      if (!target) {
        console.error('[PDF DEBUG] No resume preview element found');
        toast("error", 'Could not find resume preview. Please try again.');
        setDownloadingPdf(false);
        return;
      }

      console.log('[PDF DEBUG] Target element:', target);

      // Dynamic import — MUST be dynamic for Next.js client components
      const html2pdf = (await import('html2pdf.js')).default;
      console.log('[PDF DEBUG] html2pdf loaded:', !!html2pdf);

      const name = resume.personal.name || 'Resume';
      const fileName = name.trim().replace(/\s+/g, '_') + '_Resume.pdf';
      console.log('[PDF DEBUG] Filename:', fileName);

      await html2pdf()
        .set({
          margin: [8, 8, 8, 8],
          filename: fileName,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            logging: false,
            allowTaint: true,
            letterRendering: true,
            scrollX: 0,
            scrollY: 0
          },
          jsPDF: {
            unit: 'mm',
            format: 'a4',
            orientation: 'portrait',
            compress: true
          },
          pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        })
        .from(target)
        .save();

      console.log('[PDF DEBUG] PDF saved successfully');
      toast("success", `"${fileName}" downloaded successfully!`);
    } catch (err) {
      console.error('[PDF DEBUG] PDF download error:', err);
      toast("error", 'PDF generation failed. Please try again.');
    } finally {
      setDownloadingPdf(false);
    }
  }

  async function downloadResumeDocx() {
    setDownloadingDocx(true);

    try {
      const { Document, Paragraph, TextRun, HeadingLevel } = await import("docx");
      
      const firstName = resume.personal.name.split(" ")[0] || "resume";
      const lastName = resume.personal.name.split(" ").slice(1).join("_") || "";
      const filename = `${firstName}_${lastName}_Resume.docx`;

      const children: any[] = [];

      // Header
      children.push(
        new Paragraph({
          text: resume.personal.name,
          heading: HeadingLevel.HEADING_1,
          spacing: { after: 100 },
        })
      );

      // Contact info
      const contactInfo = [
        resume.personal.email,
        resume.personal.phone,
        resume.personal.location,
        resume.personal.linkedin,
        resume.personal.portfolio,
      ].filter(Boolean).join(" | ");
      
      if (contactInfo) {
        children.push(new Paragraph({ text: contactInfo, spacing: { after: 200 } }));
      }

      // Summary
      if (resume.summary.trim()) {
        children.push(
          new Paragraph({
            text: "Summary",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          }),
          new Paragraph({ text: resume.summary, spacing: { after: 200 } })
        );
      }

      // Experience
      if (resume.experience.length > 0) {
        children.push(
          new Paragraph({
            text: "Experience",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          })
        );

        for (const exp of resume.experience) {
          children.push(
            new Paragraph({
              children: [
                new TextRun({ text: exp.title, bold: true }),
                new TextRun({ text: ` — ${exp.company}` }),
              ],
              spacing: { after: 50 },
            }),
            new Paragraph({
              text: `${exp.startDate} — ${exp.current ? "Present" : exp.endDate}`,
              spacing: { after: 100 },
            })
          );

          for (const bullet of exp.bullets.filter(b => b.trim())) {
            children.push(
              new Paragraph({
                text: `• ${bullet}`,
                spacing: { after: 50 },
                indent: { left: 720 },
              })
            );
          }
          children.push(new Paragraph({ text: "", spacing: { after: 100 } }));
        }
      }

      // Education
      if (resume.education.length > 0) {
        children.push(
          new Paragraph({
            text: "Education",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          })
        );

        for (const ed of resume.education) {
          children.push(
            new Paragraph({
              children: [
                new TextRun({ text: ed.institution, bold: true }),
              ],
              spacing: { after: 50 },
            }),
            new Paragraph({
              text: `${ed.degree}${ed.field ? `, ${ed.field}` : ""}${ed.gpa ? ` • GPA ${ed.gpa}` : ""}`,
              spacing: { after: 50 },
            }),
            new Paragraph({
              text: ed.graduationYear,
              spacing: { after: 100 },
            })
          );
        }
      }

      // Skills
      if (resume.skills.length > 0) {
        children.push(
          new Paragraph({
            text: "Skills",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          })
        );

        for (const skillGroup of resume.skills) {
          children.push(
            new Paragraph({
              children: [
                new TextRun({ text: `${skillGroup.category}: `, bold: true }),
                new TextRun({ text: skillGroup.items.filter(i => i.trim()).join(", ") }),
              ],
              spacing: { after: 100 },
            })
          );
        }
      }

      // Projects
      if (resume.projects.length > 0) {
        children.push(
          new Paragraph({
            text: "Projects",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          })
        );

        for (const proj of resume.projects) {
          children.push(
            new Paragraph({
              children: [
                new TextRun({ text: proj.name, bold: true }),
              ],
              spacing: { after: 50 },
            }),
            new Paragraph({ text: proj.description, spacing: { after: 50 } })
          );

          if (proj.techStack.filter(t => t.trim()).length > 0) {
            children.push(
              new Paragraph({
                text: `Tech: ${proj.techStack.filter(t => t.trim()).join(", ")}`,
                spacing: { after: 100 },
              })
            );
          }
        }
      }

      // Certifications
      if (resume.certifications.length > 0) {
        children.push(
          new Paragraph({
            text: "Certifications",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 },
          })
        );

        for (const cert of resume.certifications) {
          children.push(
            new Paragraph({
              children: [
                new TextRun({ text: cert.name, bold: true }),
                new TextRun({ text: ` — ${cert.issuer} (${cert.date})` }),
              ],
              spacing: { after: 100 },
            })
          );
        }
      }

      const doc = new Document({
        sections: [{ properties: {}, children }],
      });

      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("DOCX download error:", error);
      alert("Failed to generate DOCX. Please try again.");
    } finally {
      setDownloadingDocx(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 md:h-screen md:flex-row">
      {/* Left: Builder */}
      <div className="w-full border-b bg-white md:w-2/5 md:border-b-0 md:border-r">
        <div className="h-full overflow-auto p-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-zinc-900">
                Resume Builder
              </h1>
              <p className="text-xs text-zinc-500">
                Week 1 foundation (local-only store)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-xs text-zinc-600">ATS</div>
              <div className="rounded-full bg-zinc-900 px-2 py-1 text-xs font-medium text-white">
                {atsScore}/100
              </div>
            </div>
          </div>

          <div className="mb-6 space-y-2">
            <FieldLabel>Job Description (for ATS scoring later)</FieldLabel>
            <Textarea
              value={jobDescription}
              onChange={(e) => setJD(e.target.value)}
              placeholder="Paste the full job description here…"
              className="min-h-28"
            />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-zinc-500">
                {jobDescription.length > 0
                  ? `${jobDescription.length} characters`
                  : "0 characters"}
                {keywords.length > 0 && ` • ${keywords.length} keyword(s) loaded`}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setJD("")}
                  disabled={jobDescription.length === 0}
                >
                  Clear
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={analyzeJD}
                  disabled={analyzing || jobDescription.trim().length < 40}
                >
                  {analyzing ? "Analysing…" : "Analyse JD"}
                </Button>
              </div>
            </div>

            {/* JD Analysis Results */}
            {parsedJD && (
              <div className="mt-4 rounded-lg border bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-zinc-900">Job Analysis</h4>
                  <span className="text-xs text-zinc-500">
                    {parsedJD.experienceLevel}
                  </span>
                </div>

                {parsedJD.foundSkills.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-zinc-700 mb-2">Skills Detected</div>
                    <div className="flex flex-wrap gap-1.5">
                      {parsedJD.foundSkills.map((skill, idx) => {
                        const hasSkill = resume.skills.some(s =>
                          s.items.some(i => i.toLowerCase().includes(skill.toLowerCase()))
                        );
                        return (
                          <span
                            key={idx}
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                              hasSkill
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {skill}
                            {hasSkill ? " ✓" : " ✗"}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {parsedJD.employmentType !== 'Not specified' && (
                  <div>
                    <div className="text-xs font-medium text-zinc-700 mb-2">Employment Type</div>
                    <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
                      {parsedJD.employmentType}
                    </span>
                  </div>
                )}

                {parsedJD.responsibilities.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-zinc-700 mb-2">Key Responsibilities</div>
                    <ul className="space-y-1">
                      {parsedJD.responsibilities.map((resp, idx) => (
                        <li key={idx} className="text-xs text-zinc-600 flex items-start gap-2">
                          <span className="text-zinc-400 mt-0.5">•</span>
                          {resp}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          <Accordion type="multiple" defaultValue={[...accordionDefault]}>
            <AccordionItem value="personal">
              <AccordionTrigger>Personal</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4">
                  <Row>
                    <div className="space-y-2">
                      <FieldLabel>Name</FieldLabel>
                      <Input
                        value={resume.personal.name}
                        onChange={(e) =>
                          updateField("personal.name", e.target.value)
                        }
                        placeholder="Jane Doe"
                      />
                    </div>
                    <div className="space-y-2">
                      <FieldLabel>Email</FieldLabel>
                      <Input
                        value={resume.personal.email}
                        onChange={(e) =>
                          updateField("personal.email", e.target.value)
                        }
                        placeholder="jane@domain.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <FieldLabel>Phone</FieldLabel>
                      <Input
                        value={resume.personal.phone}
                        onChange={(e) =>
                          updateField("personal.phone", e.target.value)
                        }
                        placeholder="+1 555 123 4567"
                      />
                    </div>
                    <div className="space-y-2">
                      <FieldLabel>Location</FieldLabel>
                      <Input
                        value={resume.personal.location}
                        onChange={(e) =>
                          updateField("personal.location", e.target.value)
                        }
                        placeholder="Toronto, ON"
                      />
                    </div>
                    <div className="space-y-2">
                      <FieldLabel>LinkedIn</FieldLabel>
                      <Input
                        value={resume.personal.linkedin}
                        onChange={(e) =>
                          updateField("personal.linkedin", e.target.value)
                        }
                        placeholder="linkedin.com/in/…"
                      />
                    </div>
                    <div className="space-y-2">
                      <FieldLabel>Portfolio</FieldLabel>
                      <Input
                        value={resume.personal.portfolio}
                        onChange={(e) =>
                          updateField("personal.portfolio", e.target.value)
                        }
                        placeholder="yourname.dev"
                      />
                    </div>
                  </Row>
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="summary">
              <AccordionTrigger>Summary</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  <FieldLabel>Professional Summary</FieldLabel>
                  <Textarea
                    value={resume.summary}
                    onChange={(e) => updateField("summary", e.target.value)}
                    placeholder="2–4 lines focused on impact, scope, and keywords."
                    className="min-h-28"
                  />
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="experience">
              <AccordionTrigger>Experience</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button type="button" onClick={() => addItem("experience")}>
                      Add experience
                    </Button>
                  </div>

                  {resume.experience.map((exp, i) => (
                    <div
                      key={i}
                      className="rounded-xl border bg-white p-4"
                    >
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div className="text-sm font-medium text-zinc-900">
                          Experience #{i + 1}
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => removeItem("experience", i)}
                        >
                          Remove
                        </Button>
                      </div>

                      <div className="space-y-4">
                        <Row>
                          <div className="space-y-2">
                            <FieldLabel>Company</FieldLabel>
                            <Input
                              value={exp.company}
                              onChange={(e) =>
                                updateField(
                                  `experience.${i}.company`,
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <FieldLabel>Title</FieldLabel>
                            <Input
                              value={exp.title}
                              onChange={(e) =>
                                updateField(
                                  `experience.${i}.title`,
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <FieldLabel>Start date</FieldLabel>
                            <Input
                              value={exp.startDate}
                              onChange={(e) =>
                                updateField(
                                  `experience.${i}.startDate`,
                                  e.target.value,
                                )
                              }
                              placeholder="2024-01"
                            />
                          </div>
                          <div className="space-y-2">
                            <FieldLabel>End date</FieldLabel>
                            <Input
                              value={exp.endDate}
                              onChange={(e) =>
                                updateField(
                                  `experience.${i}.endDate`,
                                  e.target.value,
                                )
                              }
                              placeholder={exp.current ? "Present" : "2025-03"}
                              disabled={exp.current}
                            />
                          </div>
                        </Row>

                        <div className="space-y-2">
                          <FieldLabel>Current role?</FieldLabel>
                          <Select
                            value={exp.current ? "yes" : "no"}
                            onValueChange={(v) =>
                              updateField(`experience.${i}.current`, v === "yes")
                            }
                          >
                            <SelectTrigger className="w-[200px]">
                              <SelectValue placeholder="Select…" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="yes">Yes</SelectItem>
                              <SelectItem value="no">No</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <FieldLabel>Bullets</FieldLabel>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() =>
                                updateField(`experience.${i}.bullets`, [
                                  ...exp.bullets,
                                  "",
                                ])
                              }
                            >
                              Add bullet
                            </Button>
                          </div>
                          <div className="space-y-2">
                            {exp.bullets.map((b, bi) => (
                              <div key={bi} className="flex gap-2">
                                <Input
                                  value={b}
                                  onChange={(e) => {
                                    const next = [...exp.bullets];
                                    next[bi] = e.target.value;
                                    updateField(
                                      `experience.${i}.bullets`,
                                      next,
                                    );
                                  }}
                                  placeholder="Built X that improved Y by Z%…"
                                  className={
                                    rewriting[`${i}:${bi}`]
                                      ? "text-zinc-500 italic animate-pulse"
                                      : undefined
                                  }
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => aiRewriteBullet(i, bi)}
                                  disabled={
                                    rewriting[`${i}:${bi}`] ||
                                    (keywords.length === 0 && b.trim().length === 0)
                                  }
                                >
                                  <SparklesIcon className="size-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => {
                                    const next = [...exp.bullets];
                                    next.splice(bi, 1);
                                    updateField(
                                      `experience.${i}.bullets`,
                                      next.length ? next : [""],
                                    );
                                  }}
                                >
                                  Remove
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="education">
              <AccordionTrigger>Education</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button type="button" onClick={() => addItem("education")}>
                      Add education
                    </Button>
                  </div>

                  {resume.education.map((ed, i) => (
                    <div key={i} className="rounded-xl border bg-white p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div className="text-sm font-medium text-zinc-900">
                          Education #{i + 1}
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => removeItem("education", i)}
                        >
                          Remove
                        </Button>
                      </div>

                      <div className="space-y-4">
                        <Row>
                          <div className="space-y-2">
                            <FieldLabel>Institution</FieldLabel>
                            <Input
                              value={ed.institution}
                              onChange={(e) =>
                                updateField(
                                  `education.${i}.institution`,
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <FieldLabel>Degree</FieldLabel>
                            <Input
                              value={ed.degree}
                              onChange={(e) =>
                                updateField(
                                  `education.${i}.degree`,
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <FieldLabel>Field</FieldLabel>
                            <Input
                              value={ed.field}
                              onChange={(e) =>
                                updateField(`education.${i}.field`, e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <FieldLabel>Graduation year</FieldLabel>
                            <Input
                              value={ed.graduationYear}
                              onChange={(e) =>
                                updateField(
                                  `education.${i}.graduationYear`,
                                  e.target.value,
                                )
                              }
                              placeholder="2026"
                            />
                          </div>
                          <div className="space-y-2 md:col-span-2">
                            <FieldLabel>GPA (optional)</FieldLabel>
                            <Input
                              value={ed.gpa ?? ""}
                              onChange={(e) =>
                                updateField(`education.${i}.gpa`, e.target.value)
                              }
                              placeholder="3.8 / 4.0"
                            />
                          </div>
                        </Row>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="skills">
              <AccordionTrigger>Skills</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button type="button" onClick={() => addItem("skills")}>
                      Add skill group
                    </Button>
                  </div>

                  {resume.skills.map((sg, i) => (
                    <div key={i} className="rounded-xl border bg-white p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div className="text-sm font-medium text-zinc-900">
                          Skills #{i + 1}
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => removeItem("skills", i)}
                        >
                          Remove
                        </Button>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-2">
                          <FieldLabel>Category</FieldLabel>
                          <Input
                            value={sg.category}
                            onChange={(e) =>
                              updateField(`skills.${i}.category`, e.target.value)
                            }
                            placeholder="Backend / Frontend / Tools…"
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <FieldLabel>Items</FieldLabel>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() =>
                                updateField(`skills.${i}.items`, [...sg.items, ""])
                              }
                            >
                              Add item
                            </Button>
                          </div>
                          <div className="space-y-2">
                            {sg.items.map((it, ii) => (
                              <div key={ii} className="flex gap-2">
                                <Input
                                  value={it}
                                  onChange={(e) => {
                                    const next = [...sg.items];
                                    next[ii] = e.target.value;
                                    updateField(`skills.${i}.items`, next);
                                  }}
                                  placeholder="TypeScript"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => {
                                    const next = [...sg.items];
                                    next.splice(ii, 1);
                                    updateField(
                                      `skills.${i}.items`,
                                      next.length ? next : [""],
                                    );
                                  }}
                                >
                                  Remove
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="projects">
              <AccordionTrigger>Projects</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button type="button" onClick={() => addItem("projects")}>
                      Add project
                    </Button>
                  </div>

                  {resume.projects.map((pr, i) => (
                    <div key={i} className="rounded-xl border bg-white p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div className="text-sm font-medium text-zinc-900">
                          Project #{i + 1}
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => removeItem("projects", i)}
                        >
                          Remove
                        </Button>
                      </div>

                      <div className="space-y-4">
                        <Row>
                          <div className="space-y-2">
                            <FieldLabel>Name</FieldLabel>
                            <Input
                              value={pr.name}
                              onChange={(e) =>
                                updateField(`projects.${i}.name`, e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <FieldLabel>URL (optional)</FieldLabel>
                            <Input
                              value={pr.url ?? ""}
                              onChange={(e) =>
                                updateField(`projects.${i}.url`, e.target.value)
                              }
                              placeholder="https://…"
                            />
                          </div>
                        </Row>

                        <div className="space-y-2">
                          <FieldLabel>Description</FieldLabel>
                          <Textarea
                            value={pr.description}
                            onChange={(e) =>
                              updateField(
                                `projects.${i}.description`,
                                e.target.value,
                              )
                            }
                            className="min-h-24"
                            placeholder="What it does + impact + keywords."
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <FieldLabel>Tech stack</FieldLabel>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() =>
                                updateField(`projects.${i}.techStack`, [
                                  ...pr.techStack,
                                  "",
                                ])
                              }
                            >
                              Add tech
                            </Button>
                          </div>
                          <div className="space-y-2">
                            {pr.techStack.map((t, ti) => (
                              <div key={ti} className="flex gap-2">
                                <Input
                                  value={t}
                                  onChange={(e) => {
                                    const next = [...pr.techStack];
                                    next[ti] = e.target.value;
                                    updateField(`projects.${i}.techStack`, next);
                                  }}
                                  placeholder="Next.js"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => {
                                    const next = [...pr.techStack];
                                    next.splice(ti, 1);
                                    updateField(
                                      `projects.${i}.techStack`,
                                      next.length ? next : [""],
                                    );
                                  }}
                                >
                                  Remove
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="certifications">
              <AccordionTrigger>Certifications</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() => addItem("certifications")}
                    >
                      Add certification
                    </Button>
                  </div>

                  {resume.certifications.map((c, i) => (
                    <div key={i} className="rounded-xl border bg-white p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div className="text-sm font-medium text-zinc-900">
                          Certification #{i + 1}
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => removeItem("certifications", i)}
                        >
                          Remove
                        </Button>
                      </div>

                      <div className="space-y-4">
                        <Row>
                          <div className="space-y-2">
                            <FieldLabel>Name</FieldLabel>
                            <Input
                              value={c.name}
                              onChange={(e) =>
                                updateField(
                                  `certifications.${i}.name`,
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <FieldLabel>Issuer</FieldLabel>
                            <Input
                              value={c.issuer}
                              onChange={(e) =>
                                updateField(
                                  `certifications.${i}.issuer`,
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                          <div className="space-y-2 md:col-span-2">
                            <FieldLabel>Date</FieldLabel>
                            <Input
                              value={c.date}
                              onChange={(e) =>
                                updateField(
                                  `certifications.${i}.date`,
                                  e.target.value,
                                )
                              }
                              placeholder="2025-11"
                            />
                          </div>
                        </Row>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      {/* Right: Preview */}
      <div className="w-full md:w-3/5">
        <div className="border-b bg-white px-5 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-medium text-zinc-900">Output</div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowAtsDetails(!showAtsDetails)}
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors hover:opacity-80 ${scoreBadgeClass}`}
              >
                ATS Score: {atsScore}/100
              </button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={downloadResumePdf}
                  disabled={downloadingPdf}
                >
                  {downloadingPdf ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <DownloadIcon className="mr-2 size-4" />
                      PDF
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={downloadResumeDocx}
                  disabled={downloadingDocx}
                >
                  {downloadingDocx ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <DownloadIcon className="mr-2 size-4" />
                      DOCX
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
          {showAtsDetails && (
            <div className="border-t bg-zinc-50 px-5 py-4">
              <AtsScoreDisplay score={atsScore} ats={ats} />
            </div>
          )}
        </div>

        <Tabs defaultValue="resume" className="h-full">
          <div className="border-b bg-white px-5 py-3">
            <TabsList>
              <TabsTrigger value="resume">Resume</TabsTrigger>
              <TabsTrigger value="cover">Cover Letter</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="resume" className="m-0 h-[calc(100%-56px)]">
            <ResumePreview ref={resumeRef} resume={resume} />
          </TabsContent>

          <TabsContent value="cover" className="m-0 h-[calc(100%-56px)]">
            <div className="h-full overflow-auto bg-white p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-zinc-900">
                    Cover Letter
                  </div>
                  <div className="text-xs text-zinc-500">
                    Word count:{" "}
                    {
                      coverLetter.content.trim().length
                        ? coverLetter.content.trim().split(/\s+/).length
                        : 0
                    }
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Select
                    value={coverLetter.tone}
                    onValueChange={(v) =>
                      setCoverLetterTone(
                        v as "formal" | "conversational" | "confident",
                      )
                    }
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="formal">Formal</SelectItem>
                      <SelectItem value="conversational">
                        Conversational
                      </SelectItem>
                      <SelectItem value="confident">Confident</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    type="button"
                    onClick={generateCoverLetter}
                    disabled={coverGenerating || jobDescription.trim().length < 40}
                  >
                    {coverGenerating ? "Generating…" : "Generate"}
                  </Button>
                </div>
              </div>

              {coverError ? (
                <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {coverError}
                </div>
              ) : null}

              <div className="mt-4 space-y-2">
                <Textarea
                  value={coverLetter.content}
                  onChange={(e) => setCoverLetterContent(e.target.value)}
                  placeholder="Generate a cover letter, then edit it here…"
                  className="min-h-[360px]"
                />

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={copyCoverLetter}
                    disabled={!coverLetter.content.trim()}
                  >
                    Copy to clipboard
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={downloadCoverLetterDocx}
                    disabled={!coverLetter.content.trim()}
                  >
                    Download .docx
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={downloadCoverLetterPdf}
                    disabled={downloadingCoverPdf || !coverLetter.content.trim()}
                  >
                    {downloadingCoverPdf ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <DownloadIcon className="mr-2 size-4" />
                        Download PDF
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

