export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-neutral-200/80 bg-white p-3 dark:border-white/10 dark:bg-[#141414]"
    >
      <div className="aspect-square w-full rounded-xl bg-neutral-200/70 dark:bg-white/10" />
      <div className="mt-2.5 flex items-center justify-between px-0.5">
        <div className="space-y-1.5">
          <div className="h-3.5 w-20 rounded-md bg-neutral-200 dark:bg-white/10" />
          <div className="h-3 w-14 rounded-md bg-neutral-200/80 dark:bg-white/5" />
        </div>
        <div className="h-6 w-6 rounded-lg bg-neutral-200 dark:bg-white/10" />
      </div>
    </div>
  );
}
