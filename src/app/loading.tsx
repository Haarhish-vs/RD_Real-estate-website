export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-live="polite"
      className="flex min-h-[50svh] items-center justify-center bg-[#050b1b] px-6 text-[#f5f2ea]"
    >
      <div className="flex items-center gap-4" role="status">
        <span className="flex h-11 w-11 animate-pulse items-center justify-center rounded-full border border-[#c99a38]/60 font-serif text-sm text-[#e8c875]">
          RD
        </span>
        <span className="text-xs uppercase tracking-[0.18em] text-white/70">Loading RD Homes</span>
      </div>
    </main>
  );
}
