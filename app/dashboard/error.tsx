"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Dashboard error:", error)
  }, [error])

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 p-6">
      <h2 className="text-xl font-semibold">Something went wrong loading the dashboard.</h2>
      <p className="text-sm text-muted-foreground">
        Please try again. If the issue persists, contact an administrator.
      </p>
      <div className="flex gap-3">
        <Button onClick={() => reset()}>Retry</Button>
        <Button variant="outline" onClick={() => (window.location.href = "/login")}>
          Back to login
        </Button>
      </div>
    </div>
  )
}
