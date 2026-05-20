import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function requirePro() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return { ok: false as const, redirectTo: "/" };

  const user = await prisma.user.findUnique({
    where: { email },
    select: { subscriptionTier: true, subscriptionEndDate: true },
  });

  if (!user) return { ok: false as const, redirectTo: "/" };
  if (user.subscriptionTier !== "pro") return { ok: false as const, redirectTo: "/pricing" };

  if (user.subscriptionEndDate && user.subscriptionEndDate.getTime() < Date.now()) {
    return { ok: false as const, redirectTo: "/pricing" };
  }

  return { ok: true as const };
}

