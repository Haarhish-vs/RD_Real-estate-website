"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminLogoutButton() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function logout() {
    setErrorMessage("");
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/admin/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });

      if (response.ok) {
        router.replace("/admin/login");
        router.refresh();
      } else {
        setErrorMessage("Sign-out could not be confirmed. Please try again.");
      }
    } catch {
      setErrorMessage("Unable to reach the sign-out service.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      {errorMessage ? (
        <p aria-live="polite" className="text-sm text-red-700" role="alert">
          {errorMessage}
        </p>
      ) : null}
      <button disabled={isSubmitting} onClick={logout} type="button">
        {isSubmitting ? "Signing out..." : "Sign out"}
      </button>
    </div>
  );
}
