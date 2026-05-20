import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ResumePreviewPrint } from "@/components/builder/resume-preview-print";

export const runtime = "nodejs";

const BodySchema = z.object({
  resumeId: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, subscriptionTier: true, resumeCount: true },
  });
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Free tier limit: max 1 resume PDF total
  if (user.subscriptionTier === "free" && user.resumeCount >= 1) {
    return NextResponse.json({ error: "upgrade_required" }, { status: 403 });
  }

  const resume = await prisma.resume.findFirst({
    where: { id: parsed.data.resumeId, userId: user.id },
    select: { id: true, data: true },
  });
  if (!resume) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const resumeData = resume.data as unknown as Parameters<typeof ResumePreviewPrint>[0]["resume"];

  // Next.js build constraint: avoid static import of react-dom/server in route handlers.
  const React = (await import("react")).default;
  const { renderToStaticMarkup } = await import("react-dom/server");
  const html = renderToStaticMarkup(
    React.createElement(ResumePreviewPrint, { resume: resumeData }),
  );

  const css = ""; // Print styling is embedded in the component
  const filename = `resume-${resume.id}.pdf`;

  const rendererUrl = process.env.PDF_RENDERER_URL ?? "http://localhost:3001";
  const res = await fetch(`${rendererUrl}/render`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      html,
      css,
      filename,
      userId: user.id,
      resumeId: resume.id,
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: "pdf_service_failed" }, { status: 502 });
  }

  const payload = (await res.json()) as { jobId: string; pdfUrl: string; s3Key?: string };

  await prisma.resume.update({
    where: { id: resume.id },
    data: {
      latestPdfUrl: payload.pdfUrl,
      pdfGeneratedAt: new Date(),
    },
  });

  if (user.subscriptionTier === "free") {
    await prisma.user.update({
      where: { id: user.id },
      data: { resumeCount: { increment: 1 } },
    });
  }

  return NextResponse.json({ jobId: payload.jobId, pdfUrl: payload.pdfUrl });
}

