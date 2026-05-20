import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DevLoginButton } from "@/components/dev-login-button";

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50">
      <main className="w-full max-w-5xl px-6 py-16">
        <div className="rounded-2xl border bg-white p-8 md:p-12">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-zinc-600">
                CareerForge Pro
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 md:text-4xl">
                ATS-optimised resume builder.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-zinc-600">
                Week 1 foundation is live: a schema-driven resume builder with a
                split-screen editor + real-time preview.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <DevLoginButton />
              <Button asChild variant="outline">
                <Link href="/builder">Open Builder</Link>
              </Button>
            </div>

            <p className="text-xs text-zinc-500">
              Note: <code className="rounded bg-zinc-100 px-1">/builder</code>{" "}
              is protected. The “Dev login” button sets a local cookie to
              simulate auth for Week 1.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
