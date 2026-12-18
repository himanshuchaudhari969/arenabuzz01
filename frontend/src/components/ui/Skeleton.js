// Grey placeholder boxes shown while data loads.
export function SkeletonBox({ className = "h-40" }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-card bg-[#E4E9E6] motion-reduce:animate-none ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <SkeletonBox className="h-32" />
      <SkeletonBox className="h-96" />
    </div>
  );
}
