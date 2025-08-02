"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import IntegratedTreatmentBooking from "@/components/integrated-treatment-booking"
import {
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Activity,
  Database,
  Users,
  MapPin,
  Calendar,
  CreditCard,
  Loader2,
} from "lucide-react"

interface TestResult {
  name: string
  endpoint: string
  status: "pending" | "success" | "error"
  duration?: number
  error?: string
  data?: any
}

const API_TESTS = [
  { name: "Locations API", endpoint: "/api/locations", description: "Load spa locations" },
  { name: "Treatments API", endpoint: "/api/treatments/enhanced", description: "Load available treatments" },
  { name: "Rooms API", endpoint: "/api/rooms", description: "Load treatment rooms" },
  { name: "Clients API", endpoint: "/api/clients", description: "Load client profiles" },
  { name: "Equipment API", endpoint: "/api/equipment", description: "Load equipment inventory" },
  { name: "Room Types API", endpoint: "/api/room-types", description: "Load room type definitions" },
  { name: "Room Bookings API", endpoint: "/api/room-bookings", description: "Load booking records" },
  { name: "Analytics API", endpoint: "/api/room-bookings/analytics", description: "Load booking analytics" },
]

export default function TestCompleteBookingPage() {
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [isRunningTests, setIsRunningTests] = useState(false)
  const [testProgress, setTestProgress] = useState(0)

  const runSingleTest = async (test: { name: string; endpoint: string; description: string }): Promise<TestResult> => {
    const startTime = Date.now()
    try {
      const response = await fetch(test.endpoint)
      const duration = Date.now() - startTime

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      return {
        name: test.name,
        endpoint: test.endpoint,
        status: "success",
        duration,
        data,
      }
    } catch (error: any) {
      return {
        name: test.name,
        endpoint: test.endpoint,
        status: "error",
        duration: Date.now() - startTime,
        error: error.message,
      }
    }
  }

  const runAllTests = async () => {
    setIsRunningTests(true)
    setTestResults([])
    setTestProgress(0)

    const results: TestResult[] = []

    for (let i = 0; i < API_TESTS.length; i++) {
      const test = API_TESTS[i]
      setTestProgress(((i + 1) / API_TESTS.length) * 100)

      const result = await runSingleTest(test)
      results.push(result)
      setTestResults([...results])

      // Small delay to show progress
      await new Promise((resolve) => setTimeout(resolve, 200))
    }

    setIsRunningTests(false)
  }

  const getTestStats = () => {
    const total = testResults.length
    const successful = testResults.filter((r) => r.status === "success").length
    const failed = testResults.filter((r) => r.status === "error").length
    const avgDuration = testResults.length
      ? Math.round(testResults.reduce((sum, r) => sum + (r.duration || 0), 0) / testResults.length)
      : 0

    return { total, successful, failed, avgDuration }
  }

  const stats = getTestStats()

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Complete Booking System Test</h1>
        <p className="text-muted-foreground">
          Test the integrated spa booking system with live API validation and complete booking workflow
        </p>
      </div>

      <Tabs defaultValue="booking" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="booking" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Live Booking System
          </TabsTrigger>
          <TabsTrigger value="tests" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            System Tests
          </TabsTrigger>
        </TabsList>

        <TabsContent value="booking" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Integrated Treatment Booking
              </CardTitle>
              <CardDescription>
                Complete booking workflow with location selection, treatment choice, room booking, client management,
                and payment processing
              </CardDescription>
            </CardHeader>
            <CardContent>
              <IntegratedTreatmentBooking />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tests" className="space-y-6">
          {/* Test Controls */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                API Health Tests
              </CardTitle>
              <CardDescription>Validate all system APIs and check data integrity</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 mb-4">
                <Button onClick={runAllTests} disabled={isRunningTests}>
                  {isRunningTests ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Running Tests...
                    </>
                  ) : (
                    <>
                      <Activity className="h-4 w-4 mr-2" />
                      Run All Tests
                    </>
                  )}
                </Button>
                {isRunningTests && (
                  <div className="flex-1">
                    <Progress value={testProgress} className="h-2" />
                    <p className="text-sm text-muted-foreground mt-1">{Math.round(testProgress)}% complete</p>
                  </div>
                )}
              </div>

              {testResults.length > 0 && (
                <div className="grid grid-cols-4 gap-4 mb-6">
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold">{stats.total}</div>
                      <div className="text-sm text-muted-foreground">Total Tests</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold text-green-600">{stats.successful}</div>
                      <div className="text-sm text-muted-foreground">Successful</div>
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
                      <div className="text-2xl font-bold">{stats.avgDuration}ms</div>
                      <div className="text-sm text-muted-foreground">Avg Response</div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Test Results */}
          {testResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Test Results</CardTitle>
                <CardDescription>Detailed results for each API endpoint test</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {testResults.map((result, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          {result.status === "success" ? (
                            <CheckCircle className="h-5 w-5 text-green-600" />
                          ) : result.status === "error" ? (
                            <XCircle className="h-5 w-5 text-red-600" />
                          ) : (
                            <Clock className="h-5 w-5 text-yellow-600" />
                          )}
                          <div>
                            <h4 className="font-semibold">{result.name}</h4>
                            <p className="text-sm text-muted-foreground">{result.endpoint}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={result.status === "success" ? "default" : "destructive"}>
                            {result.status}
                          </Badge>
                          {result.duration && (
                            <Badge variant="outline">
                              <Clock className="h-3 w-3 mr-1" />
                              {result.duration}ms
                            </Badge>
                          )}
                        </div>
                      </div>

                      {result.error && (
                        <Alert variant="destructive" className="mt-2">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>{result.error}</AlertDescription>
                        </Alert>
                      )}

                      {result.data && result.status === "success" && (
                        <div className="mt-3 p-3 bg-muted rounded-md">
                          <div className="text-sm">
                            <strong>Response Summary:</strong>
                            <div className="mt-1 grid grid-cols-2 gap-4 text-xs">
                              {Object.entries(result.data).map(([key, value]) => (
                                <div key={key}>
                                  <span className="font-medium">{key}:</span>{" "}
                                  <span className="text-muted-foreground">
                                    {Array.isArray(value) ? `${value.length} items` : typeof value}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* System Architecture Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                System Architecture
              </CardTitle>
              <CardDescription>Overview of the integrated booking system components</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="h-4 w-4 text-blue-600" />
                    <h4 className="font-semibold">Locations</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Multi-location spa management with rooms and equipment
                  </p>
                </Card>

                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="h-4 w-4 text-green-600" />
                    <h4 className="font-semibold">Treatments</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Treatment catalog with pricing, duration, and equipment requirements
                  </p>
                </Card>

                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="h-4 w-4 text-purple-600" />
                    <h4 className="font-semibold">Clients</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Client profiles with health information and booking history
                  </p>
                </Card>

                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="h-4 w-4 text-orange-600" />
                    <h4 className="font-semibold">Bookings</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Room bookings with conflict detection and availability management
                  </p>
                </Card>
              </div>

              <Separator className="my-6" />

              <div className="space-y-4">
                <h4 className="font-semibold">Key Features</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Real-time room availability</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Conflict detection and prevention</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Multi-location support</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Equipment requirement matching</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Client management system</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Payment method integration</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Transaction safety with rollback</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span>Comprehensive error handling</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
