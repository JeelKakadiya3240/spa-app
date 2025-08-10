export default function DashboardLoading() {
  return (
    <div className="p-6">
      <div className="h-8 w-40 animate-pulse rounded bg-muted/60" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-40 rounded-lg border bg-background shadow-sm" />
        ))}
      </div>
    </div>
  )
}
