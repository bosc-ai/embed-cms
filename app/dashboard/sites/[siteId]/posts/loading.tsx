export default function EditorLoading() {
  return (
    <div className="space-y-5">
      <div className="skel h-4 w-28" />
      <div className="skel h-14 w-full rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="skel h-16 rounded-lg" />
        <div className="skel h-16 rounded-lg sm:col-span-2" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="skel h-96 rounded-lg" />
        <div className="skel h-96 rounded-lg" />
      </div>
    </div>
  );
}
