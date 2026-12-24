export function CardSkeletonGrid({ count = 6, cols = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" }) {
  return (
    <div className={`grid ${cols} gap-5`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="choir-card p-5 space-y-3 animate-pulse">
          <div className="h-4 w-24 rounded-full bg-[#e7e0d2]" />
          <div className="h-6 w-3/4 rounded-lg bg-[#e7e0d2]" />
          <div className="h-3.5 w-1/2 rounded-lg bg-[#f3efe6]" />
          <div className="h-14 w-full rounded-xl bg-[#f3efe6]" />
          <div className="pt-3 border-t border-[#f3efe6] flex justify-between">
            <div className="h-3.5 w-20 rounded bg-[#f3efe6]" />
            <div className="h-8 w-24 rounded-lg bg-[#e7e0d2]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MediaTileSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="choir-card overflow-hidden animate-pulse">
          <div className="aspect-[4/3] bg-[#e7e0d2]" />
          <div className="p-4 space-y-2.5">
            <div className="h-3.5 w-20 rounded-full bg-[#e7e0d2]" />
            <div className="h-5 w-2/3 rounded bg-[#e7e0d2]" />
            <div className="h-3 w-1/2 rounded bg-[#f3efe6]" />
          </div>
        </div>
      ))}
    </div>
  );
}
