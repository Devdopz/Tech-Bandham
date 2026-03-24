export default function Loading() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="shell-card min-h-[240px] animate-pulse p-8" />
      <div className="shell-card min-h-[240px] animate-pulse p-8" />
      <div className="shell-card min-h-[420px] animate-pulse p-8 lg:col-span-2" />
    </div>
  );
}
