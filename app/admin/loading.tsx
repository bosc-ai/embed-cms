export default function AdminLoading() {
  return (
    <div className="space-y-10">
      <div>
        <div className="skel h-7 w-56" />
        <div className="skel mt-2 h-4 w-72 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skel h-24 rounded-2xl" />
        ))}
      </div>
      <div className="space-y-3">
        <div className="skel h-5 w-24" />
        <div className="skel h-48 w-full rounded-2xl" />
      </div>
      <div className="space-y-3">
        <div className="skel h-5 w-24" />
        <div className="skel h-48 w-full rounded-2xl" />
      </div>
    </div>
  );
}
