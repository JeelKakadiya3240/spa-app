"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Database,
  Server,
  Users,
  MapPin,
  Stethoscope,
  Calendar,
  UserCheck,
  Building,
  Package,
  ShoppingCart,
  Clock,
  Activity,
} from "lucide-react"

interface SystemCheck {
  name: string
  status: "success" | "error" | "warning" | "loading"
  message: string
  responseTime?: number
  details?: string
  solution?: string
}

interface SystemStats {
  users: number
  locations: number
  treatments: number
  appointments: number
  clients: number
  rooms: number
  packages: number
  products: number
}

export default function SystemStatusPage() {
  const [checks, setChecks] = useState<SystemCheck[]>([])
  const [stats, setStats] = useState<SystemStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const runSystemChecks = async () => {
    setLoading(true)
    const newChecks: SystemCheck[] = []

    // API endpoints to test
    const apiTests = [
      { name: "Users", endpoint: "/api/users", icon: Users },
      { name: "Locations", endpoint: "/api/locations", icon: MapPin },
      { name: "Treatments", endpoint: "/api/treatments", icon: Stethoscope },
      { name: "Appointments", endpoint: "/api/appointments", icon: Calendar },
      { name: "Clients", endpoint: "/api/clients", icon: UserCheck },
      { name: "Rooms", endpoint: "/api/rooms", icon: Building },
      { name: "Room Bookings", endpoint: "/api/room-bookings", icon: Calendar },
      { name: "Equipment", endpoint: "/api/equipment", icon: Server },
      { name: "Products", endpoint: "/api/products", icon: ShoppingCart },
    ]

    // Test each API endpoint
    for (const test of apiTests) {
      try {
        const startTime = Date.now()
        const response = await fetch(test.endpoint)
        const responseTime = Date.now() - startTime
        const data = await response.json()

        if (response.ok) {
          newChecks.push({
            name: test.name,
            status: "success",
            message: `API responding normally`,
            responseTime,
            details: `${data.count || data.data?.length || 0} records found`,
          })
        } else {
          newChecks.push({
            name: test.name,
            status: "error",
            message: `HTTP ${response.status}: ${data.error || "Unknown error"}`,
            responseTime,
            details: data.details || "No additional details available",
            solution: getSolution(test.name, response.status, data.error),
          })
        }
      } catch (error) {
        newChecks.push({
          name: test.name,
          status: "error",
          message: "Connection failed",
          details: error instanceof Error ? error.message : "Unknown error",
          solution: "Check network connection and server status",
        })
      }
    }

    // Collect system statistics
    try {
      const statsData: SystemStats = {
        users: 0,
        locations: 0,
        treatments: 0,
        appointments: 0,
        clients: 0,
        rooms: 0,
        packages: 0,
        products: 0,
      }

      // Fetch counts from successful API calls
      for (const check of newChecks) {
        if (check.status === "success" && check.details) {
          const count = Number.parseInt(check.details.split(" ")[0]) || 0
          const name = check.name.toLowerCase().replace(" ", "_")
          if (name in statsData) {
            statsData[name as keyof SystemStats] = count
          }
        }
      }

      setStats(statsData)
    } catch (error) {
      console.error("Error collecting stats:", error)
    }

    setChecks(newChecks)
    setLastUpdated(new Date())
    setLoading(false)
  }

  const getSolution = (apiName: string, status: number, error: string): string => {
    if (status === 403) {
      return `Check authentication and permissions for ${apiName} API. Verify Supabase service role key is configured correctly.`
    }
    if (status === 404) {
      return `${apiName} API endpoint not found. Check if the route file exists and is properly configured.`
    }
    if (status === 500) {
      return `Server error in ${apiName} API. Check server logs and database connection.`
    }
    if (error?.includes("Missing required environment variables")) {
      return "Configure Supabase environment variables: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"
    }
    if (error?.includes("Database connection failed")) {
      return "Check Supabase database connection and ensure tables exist. Run database setup scripts if needed."
    }
    return `Review ${apiName} API configuration and check server logs for detailed error information.`
  }

  useEffect(() => {
    runSystemChecks()
  }, [])

  const successCount = checks.filter((c) => c.status === "success").length
  const errorCount = checks.filter((c) => c.status === "error").length
  const warningCount = checks.filter((c) => c.status === "warning").length
  const totalCount = checks.length

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      default:
        return <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return (
          <Badge variant="default" className="bg-green-500">
            Success
          </Badge>
        )
      case "error":
        return <Badge variant="destructive">Error</Badge>
      case "warning":
        return (
          <Badge variant="secondary" className="bg-yellow-500">
            Warning
          </Badge>
        )
      default:
        return <Badge variant="outline">Loading</Badge>
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Status</h1>
          <p className="text-muted-foreground">Real-time system health monitoring and diagnostics</p>
        </div>
        <Button onClick={runSystemChecks} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {totalCount > 0 ? `${successCount}/${totalCount}` : "0/0"}
            </div>
            <p className="text-xs text-muted-foreground">
              {totalCount > 0 ? `${Math.round((successCount / totalCount) * 100)}% uptime` : "No data"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats ? Object.values(stats).reduce((a, b) => a + b, 0) : 0}</div>
            <p className="text-xs text-muted-foreground">Across all system entities</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Errors</CardTitle>
            <XCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${errorCount > 0 ? "text-red-600" : "text-green-600"}`}>
              {errorCount}
            </div>
            <p className="text-xs text-muted-foreground">
              {errorCount > 0 ? "Need attention" : "All systems operational"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Updated</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lastUpdated ? lastUpdated.toLocaleTimeString() : "--:--:--"}</div>
            <p className="text-xs text-muted-foreground">{lastUpdated ? lastUpdated.toLocaleDateString() : "Never"}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="detailed">Detailed Results</TabsTrigger>
          <TabsTrigger value="statistics">Statistics</TabsTrigger>
          <TabsTrigger value="solutions">Solutions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4">
            {checks.map((check, index) => (
              <Card key={index}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(check.status)}
                    <CardTitle className="text-base">{check.name}</CardTitle>
                  </div>
                  <div className="flex items-center space-x-2">
                    {check.responseTime && (
                      <span className="text-sm text-muted-foreground">{check.responseTime}ms</span>
                    )}
                    {getStatusBadge(check.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{check.message}</p>
                  {check.details && <p className="text-xs text-muted-foreground mt-1">{check.details}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="detailed" className="space-y-4">
          <div className="space-y-4">
            {checks
              .filter((c) => c.status === "error")
              .map((check, index) => (
                <Alert key={index} variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>{check.name}:</strong> {check.message}
                    {check.details && (
                      <div className="mt-2 text-sm">
                        <strong>Details:</strong> {check.details}
                      </div>
                    )}
                    {check.solution && (
                      <div className="mt-2 text-sm">
                        <strong>Solution:</strong> {check.solution}
                      </div>
                    )}
                  </AlertDescription>
                </Alert>
              ))}

            {checks
              .filter((c) => c.status === "warning")
              .map((check, index) => (
                <Alert key={index}>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>{check.name}:</strong> {check.message}
                    {check.details && (
                      <div className="mt-2 text-sm">
                        <strong>Details:</strong> {check.details}
                      </div>
                    )}
                  </AlertDescription>
                </Alert>
              ))}
          </div>
        </TabsContent>

        <TabsContent value="statistics" className="space-y-4">
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Users</CardTitle>
                  <Users className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.users}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Locations</CardTitle>
                  <MapPin className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.locations}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Treatments</CardTitle>
                  <Stethoscope className="h-4 w-4 text-purple-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.treatments}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Appointments</CardTitle>
                  <Calendar className="h-4 w-4 text-orange-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.appointments}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Clients</CardTitle>
                  <UserCheck className="h-4 w-4 text-cyan-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.clients}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Rooms</CardTitle>
                  <Building className="h-4 w-4 text-indigo-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.rooms}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Packages</CardTitle>
                  <Package className="h-4 w-4 text-pink-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.packages}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Products</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-emerald-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.products}</div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="solutions" className="space-y-4">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Common Issues & Solutions</CardTitle>
                <CardDescription>Step-by-step solutions for frequently encountered problems</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold text-red-600">HTTP 403 Errors</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Usually indicates authentication or permission issues
                  </p>
                  <ul className="text-sm space-y-1 ml-4">
                    <li>• Check Supabase service role key configuration</li>
                    <li>• Verify environment variables are set correctly</li>
                    <li>• Ensure database policies allow service role access</li>
                  </ul>
                </div>

                <Separator />

                <div>
                  <h4 className="font-semibold text-yellow-600">Zero Records Found</h4>
                  <p className="text-sm text-muted-foreground mb-2">Database tables exist but contain no data</p>
                  <ul className="text-sm space-y-1 ml-4">
                    <li>• Run the sample data population script</li>
                    <li>• Check database connection and table structure</li>
                    <li>• Verify data insertion permissions</li>
                  </ul>
                </div>

                <Separator />

                <div>
                  <h4 className="font-semibold text-blue-600">Database Connection Issues</h4>
                  <p className="text-sm text-muted-foreground mb-2">Cannot connect to Supabase database</p>
                  <ul className="text-sm space-y-1 ml-4">
                    <li>• Verify Supabase project URL and keys</li>
                    <li>• Check network connectivity</li>
                    <li>• Ensure Supabase project is active</li>
                  </ul>
                </div>

                <Separator />

                <div>
                  <h4 className="font-semibold text-green-600">Quick Actions</h4>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Button variant="outline" size="sm" asChild>
                      <a href="/user-guide">View User Guide</a>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <a href="/test-all-apis">Test All APIs</a>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <a href="/system-overview">System Overview</a>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
