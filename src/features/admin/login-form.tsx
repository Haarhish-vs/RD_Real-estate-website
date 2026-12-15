"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function AdminLoginForm() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });

      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setErrorMessage(result.error ?? "Unable to sign in.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMessage("Unable to reach the sign-in service.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f6f3] px-5 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#e7e5df] bg-white shadow-xl shadow-black/5 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex min-h-[300px] flex-col justify-between bg-[#232721] p-8 text-white sm:p-12">
          <div className="flex items-center gap-3">
            <img
              alt="RD Homes"
              className="h-12 w-12 rounded-full object-cover"
              height="48"
              src="/images/branding/rdhomelogo.jpg"
              width="48"
            />
            <div>
              <p className="text-sm font-semibold tracking-[0.18em]">RD HOMES</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-white/55">Admin studio</p>
            </div>
          </div>
          <div className="mt-12 max-w-md">
            <p className="text-xs uppercase tracking-[0.2em] text-[#d0b782]">Welcome back</p>
            <h1 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">Manage your next chapter.</h1>
            <p className="mt-4 text-sm leading-6 text-white/65">
              Securely manage projects, construction progress and the RD Homes website.
            </p>
          </div>
          <p className="mt-12 text-xs text-white/40">Private access · Supabase Auth</p>
        </div>
        <form className="flex flex-col justify-center gap-5 p-7 sm:p-12" onSubmit={handleSubmit}>
          <div className="mb-2">
            <p className="text-xs uppercase tracking-[0.18em] text-[#9b7a42]">Administrator access</p>
            <h2 className="mt-2 font-serif text-3xl text-[#232721]">Sign in</h2>
          </div>
          <label className="block text-sm font-medium text-[#464942]">
            Email
            <input
              autoComplete="username"
              className="mt-2 w-full rounded-lg border border-[#deddd6] px-3 py-3 text-sm outline-none transition focus:border-[#9b7a42] focus:ring-2 focus:ring-[#9b7a42]/15"
              name="email"
              required
              type="email"
            />
          </label>
          <label className="block text-sm font-medium text-[#464942]">
            Password
            <input
              autoComplete="current-password"
              className="mt-2 w-full rounded-lg border border-[#deddd6] px-3 py-3 text-sm outline-none transition focus:border-[#9b7a42] focus:ring-2 focus:ring-[#9b7a42]/15"
              name="password"
              required
              type="password"
            />
          </label>
          {errorMessage ? (
            <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
              {errorMessage}
            </p>
          ) : null}
          <button
            className="mt-1 rounded-full bg-[#9b7a42] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#806234] disabled:cursor-wait disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Signing in…" : "Continue securely"}
          </button>
        </form>
      </div>
    </main>
  );
}
