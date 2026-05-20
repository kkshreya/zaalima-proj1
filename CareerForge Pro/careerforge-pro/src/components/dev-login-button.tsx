"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

function setCookie(name: string, value: string, days: number) {
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
    value,
  )}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

export function DevLoginButton() {
  const router = useRouter();

  return (
    <Button
      onClick={() => {
        setCookie("cfp_session", "dev", 7);
        router.push("/builder");
      }}
    >
      Dev login
    </Button>
  );
}

