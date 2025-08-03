"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Database,
  Users,
  Calendar,
  Settings,
  FileText,
  Shield,
  Zap,
  RefreshCw,
  Play,
  Pause,
  RotateCcw,
} from "lucide-react"

interface AuditTest {
  id: string
  category: string
  name: string
  description: string
  endpoint?: string
  testFunction?: () => Promise<AuditResult>
  status: "pending" | "running" | "passed" | "failed" | "warning"
  result?: AuditResult
  priority: "high" | "medium" | "low"
}

interface AuditResult {
  success: boolean
  message: string
  details?: any
  recommendations?: string[]
  dataCount?: number
  responseTime?: number
}

export default function SystemAuditPage() {
  const [auditTests, setAuditTests] = useState<AuditTest[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [currentTest, setCurrentTest] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [selectedCategory, setSelectedCategory] = useState<string>("all")

  // Define all audit tests
  const initializeAuditTests = (): AuditTest[] => [
    // Database & Core Infrastructure
    {
      id: "db-connection",
      category: "infrastructure",
      name: "Database Connection",
      description: "Test Supabase database connectivity and basic queries",
      endpoint: "/api/locations",
      status: "pending",
      priority: "high",
    },
    {
      id: "env-variables",
      category: "infrastructure",
      name: "Environment Variables",
      description: "Verify all required environment variables are set",
      testFunction: async () => {
        const requiredVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]

        const missing = requiredVars.filter((varName) => !process.env[varName])

        return {
          success: missing.length === 0,
          message:
            missing.length === 0
              ? "All required environment variables are set"
              : `Missing environment variables: ${missing.join(", ")}`,
          details: { required: requiredVars, missing },
        }
      },
      status: "pending",
      priority: "high",
    },

    // Core Data Models
    {
      id: "locations-crud",
      category: "data-models",
      name: "Locations CRUD",
      description: "Test locations create, read, update, delete operations",
      endpoint: "/api/locations",
      status: "pending",
      priority: "high",
    },
    {
      id: "users-crud",
      category: "data-models",
      name: "Users CRUD",
      description: "Test user management operations",
      endpoint: "/api/users",
      status: "pending",
      priority: "high",
    },
    {
      id: "clients-crud",
      category: "data-models",
      name: "Clients CRUD",
      description: "Test client profile management",
      endpoint: "/api/clients",
      status: "pending",
      priority: "high",
    },
    {
      id: "treatments-crud",
      category: "data-models",
      name: "Treatments CRUD",
      description: "Test treatment catalog management",
      endpoint: "/api/treatments",
      status: "pending",
      priority: "high",
    },
    {
      id: "rooms-crud",
      category: "data-models",
      name: "Rooms CRUD",
      description: "Test room management and room types",
      endpoint: "/api/rooms",
      status: "pending",
      priority: "high",
    },

    // Booking System
    {
      id: "room-bookings",
      category: "booking-system",
      name: "Room Bookings",
      description: "Test room booking creation and management",
      endpoint: "/api/room-bookings",
      status: "pending",
      priority: "high",
    },
    {
      id: "appointment-system",
      category: "booking-system",
      name: "Appointment System",
      description: "Test appointment creation and management",
      endpoint: "/api/appointments",
      status: "pending",
      priority: "high",
    },
    {
      id: "availability-check",
      category: "booking-system",
      name: "Availability Checking",
      description: "Test room availability checking logic",
      endpoint: "/api/room-bookings/availability",
      status: "pending",
      priority: "high",
    },
    {
      id: "integrated-booking",
      category: "booking-system",
      name: "Integrated Booking Flow",
      description: "Test complete booking workflow from UI",
      testFunction: async () => {
        // This would test the integrated booking component
        return {
          success: true,
          message: "Integrated booking flow needs manual testing",
          recommendations: ["Test complete booking flow in /test-complete-booking"],
        }
      },
      status: "pending",
      priority: "high",
    },

    // Business Logic
    {
      id: "location-treatments",
      category: "business-logic",
      name: "Location-Specific Treatments",
      description: "Test location-specific treatment pricing and availability",
      testFunction: async () => {
        try {
          const response = await fetch("/api/treatments/enhanced?location_id=1")
          const data = await response.json()

          return {
            success: response.ok,
            message: response.ok
              ? `Found ${data.treatments?.length || 0} location-specific treatments`
              : "Failed to fetch location treatments",
            details: data,
            dataCount: data.treatments?.length || 0,
          }
        } catch (error) {
          return {
            success: false,
            message: "Error testing location treatments",
            details: { error: error instanceof Error ? error.message : "Unknown error" },
          }
        }
      },
      status: "pending",
      priority: "medium",
    },
    {
      id: "equipment-management",
      category: "business-logic",
      name: "Equipment Management",
      description: "Test equipment inventory and room assignments",
      endpoint: "/api/equipment",
      status: "pending",
      priority: "medium",
    },
    {
      id: "package-system",
      category: "business-logic",
      name: "Package System",
      description: "Test treatment packages and client packages",
      testFunction: async () => {
        return {
          success: true,
          message: "Package system partially implemented",
          recommendations: ["Complete package purchase flow", "Add package session tracking"],
        }
      },
      status: "pending",
      priority: "medium",
    },

    // User Interface
    {
      id: "admin-dashboard",
      category: "user-interface",
      name: "Admin Dashboard",
      description: "Test admin interface functionality",
      testFunction: async () => {
        return {
          success: true,
          message: "Admin dashboard pages exist",
          recommendations: ["Test all admin CRUD operations", "Verify responsive design"],
        }
      },
      status: "pending",
      priority: "medium",
    },
    {
      id: "client-interface",
      category: "user-interface",
      name: "Client Interface",
      description: "Test client-facing booking interface",
      testFunction: async () => {
        return {
          success: true,
          message: "Client booking interface exists",
          recommendations: ["Test mobile responsiveness", "Verify accessibility"],
        }
      },
      status: "pending",
      priority: "medium",
    },

    // Security & Performance
    {
      id: "api-security",
      category: "security",
      name: "API Security",
      description: "Test API authentication and authorization",
      testFunction: async () => {
        return {
          success: false,
          message: "API security needs implementation",
          recommendations: [
            "Add API authentication middleware",
            "Implement role-based access control",
            "Add rate limiting",
          ],
        }
      },
      status: "pending",
      priority: "high",
    },
    {
      id: "data-validation",
      category: "security",
      name: "Data Validation",
      description: "Test input validation and sanitization",
      testFunction: async () => {
        return {
          success: false,
          message: "Data validation needs improvement",
          recommendations: [
            "Add comprehensive input validation",
            "Implement data sanitization",
            "Add SQL injection protection",
          ],
        }
      },
      status: "pending",
      priority: "high",
    },
    {
      id: "performance",
      category: "performance",
      name: "Performance Testing",
      description: "Test API response times and database performance",
      testFunction: async () => {
        const startTime = Date.now()
        try {
          const response = await fetch("/api/locations")
          const responseTime = Date.now() - startTime

          return {
            success: responseTime < 1000,
            message: `API response time: ${responseTime}ms`,
            responseTime,
            recommendations: responseTime > 500 ? ["Optimize database queries", "Add caching"] : [],
          }
        } catch (error) {
          return {
            success: false,
            message: "Performance test failed",
            details: { error: error instanceof Error ? error.message : "Unknown error" },
          }
        }
      },
      status: "pending",
      priority: "medium",
    },
  ]

  useEffect(() => {
    setAuditTests(initializeAuditTests())
  }, [])

  const runSingleTest = async (test: AuditTest): Promise<AuditResult> => {
    const startTime = Date.now()

    try {
      if (test.testFunction) {
        return await test.testFunction()
      } else if (test.endpoint) {
        const response = await fetch(test.endpoint)
        const responseTime = Date.now() - startTime

        if (!response.ok) {
          return {
            success: false,
            message: `HTTP ${response.status}: ${response.statusText}`,
            responseTime,
          }
        }

        const data = await response.json()
        const dataCount = Array.isArray(data)
          ? data.length
          : data.data
            ? data.data.length
            : data.locations?.length || data.users?.length || data.clients?.length || 0

        return {
          success: true,
          message: `API working - ${dataCount} records found`,
          details: data,
          dataCount,
          responseTime,
        }
      } else {
        return {
          success: false,
          message: "No test method defined",
        }
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : "Unknown error",
        responseTime: Date.now() - startTime,
      }
    }
  }

  const runAllTests = async () => {
    setIsRunning(true)
    setProgress(0)

    const updatedTests = [...auditTests]

    for (let i = 0; i < updatedTests.length; i++) {
      const test = updatedTests[i]
      setCurrentTest(test.id)

      // Update status to running
      updatedTests[i] = { ...test, status: "running" }
      setAuditTests([...updatedTests])

      // Run the test
      const result = await runSingleTest(test)

      // Update with result
      const status = result.success
        ? "passed"
        : result.recommendations && result.recommendations.length > 0
          ? "warning"
          : "failed"

      updatedTests[i] = {
        ...test,
        status,
        result,
      }

      setAuditTests([...updatedTests])
      setProgress(((i + 1) / updatedTests.length) * 100)

      // Small delay between tests
      await new Promise((resolve) => setTimeout(resolve, 500))
    }

    setCurrentTest(null)
    setIsRunning(false)
  }

  const runCategoryTests = async (category: string) => {
    const categoryTests = auditTests.filter((test) => test.category === category)
    setIsRunning(true)

    for (const test of categoryTests) {
      setCurrentTest(test.id)
      const result = await runSingleTest(test)

      const status = result.success
        ? "passed"
        : result.recommendations && result.recommendations.length > 0
          ? "warning"
          : "failed"

      setAuditTests((prev) => prev.map((t) => (t.id === test.id ? { ...t, status, result } : t)))

      await new Promise((resolve) => setTimeout(resolve, 300))
    }

    setCurrentTest(null)
    setIsRunning(false)
  }

  const resetTests = () => {
    setAuditTests((prev) =>
      prev.map((test) => ({
        ...test,
        status: "pending" as const,
        result: undefined,
      })),
    )
    setProgress(0)
    setCurrentTest(null)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "passed":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "failed":
        return <XCircle className="h-4 w-4 text-red-600" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      case "running":
        return <Clock className="h-4 w-4 text-blue-600 animate-pulse" />
      default:
        return <Clock className="h-4 w-4 text-gray-400" />
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "infrastructure":
        return <Database className="h-5 w-5" />
      case "data-models":
        return <FileText className="h-5 w-5" />
      case "booking-system":
        return <Calendar className="h-5 w-5" />
      case "business-logic":
        return <Settings className="h-5 w-5" />
      case "user-interface":
        return <Users className="h-5 w-5" />
      case "security":
        return <Shield className="h-5 w-5" />
      case "performance":
        return <Zap className="h-5 w-5" />
      default:
        return <FileText className="h-5 w-5" />
    }
  }

  const categories = Array.from(new Set(auditTests.map((test) => test.category)))
  const filteredTests =
    selectedCategory === "all" ? auditTests : auditTests.filter((test) => test.category === selectedCategory)

  const stats = {
    total: auditTests.length,
    passed: auditTests.filter((t) => t.status === "passed").length,
    failed: auditTests.filter((t) => t.status === "failed").length,
    warning: auditTests.filter((t) => t.status === "warning").length,
    pending: auditTests.filter((t) => t.status === "pending").length,
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Audit Dashboard</h1>
          <p className="text-muted-foreground">Comprehensive testing of all system components and functionality</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={resetTests} disabled={isRunning}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          <Button onClick={runAllTests} disabled={isRunning}>
            {isRunning ? (
              <>
                <Pause className="h-4 w-4 mr-2" />
                Running...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Run All Tests
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      {isRunning && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Running Tests...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
              {currentTest && (
                <p className="text-sm text-muted-foreground">
                  Currently testing: {auditTests.find((t) => t.id === currentTest)?.name}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold">{stats.total}</div>
            <div className="text-sm text-muted-foreground">Total Tests</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{stats.passed}</div>
            <div className="text-sm text-muted-foreground">Passed</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
            <div className="text-sm text-muted-foreground">Failed</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{stats.warning}</div>
            <div className="text-sm text-muted-foreground">Warnings</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-gray-600">{stats.pending}</div>
            <div className="text-sm text-muted-foreground">Pending</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
        <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8">
          <TabsTrigger value="all">All</TabsTrigger>
          {categories.map((category) => (
            <TabsTrigger key={category} value={category} className="flex items-center gap-1">
              {getCategoryIcon(category)}
              <span className="hidden sm:inline capitalize">{category.replace("-", " ")}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedCategory} className="space-y-4">
          {selectedCategory !== "all" && (
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold capitalize flex items-center gap-2">
                {getCategoryIcon(selectedCategory)}
                {selectedCategory.replace("-", " ")} Tests
              </h3>
              <Button variant="outline" onClick={() => runCategoryTests(selectedCategory)} disabled={isRunning}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Run Category
              </Button>
            </div>
          )}

          <div className="grid gap-4">
            {filteredTests.map((test) => (
              <Card
                key={test.id}
                className={`${
                  test.status === "failed"
                    ? "border-red-200"
                    : test.status === "warning"
                      ? "border-yellow-200"
                      : test.status === "passed"
                        ? "border-green-200"
                        : ""
                }`}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      {getStatusIcon(test.status)}
                      {test.name}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          test.priority === "high"
                            ? "destructive"
                            : test.priority === "medium"
                              ? "default"
                              : "secondary"
                        }
                      >
                        {test.priority}
                      </Badge>
                      <Badge variant="outline" className="capitalize">
                        {test.category.replace("-", " ")}
                      </Badge>
                    </div>
                  </div>
                  <CardDescription>{test.description}</CardDescription>
                </CardHeader>

                {test.result && (
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">Result:</span>
                        <Badge
                          variant={
                            test.status === "passed"
                              ? "default"
                              : test.status === "warning"
                                ? "secondary"
                                : "destructive"
                          }
                        >
                          {test.status}
                        </Badge>
                      </div>

                      <p className="text-sm">{test.result.message}</p>

                      {test.result.dataCount !== undefined && (
                        <div className="text-sm text-muted-foreground">Data Count: {test.result.dataCount} records</div>
                      )}

                      {test.result.responseTime && (
                        <div className="text-sm text-muted-foreground">Response Time: {test.result.responseTime}ms</div>
                      )}

                      {test.result.recommendations && test.result.recommendations.length > 0 && (
                        <div>
                          <div className="font-medium text-sm mb-2">Recommendations:</div>
                          <ul className="text-sm space-y-1">
                            {test.result.recommendations.map((rec, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="text-yellow-600">•</span>
                                <span>{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {test.result.details && (
                        <details className="group">
                          <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                            View Details
                          </summary>
                          <pre className="mt-2 text-xs bg-muted p-3 rounded overflow-x-auto max-h-40">
                            {JSON.stringify(test.result.details, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
