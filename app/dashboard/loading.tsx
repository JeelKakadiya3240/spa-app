export default function DashboardLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <div className="size-3 animate-pulse rounded-full bg-muted-foreground/30" />
        <div className="size-3 animate-pulse rounded-full bg-muted-foreground/50" />
        <div className="size-3 animate-pulse rounded-full bg-muted-foreground/30" />
        <span>Loading dashboard…</span>
      </div>
    </div>
  )
}
