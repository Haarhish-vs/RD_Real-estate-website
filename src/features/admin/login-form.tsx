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
    <main className="mx-auto flex min-h-screen max-w-md items-center px-6">
      <form className="w-full space-y-5" onSubmit={handleSubmit}>
        <h1 className="text-2xl font-semibold">Admin sign in</h1>
        <label className="block space-y-2">
          <span>Email</span>
          <input
            autoComplete="username"
            className="w-full rounded border px-3 py-2"
            name="email"
            required
            type="email"
          />
        </label>
        <label className="block space-y-2">
          <span>Password</span>
          <input
            autoComplete="current-password"
            className="w-full rounded border px-3 py-2"
            name="password"
            required
            type="password"
          />
        </label>
        {errorMessage ? (
          <p aria-live="polite" className="text-sm text-red-700" role="alert">
            {errorMessage}
          </p>
        ) : null}
        <button
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
