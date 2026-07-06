export default function DashboardLoading() {
  return (
    <div className="space-y-8">
      <div>
        <div className="skel h-7 w-40" />
        <div className="skel mt-2 h-4 w-80 max-w-full" />
      </div>
      <div className="skel h-24 w-full rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skel h-28 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
