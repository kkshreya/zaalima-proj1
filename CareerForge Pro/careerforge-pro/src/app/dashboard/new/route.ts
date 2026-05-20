import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_RESUME } from "@/lib/resume";

export async function GET() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) redirect("/");

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (!user) redirect("/");

  const resume = await prisma.resume.create({
    data: {
      userId: user.id,
      title: "Untitled Resume",
      template: "classic",
      data: DEFAULT_RESUME,
      targetJobTitle: "",
      targetCompany: "",
    },
    select: { id: true },
  });

  redirect(`/builder?resumeId=${resume.id}`);
}

