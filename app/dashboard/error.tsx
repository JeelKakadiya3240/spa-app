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
    // Log to help debugging in the browser console
    // In production you may send this to an error reporting service.
    console.error("Dashboard error:", error)
  }, [error])

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="max-w-prose text-center text-sm text-muted-foreground">
        We couldn&apos;t load the dashboard. Try again or contact an administrator if the issue persists.
      </p>
      <div className="flex gap-2">
        <Button onClick={() => reset()}>Try again</Button>
        <Button variant="outline" onClick={() => (window.location.href = "/login")}>
          Go to login
        </Button>
      </div>
      {error?.message ? (
        <pre className="mt-4 max-w-[80ch] overflow-auto rounded bg-muted p-3 text-xs">{error.message}</pre>
      ) : null}
    </div>
  )
}
