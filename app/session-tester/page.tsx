"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { CheckCircle, XCircle, AlertCircle, RefreshCw, User, Database, Shield } from "lucide-react"
import { signIn, getCurrentUser, signOut } from "@/lib/auth"
import { isDevelopmentMode, isV0Environment, mockUsers, mockStats } from "@/lib/dev-mode"

interface SystemCheck {
  name: string
  status: "success" | "error" | "warning"
  message: string
  details?: string
}

export default function SessionTesterPage() {
  const [checks, setChecks] = useState<SystemCheck[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)

  const runSystemChecks = async () => {
    setIsLoading(true)
    const newChecks: SystemCheck[] = []

    // Environment checks
    const devMode = isDevelopmentMode()
    const v0Mode = isV0Environment()

    newChecks.push({
      name: "Development Mode",
      status: devMode ? "success" : "warning",
      message: devMode ? "Development mode active" : "Production mode detected",
      details: `v0 Environment: ${v0Mode}`,
    })

    // Mock data checks
    newChecks.push({
      name: "Mock Users",
      status: mockUsers.length > 0 ? "success" : "error",
      message: `${mockUsers.length} mock users available`,
      details: mockUsers.map((u) => `${u.email} (${u.role})`).join(", "),
    })

    newChecks.push({
      name: "Mock Data",
      status: "success",
      message: "Mock statistics and appointments loaded",
      details: `Today's appointments: ${mockStats.todayAppointments}, Active clients: ${mockStats.activeClients}`,
    })

    // Authentication checks
    try {
      const userResult = await getCurrentUser()
      newChecks.push({
        name: "Current Session",
        status: userResult.success ? "success" : "warning",
        message: userResult.success ? `Logged in as ${userResult.user?.email}` : "No active session",
        details: userResult.success ? `Role: ${userResult.user?.role}` : userResult.error,
      })
      setCurrentUser(userResult.success ? userResult.user : null)
    } catch (error) {
      newChecks.push({
        name: "Current Session",
        status: "error",
        message: "Session check failed",
        details: error instanceof Error ? error.message : "Unknown error",
      })
    }

    // Local storage check
    if (typeof window !== "undefined") {
      const sessionData = localStorage.getItem("mock_session")
      newChecks.push({
        name: "Local Storage",
        status: sessionData ? "success" : "warning",
        message: sessionData ? "Session data found" : "No session data",
        details: sessionData ? "Mock session stored locally" : "No stored session",
      })
    }

    setChecks(newChecks)
    setIsLoading(false)
  }

  const testLogin = async (email: string) => {
    try {
      const result = await signIn(email, "password123")
      if (result.success) {
        alert(`✅ Login successful for ${email}`)
        runSystemChecks() // Refresh checks
      } else {
        alert(`❌ Login failed: ${result.error}`)
      }
    } catch (error) {
      alert(`❌ Login error: ${error}`)
    }
  }

  const testLogout = async () => {
    try {
      await signOut()
      alert("✅ Logout successful")
      runSystemChecks() // Refresh checks
    } catch (error) {
      alert(`❌ Logout error: ${error}`)
    }
  }

  useEffect(() => {
    runSystemChecks()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />
    }
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Session Tester</h1>
        <p className="text-muted-foreground">
          Test authentication, session management, and system status for the spa management system.
        </p>
      </div>

      <div className="grid gap-6">
        {/* System Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              System Status
            </CardTitle>
            <CardDescription>Current system health and configuration</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex justify-between items-center mb-4">
              <Badge variant={isDevelopmentMode() ? "default" : "secondary"}>
                {isDevelopmentMode() ? "Development Mode" : "Production Mode"}
              </Badge>
              <Button onClick={runSystemChecks} disabled={isLoading} size="sm" variant="outline">
                {isLoading ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Refresh
              </Button>
            </div>

            <div className="space-y-3">
              {checks.map((check, index) => (
                <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                  {getStatusIcon(check.status)}
                  <div className="flex-1">
                    <div className="font-medium">{check.name}</div>
                    <div className="text-sm text-muted-foreground">{check.message}</div>
                    {check.details && (
                      <div className="text-xs text-muted-foreground mt-1 font-mono">{check.details}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Current Session */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Current Session
            </CardTitle>
            <CardDescription>Active user session information</CardDescription>
          </CardHeader>
          <CardContent>
            {currentUser ? (
              <div className="space-y-3">
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    Logged in as <strong>{currentUser.email}</strong> ({currentUser.role})
                  </AlertDescription>
                </Alert>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <strong>Name:</strong> {currentUser.full_name}
                  </div>
                  <div>
                    <strong>Role:</strong> {currentUser.role}
                  </div>
                  <div>
                    <strong>Status:</strong> {currentUser.is_active ? "Active" : "Inactive"}
                  </div>
                  <div>
                    <strong>ID:</strong> {currentUser.id}
                  </div>
                </div>
                <Button onClick={testLogout} variant="outline" size="sm">
                  Sign Out
                </Button>
              </div>
            ) : (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No active session. Use the test accounts below to sign in.</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Test Accounts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Test Authentication
            </CardTitle>
            <CardDescription>Test login with different user roles</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {mockUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">{user.email}</div>
                    <div className="text-sm text-muted-foreground">
                      {user.full_name} • {user.role}
                    </div>
                  </div>
                  <Button onClick={() => testLogin(user.email)} size="sm" variant="outline">
                    Test Login
                  </Button>
                </div>
              ))}
            </div>

            <Separator className="my-4" />

            <div className="text-sm text-muted-foreground">
              <strong>Password for all test accounts:</strong> password123
            </div>
          </CardContent>
        </Card>

        {/* Navigation Links */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Navigation</CardTitle>
            <CardDescription>Test different parts of the application</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <Button variant="outline" onClick={() => (window.location.href = "/login")}>
                Login Page
              </Button>
              <Button variant="outline" onClick={() => (window.location.href = "/dashboard")}>
                Dashboard
              </Button>
              <Button variant="outline" onClick={() => (window.location.href = "/admin/locations")}>
                Admin Locations
              </Button>
              <Button variant="outline" onClick={() => (window.location.href = "/users")}>
                Users
              </Button>
              <Button variant="outline" onClick={() => (window.location.href = "/clients")}>
                Clients
              </Button>
              <Button variant="outline" onClick={() => (window.location.href = "/")}>
                Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
