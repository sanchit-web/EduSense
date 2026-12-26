
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

type AuthResponse = {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
};

export default function AuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    apiRequest<AuthResponse>("/api/auth/me")
      .then(() => {
        if (active) setAuthorized(true);
      })
      .catch(() => {
        router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [router]);

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">
          Verifying your session...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
