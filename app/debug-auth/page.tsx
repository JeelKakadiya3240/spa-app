"use client"

import { useEffect, useMemo, useState } from "react"
import { StatusCard, type StatusKind } from "@/components/debug/status-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Activity,
  LockKeyhole,
  RefreshCw,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff,
  ExternalLink,
  ChevronDown,
  ChevronRight,
} from "lucide-react"

type StepStatus = "pending" | "success" | "error"

type DebugStep = {
  key: string
  title: string
  status: StepStatus
  details?: any
  open?: boolean
}

export default function DebugAuthDashboard() {
  const [email, setEmail] = useState("admin@jsospa.com")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  const [authStatus, setAuthStatus] = useState<StatusKind>("unknown")
  const [dbStatus, setDbStatus] = useState<StatusKind>("unknown")
  const [rlsStatus, setRlsStatus] = useState<StatusKind>("unknown")

  const [isBusy, setIsBusy] = useState(false)
  const [steps, setSteps] = useState<DebugStep[]>([])
  const [finalResult, setFinalResult] = useState<any>(null)

  const [autoRefresh, setAutoRefresh] = useState<boolean>(() => {
    if (typeof window === "undefined") return true
    const saved = window.localStorage.getItem("debug-auto-refresh")
    return saved ? saved === "1" : true
  })

  const addOrUpdateStep = (partial: Partial<DebugStep> & { key: string }) => {
    setSteps((prev) => {
      const idx = prev.findIndex((s) => s.key === partial.key)
      const current = idx >= 0 ? prev[idx] : ({ key: partial.key, title: partial.key, status: "pending" } as DebugStep)
      const merged: DebugStep = {
        ...current,
        ...partial,
      }
      if (idx >= 0) {
        const clone = prev.slice()
        clone[idx] = merged
        return clone
      }
      return [...prev, merged]
    })
  }

  const refreshStatus = async () => {
    setIsBusy(true)
    try {
      // Database and environment
      const envRes = await fetch("/api/debug/environment", { cache: "no-store" })
      const env = await envRes.json().catch(() => ({}))

      // Determine DB status
      const dbOk =
        !!env?.testResults?.success ||
        (!!env?.envValidation?.isValid && Array.isArray(env?.checks) && env.checks.length > 0)
      setDbStatus(dbOk ? "success" : "error")

      // RLS policies
      const rlsRes = await fetch("/api/debug/rls", { cache: "no-store" })
      const rls = await rlsRes.json().catch(() => ({}))
      const rlsOk = !!rls?.policies_active && rls?.success
      setRlsStatus(rlsOk ? "success" : "error")

      // If we have a remembered auth result, keep it; else unknown until user tests
      if (!finalResult) setAuthStatus("unknown")
    } catch (e) {
      setDbStatus("error")
      setRlsStatus("error")
    } finally {
      setIsBusy(false)
    }
  }

  const testDatabase = async () => {
    setIsBusy(true)
    addOrUpdateStep({ key: "database_test", title: "database_test", status: "pending" })
    try {
      const res = await fetch("/api/debug/environment", { cache: "no-store" })
      const data = await res.json()
      addOrUpdateStep({
        key: "database_test",
        title: "database_test",
        status: data?.testResults?.success ? "success" : "error",
        details: data,
      })
      setDbStatus(data?.testResults?.success ? "success" : "error")
    } catch (e) {
      addOrUpdateStep({
        key: "database_test",
        title: "database_test",
        status: "error",
        details: e instanceof Error ? e.message : e,
      })
      setDbStatus("error")
    } finally {
      setIsBusy(false)
    }
  }

  const testAuth = async () => {
    setIsBusy(true)
    setSteps([])
    setFinalResult(null)

    addOrUpdateStep({
      key: "initialization",
      title: "initialization",
      status: "success",
      details: { message: `Starting authentication test for: ${email}` },
    })

    try {
      const res = await fetch("/api/debug/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()

      // supabase_auth step
      if (data?.tests?.supabase_auth) {
        addOrUpdateStep({
          key: "authentication",
          title: "authentication",
          status: data.tests.supabase_auth.status === "success" ? "success" : "error",
          details: data.tests.supabase_auth,
        })
      } else {
        addOrUpdateStep({
          key: "authentication",
          title: "authentication",
          status: "error",
          details: { message: "No auth test details returned" },
        })
      }

      // profile lookup step
      if (data?.tests?.profile_lookup) {
        addOrUpdateStep({
          key: "profile_lookup",
          title: "profile_lookup",
          status: data.tests.profile_lookup.status === "success" ? "success" : "error",
          details: data.tests.profile_lookup,
        })
      }

      setFinalResult(data)
      setAuthStatus(data?.success ? "success" : "error")
    } catch (e) {
      addOrUpdateStep({
        key: "authentication",
        title: "authentication",
        status: "error",
        details: e instanceof Error ? e.message : e,
      })
      setAuthStatus("error")
    } finally {
      setIsBusy(false)
    }
  }

  useEffect(() => {
    refreshStatus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("debug-auto-refresh", autoRefresh ? "1" : "0")
    }
  }, [autoRefresh])

  useEffect(() => {
    if (!autoRefresh) return
    const id = setInterval(() => {
      refreshStatus()
    }, 15000)
    return () => clearInterval(id)
  }, [autoRefresh])

  const finalBadge = useMemo(() => {
    if (!finalResult) return null
    return finalResult.success ? (
      <Badge className="bg-emerald-100 text-emerald-800">
        <CheckCircle className="mr-1 h-3 w-3" />
        Authentication Successful!
      </Badge>
    ) : (
      <Badge className="bg-red-100 text-red-800">
        <XCircle className="mr-1 h-3 w-3" />
        Authentication Failed
      </Badge>
    )
  }, [finalResult])

  const profileSummary = useMemo(() => {
    const prof = finalResult?.tests?.profile_lookup?.profile
    if (!prof) return null
    return (
      <div className="space-y-1 text-sm">
        <div>
          <strong>User ID:</strong> {prof.id}
        </div>
        <div>
          <strong>Email:</strong> {prof.email}
        </div>
        <div>
          <strong>Full Name:</strong> {prof.full_name}
        </div>
        <div>
          <strong>Role:</strong> {prof.role}
        </div>
        <div>
          <strong>Active:</strong> {prof.is_active ? "Yes" : "No"}
        </div>
      </div>
    )
  }, [finalResult])

  return (
    <main className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Authentication Debug Dashboard</h1>
        <p className="text-muted-foreground">Comprehensive authentication and database diagnostics</p>
        <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4 accent-emerald-600"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              aria-label="Toggle auto refresh"
            />
            Auto refresh every 15s
          </label>
        </div>
      </div>

      {/* Status cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatusCard title="Authentication" status={authStatus} />
        <StatusCard title="Database" status={dbStatus} />
        <StatusCard title="RLS Policies" status={rlsStatus} />
      </div>

      {/* Auth test */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LockKeyhole className="h-5 w-5" />
            Authentication Test
          </CardTitle>
          <CardDescription>Test the complete authentication flow with your credentials</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                type="email"
                inputMode="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-amber-50"
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <div className="flex gap-2">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-amber-50"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={testAuth} disabled={isBusy}>
              {isBusy ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : null}
              Test Authentication
            </Button>
            <Button variant="outline" onClick={testDatabase} disabled={isBusy}>
              Test Database
            </Button>
            <Button variant="outline" onClick={refreshStatus} disabled={isBusy}>
              Refresh Status
            </Button>
          </div>

          <div className="pt-2">
            <div className="font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Debug Steps:
            </div>
            <div className="mt-3 space-y-2">
              {steps.length === 0 ? (
                <div className="text-sm text-muted-foreground">No steps yet. Run a test to see details.</div>
              ) : (
                steps.map((s) => (
                  <StepRow key={s.key} step={s} onToggle={(open) => addOrUpdateStep({ key: s.key, open })} />
                ))
              )}
            </div>
          </div>

          {/* Final Result */}
          {finalResult && (
            <div className="mt-4 space-y-3">
              <div className="font-semibold">Final Result:</div>
              <Alert className={finalResult.success ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"}>
                <AlertDescription className="space-y-2">
                  <div className="flex items-center justify-between">{finalBadge}</div>
                  {profileSummary}
                  <DetailsBlock label="View Full Profile" data={finalResult?.tests?.profile_lookup?.profile} />
                </AlertDescription>
              </Alert>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick actions */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Open common pages to continue debugging</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          <Button
            variant="outline"
            className="justify-between bg-transparent"
            onClick={() => (window.location.href = "/login")}
          >
            Open Login Page
            <ExternalLink className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            className="justify-between bg-transparent"
            onClick={() => (window.location.href = "/dashboard")}
          >
            Open Dashboard
            <ExternalLink className="h-4 w-4" />
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}

function StepRow({
  step,
  onToggle,
}: {
  step: DebugStep
  onToggle: (open: boolean) => void
}) {
  const color =
    step.status === "success"
      ? "bg-green-50 border-green-200"
      : step.status === "pending"
        ? "bg-gray-50 border-gray-200"
        : "bg-red-50 border-red-200"

  const badge =
    step.status === "success" ? (
      <Badge className="bg-green-100 text-green-800">success</Badge>
    ) : step.status === "pending" ? (
      <Badge variant="outline" className="text-gray-600">
        pending
      </Badge>
    ) : (
      <Badge className="bg-red-100 text-red-800">error</Badge>
    )

  return (
    <div className={`rounded-md border p-3 ${color}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="font-medium">{step.title}</div>
          {badge}
        </div>
        {step.details ? (
          <Button variant="ghost" size="sm" onClick={() => onToggle(!step.open)} className="text-muted-foreground">
            {step.open ? (
              <>
                <ChevronDown className="mr-1 h-4 w-4" />
                Hide Details
              </>
            ) : (
              <>
                <ChevronRight className="mr-1 h-4 w-4" />
                View Details
              </>
            )}
          </Button>
        ) : null}
      </div>
      {step.open && step.details ? (
        <>
          <Separator className="my-3" />
          <pre className="max-h-64 overflow-auto rounded bg-white/60 p-3 text-xs">
            {JSON.stringify(step.details, null, 2)}
          </pre>
        </>
      ) : null}
    </div>
  )
}

function DetailsBlock({ label, data }: { label: string; data: any }) {
  const [open, setOpen] = useState(false)
  if (!data) return null
  return (
    <div className="mt-2">
      <Button variant="ghost" size="sm" className="px-0 text-muted-foreground" onClick={() => setOpen((o) => !o)}>
        {open ? <ChevronDown className="mr-1 h-4 w-4" /> : <ChevronRight className="mr-1 h-4 w-4" />}
        {label}
      </Button>
      {open && (
        <pre className="mt-2 max-h-80 overflow-auto rounded border bg-white p-3 text-xs">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  )
}
