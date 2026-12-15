"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main>
      <p>Something went wrong.</p>
      <button onClick={reset} type="button">
        Try again
      </button>
    </main>
  );
}
