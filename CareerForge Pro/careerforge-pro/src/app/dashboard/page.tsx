import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    redirect("/auth/signin")
  }

  const resumes = await prisma.resume.findMany({
    where: { userId: session!.user.id },
    orderBy: { updatedAt: "desc" },
  })

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-semibold text-gray-900">My Resumes</h1>
            <p className="text-gray-500 mt-1">Welcome, {session!.user.name}</p>
          </div>
          <a href="/builder" className="bg-gray-900 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-gray-700 transition">
            + New Resume
          </a>
        </div>
        {resumes.length === 0 ? (
          <div className="text-center py-24 border-2 border-dashed border-gray-200 rounded-2xl">
            <p className="text-gray-400 text-lg">No resumes yet</p>
            <a href="/builder" className="text-gray-900 font-medium underline mt-2 block">Create your first resume →</a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {resumes.map((resume) => (
              <div key={resume.id} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <h2 className="font-semibold text-gray-900">{resume.title}</h2>
                <a href={`/builder?resumeId=${resume.id}`} className="text-sm underline mt-3 block">Edit →</a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

