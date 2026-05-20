import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { DEFAULT_RESUME } from "@/lib/resume";

export const runtime = "nodejs";

const CreateBodySchema = z.object({
  title: z.string().trim().min(1).optional(),
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email;
    if (!email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, subscriptionTier: true },
    });
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const resumes = await prisma.resume.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        template: true,
        targetJobTitle: true,
        targetCompany: true,
        atsScoreSnapshot: true,
        updatedAt: true,
        createdAt: true,
        latestPdfUrl: true,
      },
    });

    return NextResponse.json({ resumes, subscriptionTier: user.subscriptionTier });
  } catch (err) {
    logger.error({ err }, "resumes.get_failed");
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email;
    if (!email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const json = await req.json().catch(() => null);
    const parsed = CreateBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const resume = await prisma.resume.create({
      data: {
        userId: user.id,
        title: parsed.data.title ?? "Untitled Resume",
        template: "classic",
        data: DEFAULT_RESUME,
        targetJobTitle: "",
        targetCompany: "",
        atsScoreSnapshot: null,
      },
      select: { id: true },
    });

    return NextResponse.json({ id: resume.id });
  } catch (err) {
    logger.error({ err }, "resumes.create_failed");
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}

