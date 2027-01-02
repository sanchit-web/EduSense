
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type LoginResponse = {
  message: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
};

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await apiRequest<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: { email, password },
      });

      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to login. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f8fc] px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#6558e8] text-2xl font-bold text-white shadow-lg shadow-[#6558e8]/20">
            E
          </div>

          <h1 className="text-2xl font-bold tracking-tight">EduSense</h1>
          <p className="mt-2 text-sm text-[#858ba1]">
            AI-powered student intelligence platform
          </p>
        </div>

        <div className="rounded-2xl border border-[#eceef4] bg-white p-8 shadow-sm">
          <h2 className="text-xl font-bold">Welcome back</h2>
          <p className="mt-2 text-sm text-[#858ba1]">
            Sign in to access your academic dashboard.
          </p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
                className="w-full rounded-xl border border-[#e5e7ef] px-4 py-3 text-sm outline-none transition focus:border-[#6558e8] focus:ring-2 focus:ring-[#6558e8]/10"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                autoComplete="current-password"
                className="w-full rounded-xl border border-[#e5e7ef] px-4 py-3 text-sm outline-none transition focus:border-[#6558e8] focus:ring-2 focus:ring-[#6558e8]/10"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#6558e8] py-3.5 text-sm font-semibold text-white transition hover:bg-[#5548d5] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-[#858ba1]">
  Don't have an account?{" "}
  <Link
    href="/register"
    className="font-semibold text-[#6558e8] hover:underline"
  >
    Create account
  </Link>
</p>
        </div>

        <p className="mt-6 text-center text-xs text-[#9298aa]">
          Secure student access · EduSense
        </p>

        <div className="mt-4 text-center">
          <Link href="/" className="text-xs text-[#6558e8] hover:underline">
            Back to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
