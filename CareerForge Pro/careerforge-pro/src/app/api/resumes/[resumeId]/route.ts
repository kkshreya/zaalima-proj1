import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { ResumeSchema } from "@/lib/resume";

export const runtime = "nodejs";

const UpdateBodySchema = z.object({
  title: z.string().trim().min(1).optional(),
  targetJobTitle: z.string().trim().optional(),
  targetCompany: z.string().trim().optional(),
  template: z.enum(["classic", "modern", "minimal"]).optional(),
  atsScoreSnapshot: z.number().int().min(0).max(100).nullable().optional(),
  data: ResumeSchema.optional(),
});

export async function GET(
  _req: Request,
  ctx: { params: { resumeId: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email;
    if (!email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, subscriptionTier: true },
    });
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const resume = await prisma.resume.findFirst({
      where: { id: ctx.params.resumeId, userId: user.id },
      select: {
        id: true,
        title: true,
        template: true,
        targetJobTitle: true,
        targetCompany: true,
        data: true,
        atsScoreSnapshot: true,
        updatedAt: true,
      },
    });
    if (!resume) return NextResponse.json({ error: "not_found" }, { status: 404 });

    return NextResponse.json({ resume, subscriptionTier: user.subscriptionTier });
  } catch (err) {
    logger.error({ err }, "resume.get_failed");
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  ctx: { params: { resumeId: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email;
    if (!email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, subscriptionTier: true },
    });
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const json = await req.json().catch(() => null);
    const parsed = UpdateBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    // Gate templates
    if (
      parsed.data.template &&
      user.subscriptionTier === "free" &&
      parsed.data.template !== "classic"
    ) {
      return NextResponse.json({ error: "upgrade_required" }, { status: 403 });
    }

    const updated = await prisma.resume.updateMany({
      where: { id: ctx.params.resumeId, userId: user.id },
      data: {
        ...(parsed.data.title ? { title: parsed.data.title } : {}),
        ...(parsed.data.targetJobTitle !== undefined
          ? { targetJobTitle: parsed.data.targetJobTitle }
          : {}),
        ...(parsed.data.targetCompany !== undefined
          ? { targetCompany: parsed.data.targetCompany }
          : {}),
        ...(parsed.data.template ? { template: parsed.data.template } : {}),
        ...(parsed.data.atsScoreSnapshot !== undefined
          ? { atsScoreSnapshot: parsed.data.atsScoreSnapshot }
          : {}),
        ...(parsed.data.data ? { data: parsed.data.data } : {}),
      },
    });

    if (updated.count === 0) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "resume.patch_failed");
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  ctx: { params: { resumeId: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email;
    if (!email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const deleted = await prisma.resume.deleteMany({
      where: { id: ctx.params.resumeId, userId: user.id },
    });
    if (deleted.count === 0) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "resume.delete_failed");
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}

