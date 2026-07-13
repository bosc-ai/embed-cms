// Skeleton shown while a tab / date-range navigation resolves. Matches the real
// layout so the switch feels instant rather than blank.
export default function InsightsLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <div className="mb-4 h-4 w-24 animate-pulse rounded bg-[#ececec]" />
        <div className="flex items-center justify-between">
          <div className="h-8 w-40 animate-pulse rounded bg-[#ececec]" />
          <div className="h-8 w-44 animate-pulse rounded bg-[#ececec]" />
        </div>
        <div className="mt-6 h-9 w-full animate-pulse rounded bg-[#f1f1f1]" />
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#f1f1f1]" />
          ))}
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-2xl bg-[#f1f1f1]" />
          <div className="h-64 animate-pulse rounded-2xl bg-[#f1f1f1]" />
        </div>
      </div>
    </div>
  );
}
