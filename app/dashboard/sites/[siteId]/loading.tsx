export default function SiteLoading() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="skel h-8 w-48" />
        <div className="flex gap-2">
          <div className="skel h-9 w-28 rounded-lg" />
          <div className="skel h-9 w-24 rounded-lg" />
        </div>
      </div>
      <div className="skel h-56 w-full rounded-2xl" />
      <div className="skel h-28 w-full rounded-2xl" />
      <div className="space-y-3">
        <div className="skel h-5 w-24" />
        <div className="skel h-16 w-full rounded-2xl" />
        <div className="skel h-16 w-full rounded-2xl" />
      </div>
    </div>
  );
}
