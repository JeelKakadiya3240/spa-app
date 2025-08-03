"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Play,
  Database,
  Shield,
  Users,
  Calendar,
  Settings,
  Zap,
  FileText,
} from "lucide-react"

interface TestResult {
  name: string
  description: string
  priority: "low" | "medium" | "high"
  status: "pending" | "running" | "passed" | "failed"
  responseTime?: number
  error?: string
  recommendations?: string[]
  endpoint?: string
}

interface TestCategory {
  id: string
  name: string
  description: string
  icon: any
  tests: TestResult[]
}

export default function SystemAuditPage() {
  const [isRunning, setIsRunning] = useState(false)
  const [categories, setCategories] = useState<TestCategory[]>([
    {
      id: "infrastructure",
      name: "Infrastructure",
      description: "Core system infrastructure",
      icon: Database,
      tests: [
        {
          name: "Database Connection",
          description: "Test database connectivity and health",
          priority: "high",
          status: "pending",
          endpoint: "/api/system/health",
        },
        {
          name: "Environment Variables",
          description: "Verify all required environment variables",
          priority: "high",
          status: "pending",
          endpoint: "/api/system/environment",
        },
      ],
    },
    {
      id: "data-models",
      name: "Data Models",
      description: "Database and data integrity",
      icon: FileText,
      tests: [
        {
          name: "Locations API",
          description: "Test locations data model and API",
          priority: "high",
          status: "pending",
          endpoint: "/api/locations",
        },
        {
          name: "Rooms API",
          description: "Test rooms data model and API",
          priority: "high",
          status: "pending",
          endpoint: "/api/rooms",
        },
        {
          name: "Treatments API",
          description: "Test treatments data model and API",
          priority: "medium",
          status: "pending",
          endpoint: "/api/treatments",
        },
      ],
    },
    {
      id: "booking",
      name: "Booking System",
      description: "Room booking and availability system",
      icon: Calendar,
      tests: [
        {
          name: "Availability Checking",
          description: "Test room availability checking logic",
          priority: "high",
          status: "pending",
          endpoint: "/api/room-bookings/availability",
        },
        {
          name: "Booking Creation",
          description: "Test booking creation workflow",
          priority: "medium",
          status: "pending",
          endpoint: "/api/bookings/create",
        },
      ],
    },
    {
      id: "security",
      name: "Security",
      description: "Authentication and authorization",
      icon: Shield,
      tests: [
        {
          name: "API Security",
          description: "Test API authentication and authorization",
          priority: "high",
          status: "pending",
          endpoint: "/api/system/security",
        },
        {
          name: "Data Validation",
          description: "Test input validation and sanitization",
          priority: "medium",
          status: "pending",
          endpoint: "/api/system/validation",
        },
        {
          name: "Rate Limiting",
          description: "Test API rate limiting implementation",
          priority: "low",
          status: "pending",
        },
      ],
    },
    {
      id: "users",
      name: "Users",
      description: "User management and profiles",
      icon: Users,
      tests: [
        {
          name: "User Authentication",
          description: "Test user login and authentication",
          priority: "high",
          status: "pending",
          endpoint: "/api/auth/session",
        },
        {
          name: "User Permissions",
          description: "Test role-based access control",
          priority: "medium",
          status: "pending",
        },
        {
          name: "User Profiles",
          description: "Test user profile management",
          priority: "low",
          status: "pending",
          endpoint: "/api/users/profiles",
        },
      ],
    },
    {
      id: "performance",
      name: "Performance",
      description: "System performance and optimization",
      icon: Zap,
      tests: [
        {
          name: "API Response Times",
          description: "Test API endpoint response times",
          priority: "medium",
          status: "pending",
        },
        {
          name: "Database Queries",
          description: "Test database query performance",
          priority: "low",
          status: "pending",
        },
      ],
    },
    {
      id: "configuration",
      name: "Configuration",
      description: "System configuration and settings",
      icon: Settings,
      tests: [
        {
          name: "System Settings",
          description: "Verify system configuration",
          priority: "medium",
          status: "pending",
        },
        {
          name: "Feature Flags",
          description: "Test feature flag configuration",
          priority: "low",
          status: "pending",
        },
      ],
    },
  ])

  const totalTests = categories.reduce((sum, category) => sum + category.tests.length, 0)
  const passedTests = categories.reduce(
    (sum, category) => sum + category.tests.filter((test) => test.status === "passed").length,
    0,
  )
  const failedTests = categories.reduce(
    (sum, category) => sum + category.tests.filter((test) => test.status === "failed").length,
    0,
  )
  const completedTests = passedTests + failedTests
  const progress = totalTests > 0 ? (completedTests / totalTests) * 100 : 0

  const runTest = async (categoryId: string, testIndex: number) => {
    const test = categories.find((c) => c.id === categoryId)?.tests[testIndex]
    if (!test || !test.endpoint) return

    // Update test status to running
    setCategories((prev) =>
      prev.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              tests: category.tests.map((t, i) => (i === testIndex ? { ...t, status: "running" as const } : t)),
            }
          : category,
      ),
    )

    try {
      const startTime = Date.now()
      const response = await fetch(test.endpoint)
      const responseTime = Date.now() - startTime
      const data = await response.json()

      // Update test with results
      setCategories((prev) =>
        prev.map((category) =>
          category.id === categoryId
            ? {
                ...category,
                tests: category.tests.map((t, i) =>
                  i === testIndex
                    ? {
                        ...t,
                        status: data.success ? ("passed" as const) : ("failed" as const),
                        responseTime,
                        error: data.success ? undefined : data.message || data.error,
                        recommendations: data.data?.recommendations || [],
                      }
                    : t,
                ),
              }
            : category,
        ),
      )
    } catch (error) {
      // Update test with error
      setCategories((prev) =>
        prev.map((category) =>
          category.id === categoryId
            ? {
                ...category,
                tests: category.tests.map((t, i) =>
                  i === testIndex
                    ? {
                        ...t,
                        status: "failed" as const,
                        error: error instanceof Error ? error.message : "Unknown error",
                      }
                    : t,
                ),
              }
            : category,
        ),
      )
    }
  }

  const runCategoryTests = async (categoryId: string) => {
    const category = categories.find((c) => c.id === categoryId)
    if (!category) return

    for (let i = 0; i < category.tests.length; i++) {
      await runTest(categoryId, i)
      // Small delay between tests
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }

  const runAllTests = async () => {
    setIsRunning(true)

    for (const category of categories) {
      await runCategoryTests(category.id)
    }

    setIsRunning(false)
  }

  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "passed":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "running":
        return <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      default:
        return <div className="h-4 w-4 border-2 border-gray-300 rounded-full" />
    }
  }

  const getPriorityColor = (priority: TestResult["priority"]) => {
    switch (priority) {
      case "high":
        return "destructive"
      case "medium":
        return "default"
      case "low":
        return "secondary"
      default:
        return "default"
    }
  }

  const getStatusColor = (status: TestResult["status"]) => {
    switch (status) {
      case "passed":
        return "bg-green-50 border-green-200"
      case "failed":
        return "bg-red-50 border-red-200"
      case "running":
        return "bg-blue-50 border-blue-200"
      default:
        return "bg-gray-50 border-gray-200"
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Audit Dashboard</h1>
          <p className="text-muted-foreground">Comprehensive testing of all system components</p>
        </div>
        <Button onClick={runAllTests} disabled={isRunning} size="lg" className="gap-2">
          <Play className="h-4 w-4" />
          {isRunning ? "Running Tests..." : "Run Full Audit"}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tests</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTests}</div>
            <p className="text-xs text-muted-foreground">System components tested</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Passed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{passedTests}</div>
            <p className="text-xs text-muted-foreground">Tests passing</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{failedTests}</div>
            <p className="text-xs text-muted-foreground">Tests failing</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Test Progress</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(progress)}%</div>
            <p className="text-xs text-muted-foreground">
              Completed {completedTests} of {totalTests} tests
            </p>
            <Progress value={progress} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Test Results */}
      <Card>
        <CardHeader>
          <CardTitle>Test Results</CardTitle>
          <CardDescription>Detailed results for each system component</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="infrastructure" className="w-full">
            <TabsList className="grid w-full grid-cols-7">
              {categories.map((category) => {
                const Icon = category.icon
                const categoryPassed = category.tests.filter((t) => t.status === "passed").length
                const categoryFailed = category.tests.filter((t) => t.status === "failed").length

                return (
                  <TabsTrigger key={category.id} value={category.id} className="flex items-center gap-1">
                    <Icon className="h-4 w-4" />
                    {categoryFailed > 0 && (
                      <Badge variant="destructive" className="h-5 w-5 p-0 text-xs">
                        {categoryFailed}
                      </Badge>
                    )}
                    {categoryPassed > 0 && categoryFailed === 0 && (
                      <Badge variant="default" className="h-5 w-5 p-0 text-xs bg-green-500">
                        {categoryPassed}
                      </Badge>
                    )}
                  </TabsTrigger>
                )
              })}
            </TabsList>

            {categories.map((category) => (
              <TabsContent key={category.id} value={category.id} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <category.icon className="h-5 w-5" />
                      {category.name}
                    </h3>
                    <p className="text-sm text-muted-foreground">{category.description}</p>
                  </div>
                  <Button onClick={() => runCategoryTests(category.id)} variant="outline" size="sm" className="gap-2">
                    <Play className="h-4 w-4" />
                    Run {category.name}
                  </Button>
                </div>

                <div className="space-y-4">
                  {category.tests.map((test, index) => (
                    <Card key={index} className={`${getStatusColor(test.status)} border-l-4`}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3">
                            {getStatusIcon(test.status)}
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-medium">{test.name}</h4>
                                <Badge variant={getPriorityColor(test.priority)}>{test.priority}</Badge>
                                {test.status === "passed" && (
                                  <Badge variant="outline" className="text-green-600 border-green-600">
                                    passed
                                  </Badge>
                                )}
                                {test.status === "failed" && (
                                  <Badge variant="outline" className="text-red-600 border-red-600">
                                    failed
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground mb-2">{test.description}</p>

                              {test.status !== "pending" && (
                                <div className="space-y-2">
                                  <p className="text-sm font-medium">
                                    <strong>Result:</strong>{" "}
                                    {test.status === "passed"
                                      ? "Test passed successfully"
                                      : test.error || "Test failed"}
                                  </p>

                                  {test.recommendations && test.recommendations.length > 0 && (
                                    <Alert>
                                      <AlertTriangle className="h-4 w-4" />
                                      <AlertDescription>
                                        <strong>Recommendations:</strong>
                                        <ul className="list-disc list-inside mt-1 space-y-1">
                                          {test.recommendations.map((rec, i) => (
                                            <li key={i} className="text-sm">
                                              {rec}
                                            </li>
                                          ))}
                                        </ul>
                                      </AlertDescription>
                                    </Alert>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {test.responseTime && (
                            <div className="text-right">
                              <p className="text-sm text-muted-foreground">Response Time:</p>
                              <p className="text-sm font-mono">{test.responseTime}ms</p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
