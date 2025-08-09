"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, CheckCircle, XCircle, RefreshCw, ArrowRight, Home, AlertTriangle, Wrench } from "lucide-react"
import { signIn } from "@/lib/auth"

interface SystemStatus {
  auth: "loading" | "working" | "error"
  database: "loading" | "connected" | "error"
  rls: "loading" | "active" | "error"
}

interface AuthResult {
  success: boolean
  user?: any
  profile?: any
  error?: string
  step?: string
  details?: any
  message?: string
}

export default function DebugLoginPage() {
  const [email, setEmail] = useState("admin@jsospa.com")
  const [password, setPassword] = useState("password123")
  const [isLoading, setIsLoading] = useState(false)
  const [isFixing, setIsFixing] = useState(false)
  const [authResult, setAuthResult] = useState<AuthResult | null>(null)
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    auth: "loading",
    database: "loading",
    rls: "loading",
  })
  const [debugSteps, setDebugSteps] = useState<
    Array<{
      step: string
      status: "pending" | "success" | "error" | "warning"
      message: string
      details?: any
    }>
  >([])
  const router = useRouter()

  // Check system status on component mount
  useEffect(() => {
    checkSystemStatus()
  }, [])

  const checkSystemStatus = async () => {
    setSystemStatus({
      auth: "loading",
      database: "loading",
      rls: "loading",
    })

    try {
      // Check database connection
      const dbResponse = await fetch("/api/debug/database")
      const dbData = await dbResponse.json()

      // Check RLS policies
      const rlsResponse = await fetch("/api/debug/rls")
      const rlsData = await rlsResponse.json()

      // Check authentication system with test credentials
      const authResponse = await fetch("/api/debug/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@jsospa.com", password: "password123" }),
      })
      const authData = await authResponse.json()

      setSystemStatus({
        auth: authData.success ? "working" : "error",
        database: dbData.connected ? "connected" : "error",
        rls: rlsData.policies_active ? "active" : "error",
      })
    } catch (error) {
      console.error("System status check failed:", error)
      setSystemStatus({
        auth: "error",
        database: "error",
        rls: "error",
      })
    }
  }

  const testAuthentication = async () => {
    setIsLoading(true)
    setAuthResult(null)
    setDebugSteps([])

    try {
      console.log("🔐 Testing authentication...")

      // Add initial step
      setDebugSteps([
        {
          step: "initialization",
          status: "success",
          message: `Starting authentication test for: ${email}`,
        },
      ])

      // Use the corrected signIn function
      const result = await signIn({ email, password })

      console.log("🔐 Authentication result:", result)
      setAuthResult(result)

      // Update debug steps based on result
      if (result.success) {
        setDebugSteps((prev) => [
          ...prev,
          {
            step: "authentication",
            status: "success",
            message: "Authentication completed successfully!",
            details: result.user,
          },
        ])
      } else {
        setDebugSteps((prev) => [
          ...prev,
          {
            step: result.step || "unknown",
            status: "error",
            message: result.error || "Authentication failed",
            details: result.details,
          },
        ])
      }
    } catch (error) {
      console.error("❌ Authentication test error:", error)
      setAuthResult({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
        step: "client_error",
      })

      setDebugSteps((prev) => [
        ...prev,
        {
          step: "client_error",
          status: "error",
          message: "Client-side error occurred",
          details: error,
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const testDirectDatabaseQuery = async () => {
    try {
      console.log("🔍 Testing direct database query...")

      setDebugSteps((prev) => [
        ...prev,
        {
          step: "database_test",
          status: "pending",
          message: "Testing direct database access...",
        },
      ])

      const response = await fetch("/api/debug/user-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      setDebugSteps((prev) => [
        ...prev,
        {
          step: "database_test",
          status: data.success ? "success" : "error",
          message: data.success ? "Database query successful" : `Database error: ${data.error}`,
          details: data,
        },
      ])
    } catch (error) {
      setDebugSteps((prev) => [
        ...prev,
        {
          step: "database_test",
          status: "error",
          message: "Database test failed",
          details: error,
        },
      ])
    }
  }

  const fixRLSPolicies = async () => {
    setIsFixing(true)
    try {
      console.log("🔧 Fixing RLS policies...")

      setDebugSteps((prev) => [
        ...prev,
        {
          step: "rls_fix",
          status: "pending",
          message: "Fixing RLS policies...",
        },
      ])

      const response = await fetch("/api/debug/fix-rls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })

      const data = await response.json()

      setDebugSteps((prev) => [
        ...prev,
        {
          step: "rls_fix",
          status: data.success ? "success" : "error",
          message: data.success ? "RLS policies fixed successfully!" : `RLS fix failed: ${data.error}`,
          details: data,
        },
      ])

      if (data.success) {
        // Refresh system status after fixing
        setTimeout(() => {
          checkSystemStatus()
        }, 1000)
      }
    } catch (error) {
      setDebugSteps((prev) => [
        ...prev,
        {
          step: "rls_fix",
          status: "error",
          message: "RLS fix failed",
          details: error,
        },
      ])
    } finally {
      setIsFixing(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "loading":
        return <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
      case "working":
      case "connected":
      case "active":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <XCircle className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "loading":
        return "Checking..."
      case "working":
        return "Working"
      case "connected":
        return "Connected"
      case "active":
        return "Active"
      case "error":
        return "Error"
      default:
        return "Unknown"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "working":
      case "connected":
      case "active":
        return "border-l-green-500"
      case "error":
        return "border-l-red-500"
      default:
        return "border-l-gray-300"
    }
  }

  const getStepIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      default:
        return <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
    }
  }

  const hasRLSError =
    authResult?.error?.includes("infinite recursion") || debugSteps.some((step) => step.details?.code === "42P17")

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">Authentication Debug Dashboard</h1>
          <p className="mt-2 text-gray-600">Comprehensive authentication and database diagnostics</p>
        </div>

        {/* RLS Error Alert */}
        {hasRLSError && (
          <Card className="border-l-4 border-l-red-500 bg-red-50">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <XCircle className="h-5 w-5 text-red-500 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-medium text-red-800">RLS Policy Issue Detected</h3>
                  <p className="text-sm text-red-700 mt-1">
                    Infinite recursion detected in Row Level Security policies. This needs to be fixed before
                    authentication will work.
                  </p>
                  <Button
                    onClick={fixRLSPolicies}
                    disabled={isFixing}
                    className="mt-3 bg-red-600 hover:bg-red-700"
                    size="sm"
                  >
                    {isFixing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Fixing...
                      </>
                    ) : (
                      <>
                        <Wrench className="mr-2 h-4 w-4" />
                        Fix RLS Policies
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* System Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className={`border-l-4 ${getStatusColor(systemStatus.auth)}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Authentication</p>
                  <p className="text-2xl font-bold text-gray-900">{getStatusText(systemStatus.auth)}</p>
                </div>
                {getStatusIcon(systemStatus.auth)}
              </div>
            </CardContent>
          </Card>

          <Card className={`border-l-4 ${getStatusColor(systemStatus.database)}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Database</p>
                  <p className="text-2xl font-bold text-gray-900">{getStatusText(systemStatus.database)}</p>
                </div>
                {getStatusIcon(systemStatus.database)}
              </div>
            </CardContent>
          </Card>

          <Card className={`border-l-4 ${getStatusColor(systemStatus.rls)}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">RLS Policies</p>
                  <p className="text-2xl font-bold text-gray-900">{getStatusText(systemStatus.rls)}</p>
                </div>
                {getStatusIcon(systemStatus.rls)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Authentication Test */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">🔐 Authentication Test</CardTitle>
            <CardDescription>Test the complete authentication flow with your credentials</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@jsospa.com"
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="password123"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={testAuthentication} disabled={isLoading} className="flex-1">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Testing...
                  </>
                ) : (
                  "Test Authentication"
                )}
              </Button>
              <Button variant="outline" onClick={testDirectDatabaseQuery} disabled={isLoading}>
                Test Database
              </Button>
              <Button variant="outline" onClick={checkSystemStatus} disabled={isLoading}>
                <RefreshCw className="h-4 w-4" />
                Refresh Status
              </Button>
            </div>

            {/* Debug Steps */}
            {debugSteps.length > 0 && (
              <div className="mt-6">
                <h3 className="text-lg font-medium mb-4">Debug Steps:</h3>
                <div className="space-y-2">
                  {debugSteps.map((step, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 border rounded-lg">
                      {getStepIcon(step.status)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900">{step.step}</span>
                          <Badge
                            variant={
                              step.status === "success"
                                ? "default"
                                : step.status === "error"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {step.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{step.message}</p>
                        {step.details && (
                          <details className="mt-2">
                            <summary className="cursor-pointer text-xs text-gray-500 hover:text-gray-700">
                              ▼ View Details
                            </summary>
                            <pre className="mt-1 p-2 bg-white border rounded text-xs overflow-auto max-h-32">
                              {JSON.stringify(step.details, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Authentication Results */}
            {authResult && (
              <div className="mt-6">
                <h3 className="text-lg font-medium mb-4">Final Result:</h3>

                {authResult.success ? (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="h-5 w-5 text-green-500" />
                      <span className="font-medium text-green-800">Authentication Successful!</span>
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        {authResult.user?.role || "Unknown Role"}
                      </Badge>
                    </div>

                    <div className="text-sm text-green-700 space-y-1">
                      <p>
                        <strong>User ID:</strong> {authResult.user?.id}
                      </p>
                      <p>
                        <strong>Email:</strong> {authResult.user?.email}
                      </p>
                      <p>
                        <strong>Full Name:</strong> {authResult.user?.full_name}
                      </p>
                      <p>
                        <strong>Active:</strong> {authResult.user?.is_active ? "Yes" : "No"}
                      </p>
                    </div>

                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm text-green-700 hover:text-green-800">
                        ▼ View Full Profile
                      </summary>
                      <pre className="mt-2 p-2 bg-white border rounded text-xs overflow-auto">
                        {JSON.stringify(authResult.user, null, 2)}
                      </pre>
                    </details>
                  </div>
                ) : (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <XCircle className="h-5 w-5 text-red-500" />
                      <span className="font-medium text-red-800">Authentication Failed</span>
                      {authResult.step && <Badge variant="destructive">Failed at: {authResult.step}</Badge>}
                    </div>
                    <p className="text-red-700 mb-2">{authResult.error}</p>

                    {authResult.details && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-sm text-red-700 hover:text-red-800">
                          ▼ View Error Details
                        </summary>
                        <pre className="mt-2 p-2 bg-white border rounded text-xs overflow-auto">
                          {JSON.stringify(authResult.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button
                variant="outline"
                onClick={() => router.push("/login")}
                className="flex items-center justify-center gap-2"
              >
                <ArrowRight className="h-4 w-4" />
                Open Login Page
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/dashboard")}
                className="flex items-center justify-center gap-2"
              >
                <Home className="h-4 w-4" />
                Open Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
