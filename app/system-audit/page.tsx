"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Database,
  Calendar,
  Settings,
  Users,
  Shield,
  Zap,
  Clock,
  RefreshCw,
} from "lucide-react"

interface TestResult {
  name: string
  description: string
  status: "passed" | "failed" | "warning"
  priority: "high" | "medium" | "low"
  category: string
  result: string
  responseTime?: number
  recommendations?: string[]
  details?: any
}

export default function SystemAuditPage() {
  const [isRunning, setIsRunning] = useState(false)
  const [results, setResults] = useState<TestResult[]>([])
  const [activeTab, setActiveTab] = useState("infrastructure")

  const runFullAudit = async () => {
    setIsRunning(true)
    setResults([])

    const tests = [
      // Infrastructure Tests
      { name: "Environment Variables", category: "infrastructure", endpoint: "/api/test/environment" },
      { name: "Database Connection", category: "infrastructure", endpoint: "/api/test/database" },
      { name: "API Health Check", category: "infrastructure", endpoint: "/api/test/health" },

      // Data Model Tests
      { name: "Table Structure", category: "data-models", endpoint: "/api/test/tables" },
      { name: "Data Relationships", category: "data-models", endpoint: "/api/test/relationships" },
      { name: "Sample Data", category: "data-models", endpoint: "/api/test/sample-data" },

      // Booking System Tests
      {
        name: "Room Availability",
        category: "booking-system",
        endpoint: "/api/room-bookings/availability?date=2024-01-15",
      },
      { name: "Appointment Creation", category: "booking-system", endpoint: "/api/appointments" },
      { name: "Treatment Booking", category: "booking-system", endpoint: "/api/test/treatment-booking" },

      // Configuration Tests
      { name: "Location Settings", category: "configuration", endpoint: "/api/locations" },
      { name: "Treatment Categories", category: "configuration", endpoint: "/api/treatment-categories" },
      { name: "Room Types", category: "configuration", endpoint: "/api/room-types" },

      // User Management Tests
      { name: "User Authentication", category: "user-management", endpoint: "/api/test/auth" },
      { name: "Client Profiles", category: "user-management", endpoint: "/api/clients" },
      { name: "Staff Management", category: "user-management", endpoint: "/api/users" },

      // Security Tests
      { name: "API Security", category: "security", endpoint: "/api/test/security" },
      { name: "Data Validation", category: "security", endpoint: "/api/test/validation" },
      { name: "Rate Limiting", category: "security", endpoint: "/api/test/rate-limit" },

      // Performance Tests
      { name: "Response Times", category: "performance", endpoint: "/api/test/performance" },
    ]

    for (const test of tests) {
      try {
        const startTime = Date.now()
        const response = await fetch(test.endpoint)
        const endTime = Date.now()
        const responseTime = endTime - startTime

        let result: TestResult

        if (response.ok) {
          const data = await response.json()
          result = {
            name: test.name,
            description: getTestDescription(test.name),
            status: "passed",
            priority: getTestPriority(test.name),
            category: test.category,
            result: data.message || "Test passed successfully",
            responseTime,
            details: data,
          }
        } else {
          const errorText = await response.text()
          result = {
            name: test.name,
            description: getTestDescription(test.name),
            status: "failed",
            priority: getTestPriority(test.name),
            category: test.category,
            result: `HTTP ${response.status}: ${errorText || response.statusText}`,
            responseTime,
            recommendations: getRecommendations(test.name, response.status),
          }
        }

        setResults((prev) => [...prev, result])
      } catch (error) {
        const result: TestResult = {
          name: test.name,
          description: getTestDescription(test.name),
          status: "failed",
          priority: getTestPriority(test.name),
          category: test.category,
          result: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
          recommendations: getRecommendations(test.name, 0),
        }
        setResults((prev) => [...prev, result])
      }
    }

    setIsRunning(false)
  }

  const getTestDescription = (testName: string): string => {
    const descriptions: Record<string, string> = {
      "Environment Variables": "Verify all required environment variables are set",
      "Database Connection": "Test connection to Supabase database",
      "API Health Check": "Verify all API endpoints are responding",
      "Table Structure": "Check database table structure and constraints",
      "Data Relationships": "Verify foreign key relationships",
      "Sample Data": "Check if sample data is populated",
      "Room Availability": "Test room availability checking logic",
      "Appointment Creation": "Test appointment booking functionality",
      "Treatment Booking": "Test treatment booking with room assignment",
      "Location Settings": "Verify location configuration",
      "Treatment Categories": "Check treatment category setup",
      "Room Types": "Verify room type configuration",
      "User Authentication": "Test user login and session management",
      "Client Profiles": "Test client profile management",
      "Staff Management": "Test staff user management",
      "API Security": "Test API authentication and authorization",
      "Data Validation": "Test input validation and sanitization",
      "Rate Limiting": "Test API rate limiting implementation",
      "Response Times": "Measure API response performance",
    }
    return descriptions[testName] || "System test"
  }

  const getTestPriority = (testName: string): "high" | "medium" | "low" => {
    const highPriority = [
      "Environment Variables",
      "Database Connection",
      "API Health Check",
      "Room Availability",
      "API Security",
    ]
    const mediumPriority = ["Table Structure", "Data Relationships", "User Authentication", "Data Validation"]

    if (highPriority.includes(testName)) return "high"
    if (mediumPriority.includes(testName)) return "medium"
    return "low"
  }

  const getRecommendations = (testName: string, statusCode: number): string[] => {
    const recommendations: Record<string, string[]> = {
      "Environment Variables": [
        "Add missing environment variables to .env.local",
        "Get credentials from your Supabase project dashboard",
        "Restart development server after changes",
      ],
      "Room Availability": [
        "Check room-bookings table exists",
        "Verify availability API implementation",
        "Check query parameters format",
      ],
      "API Security": ["Implement API authentication", "Add input validation", "Set up rate limiting"],
      "Data Validation": ["Add Zod schemas", "Implement server-side validation", "Add client-side validation"],
    }
    return recommendations[testName] || ["Check implementation", "Review documentation", "Contact support if needed"]
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "passed":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "failed":
        return <XCircle className="h-5 w-5 text-red-500" />
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />
      default:
        return <Clock className="h-5 w-5 text-gray-500" />
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "infrastructure":
        return <Database className="h-4 w-4" />
      case "data-models":
        return <Database className="h-4 w-4" />
      case "booking-system":
        return <Calendar className="h-4 w-4" />
      case "configuration":
        return <Settings className="h-4 w-4" />
      case "user-management":
        return <Users className="h-4 w-4" />
      case "security":
        return <Shield className="h-4 w-4" />
      case "performance":
        return <Zap className="h-4 w-4" />
      default:
        return <Settings className="h-4 w-4" />
    }
  }

  const totalTests = results.length
  const passedTests = results.filter((r) => r.status === "passed").length
  const failedTests = results.filter((r) => r.status === "failed").length

  const categories = [
    { id: "infrastructure", name: "Infrastructure", icon: Database },
    { id: "data-models", name: "Data Models", icon: Database },
    { id: "booking-system", name: "Booking System", icon: Calendar },
    { id: "configuration", name: "Configuration", icon: Settings },
    { id: "user-management", name: "User Management", icon: Users },
    { id: "security", name: "Security", icon: Shield },
    { id: "performance", name: "Performance", icon: Zap },
  ]

  const filteredResults = results.filter((r) => r.category === activeTab)

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Audit Dashboard</h1>
          <p className="text-gray-600">Comprehensive testing of all system components</p>
        </div>
        <Button onClick={runFullAudit} disabled={isRunning} className="flex items-center gap-2">
          {isRunning ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              Running...
            </>
          ) : (
            <>
              <Zap className="h-4 w-4" />
              Run Full Audit
            </>
          )}
        </Button>
      </div>

      {totalTests > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Tests</CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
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
        </div>
      )}

      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Test Results</CardTitle>
            <CardDescription>Detailed results for each system component</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-7">
                {categories.map((category) => (
                  <TabsTrigger key={category.id} value={category.id} className="flex items-center gap-1">
                    <category.icon className="h-4 w-4" />
                  </TabsTrigger>
                ))}
              </TabsList>

              {categories.map((category) => (
                <TabsContent key={category.id} value={category.id} className="space-y-4">
                  {filteredResults.map((result, index) => (
                    <Card
                      key={index}
                      className={`border-l-4 ${
                        result.status === "passed"
                          ? "border-l-green-500"
                          : result.status === "failed"
                            ? "border-l-red-500"
                            : "border-l-yellow-500"
                      }`}
                    >
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(result.status)}
                            <CardTitle className="text-lg">{result.name}</CardTitle>
                            <Badge
                              variant={
                                result.priority === "high"
                                  ? "destructive"
                                  : result.priority === "medium"
                                    ? "default"
                                    : "secondary"
                              }
                            >
                              {result.priority}
                            </Badge>
                            <Badge variant={result.status === "passed" ? "default" : "destructive"}>
                              {result.status}
                            </Badge>
                          </div>
                          {result.responseTime && (
                            <span className="text-sm text-gray-500">Response Time: {result.responseTime}ms</span>
                          )}
                        </div>
                        <CardDescription>{result.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div>
                            <strong>Result:</strong>
                            <p className={`mt-1 ${result.status === "failed" ? "text-red-600" : "text-green-600"}`}>
                              {result.result}
                            </p>
                          </div>

                          {result.recommendations && result.recommendations.length > 0 && (
                            <Alert>
                              <AlertTriangle className="h-4 w-4" />
                              <AlertDescription>
                                <strong>Recommendations:</strong>
                                <ul className="mt-2 list-disc list-inside space-y-1">
                                  {result.recommendations.map((rec, i) => (
                                    <li key={i}>{rec}</li>
                                  ))}
                                </ul>
                              </AlertDescription>
                            </Alert>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {filteredResults.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No tests found for this category. Run the full audit to see results.
                    </div>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      )}

      {results.length === 0 && !isRunning && (
        <Card>
          <CardContent className="text-center py-12">
            <Zap className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Ready to Run System Audit</h3>
            <p className="text-gray-600 mb-4">Click "Run Full Audit" to test all system components</p>
            <Button onClick={runFullAudit}>
              <Zap className="h-4 w-4 mr-2" />
              Start Testing
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
