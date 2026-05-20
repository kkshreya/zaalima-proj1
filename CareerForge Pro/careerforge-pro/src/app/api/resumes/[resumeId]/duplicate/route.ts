import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

type InputJsonValue = Parameters<typeof prisma.resume.create>[0]["data"]["data"];

export async function POST(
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

    const original = await prisma.resume.findFirst({
      where: { id: ctx.params.resumeId, userId: user.id },
      select: {
        title: true,
        data: true,
        template: true,
        targetJobTitle: true,
        targetCompany: true,
        atsScoreSnapshot: true,
      },
    });
    if (!original) return NextResponse.json({ error: "not_found" }, { status: 404 });

    const copy = await prisma.resume.create({
      data: {
        userId: user.id,
        title: `${original.title} (Copy)`,
        data: original.data as InputJsonValue,
        template: original.template,
        targetJobTitle: original.targetJobTitle ?? "",
        targetCompany: original.targetCompany ?? "",
        atsScoreSnapshot: original.atsScoreSnapshot ?? null,
      },
      select: { id: true },
    });

    return NextResponse.json({ id: copy.id });
  } catch (err) {
    logger.error({ err }, "resume.duplicate_failed");
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}

