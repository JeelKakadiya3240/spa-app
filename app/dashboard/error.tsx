"use client"

import { Button } from "@/components/ui/button"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-6">
      <h2 className="text-xl font-semibold">Something went wrong in the dashboard.</h2>
      <pre className="max-w-2xl overflow-auto rounded bg-muted p-4 text-sm text-muted-foreground">
        {error.message || "Unknown error"}
      </pre>
      <div className="flex gap-3">
        <Button onClick={() => reset()}>Try again</Button>
        <Button variant="outline" onClick={() => (window.location.href = "/login")}>
          Go to login
        </Button>
      </div>
    </div>
  )
}
