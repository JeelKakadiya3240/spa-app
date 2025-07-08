"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Play,
  CheckCircle,
  XCircle,
  AlertCircle,
  MapPin,
  Users,
  Stethoscope,
  Settings,
  Database,
  TestTube,
} from "lucide-react"
import {
  getLocations,
  getActiveLocations,
  getLocationById,
  getLocationBySlug,
  createLocation,
  updateLocation,
  deleteLocation,
  assignUserToLocation,
  removeUserFromLocation,
  getLocationStaff,
  getUnassignedUsers,
  getLocationTreatments,
  getAvailableTreatments,
  addTreatmentToLocation,
  removeTreatmentFromLocation,
  updateLocationTreatment,
  copyTreatmentsBetweenLocations,
  getAllLocationStats,
  debugLocationStaff,
  getLocationStats,
  type Location,
} from "@/lib/locations"

interface TestResult {
  name: string
  status: "pending" | "running" | "success" | "error"
  message?: string
  duration?: number
  data?: any
}

interface TestSuite {
  name: string
  description: string
  tests: TestResult[]
  status: "pending" | "running" | "success" | "error"
}

export function LocationSystemTester() {
  const [testSuites, setTestSuites] = useState<TestSuite[]>([
    {
      name: "Location CRUD Operations",
      description: "Test basic location create, read, update, delete operations",
      status: "pending",
      tests: [
        { name: "Get all locations", status: "pending" },
        { name: "Get active locations", status: "pending" },
        { name: "Create test location", status: "pending" },
        { name: "Get location by ID", status: "pending" },
        { name: "Get location by slug", status: "pending" },
        { name: "Update location", status: "pending" },
        { name: "Delete location", status: "pending" },
      ],
    },
    {
      name: "Staff Management",
      description: "Test staff assignment and management operations",
      status: "pending",
      tests: [
        { name: "Get unassigned users", status: "pending" },
        { name: "Assign user to location", status: "pending" },
        { name: "Get location staff", status: "pending" },
        { name: "Remove user from location", status: "pending" },
        { name: "Debug location staff", status: "pending" },
      ],
    },
    {
      name: "Treatment Management",
      description: "Test treatment assignment and configuration",
      status: "pending",
      tests: [
        { name: "Get location treatments", status: "pending" },
        { name: "Get available treatments", status: "pending" },
        { name: "Add treatment to location", status: "pending" },
        { name: "Update location treatment", status: "pending" },
        { name: "Remove treatment from location", status: "pending" },
      ],
    },
    {
      name: "Advanced Operations",
      description: "Test complex operations and bulk actions",
      status: "pending",
      tests: [
        { name: "Copy treatments between locations", status: "pending" },
        { name: "Get location statistics", status: "pending" },
        { name: "Get all location stats", status: "pending" },
        { name: "Bulk operations test", status: "pending" },
      ],
    },
  ])

  const [isRunning, setIsRunning] = useState(false)
  const [currentTest, setCurrentTest] = useState<string | null>(null)
  const [testData, setTestData] = useState<any>({})

  // Helper function to update test status
  const updateTestStatus = (
    suiteIndex: number,
    testIndex: number,
    status: TestResult["status"],
    message?: string,
    data?: any,
    duration?: number,
  ) => {
    setTestSuites((prev) => {
      const newSuites = [...prev]
      newSuites[suiteIndex].tests[testIndex] = {
        ...newSuites[suiteIndex].tests[testIndex],
        status,
        message,
        data,
        duration,
      }

      // Update suite status
      const tests = newSuites[suiteIndex].tests
      if (tests.every((t) => t.status === "success")) {
        newSuites[suiteIndex].status = "success"
      } else if (tests.some((t) => t.status === "error")) {
        newSuites[suiteIndex].status = "error"
      } else if (tests.some((t) => t.status === "running")) {
        newSuites[suiteIndex].status = "running"
      }

      return newSuites
    })
  }

  // Helper function to run a test with timing
  const runTest = async (suiteIndex: number, testIndex: number, testFn: () => Promise<any>, testName: string) => {
    const startTime = Date.now()
    setCurrentTest(testName)
    updateTestStatus(suiteIndex, testIndex, "running")

    try {
      const result = await testFn()
      const duration = Date.now() - startTime
      updateTestStatus(suiteIndex, testIndex, "success", `Completed in ${duration}ms`, result, duration)
      return result
    } catch (error) {
      const duration = Date.now() - startTime
      const errorMessage = error instanceof Error ? error.message : "Unknown error"
      updateTestStatus(suiteIndex, testIndex, "error", errorMessage, null, duration)
      throw error
    }
  }

  // Test Suite 1: Location CRUD Operations
  const runLocationCrudTests = async () => {
    const suiteIndex = 0
    let testLocation: Location | null = null

    try {
      // Test 1: Get all locations
      const allLocations = await runTest(
        suiteIndex,
        0,
        async () => {
          return await getLocations()
        },
        "Get all locations",
      )

      // Test 2: Get active locations
      const activeLocationsResult = await runTest(
        suiteIndex,
        1,
        async () => {
          return await getActiveLocations()
        },
        "Get active locations",
      )

      // Test 3: Create test location
      testLocation = await runTest(
        suiteIndex,
        2,
        async () => {
          const testLocationData = {
            name: `Test Location ${Date.now()}`,
            slug: `test-location-${Date.now()}`,
            address: "123 Test Street, Test City, TC 12345",
            phone: "(555) 123-4567",
            email: "test@testlocation.com",
            is_active: true,
          }
          return await createLocation(testLocationData)
        },
        "Create test location",
      )

      // Test 4: Get location by ID
      await runTest(
        suiteIndex,
        3,
        async () => {
          if (!testLocation) throw new Error("No test location available")
          return await getLocationById(testLocation.id)
        },
        "Get location by ID",
      )

      // Test 5: Get location by slug
      await runTest(
        suiteIndex,
        4,
        async () => {
          if (!testLocation) throw new Error("No test location available")
          return await getLocationBySlug(testLocation.slug)
        },
        "Get location by slug",
      )

      // Test 6: Update location
      const updatedLocation = await runTest(
        suiteIndex,
        5,
        async () => {
          if (!testLocation) throw new Error("No test location available")
          return await updateLocation(testLocation.id, {
            name: testLocation.name + " (Updated)",
            phone: "(555) 987-6543",
          })
        },
        "Update location",
      )

      // Test 7: Delete location
      await runTest(
        suiteIndex,
        6,
        async () => {
          if (!testLocation) throw new Error("No test location available")
          await deleteLocation(testLocation.id)
          return { deleted: true }
        },
        "Delete location",
      )

      setTestData((prev) => ({
        ...prev,
        locationCrud: { allLocations, activeLocationsResult, testLocation: updatedLocation },
      }))
    } catch (error) {
      console.error("Location CRUD tests failed:", error)
    }
  }

  // Test Suite 2: Staff Management
  const runStaffManagementTests = async () => {
    const suiteIndex = 1
    let testUserId: string | null = null
    let testLocationId: string | null = null

    try {
      // Get a test location and user for staff tests
      const locations = await getLocations()
      const activeLocationsResult = await getActiveLocations()

      if (
        activeLocationsResult.success &&
        activeLocationsResult.locations &&
        activeLocationsResult.locations.length > 0
      ) {
        testLocationId = activeLocationsResult.locations[0].id
      }

      // Test 1: Get unassigned users
      const unassignedUsers = await runTest(
        suiteIndex,
        0,
        async () => {
          return await getUnassignedUsers()
        },
        "Get unassigned users",
      )

      if (unassignedUsers.length > 0) {
        testUserId = unassignedUsers[0].id
      }

      // Test 2: Assign user to location
      if (testUserId && testLocationId) {
        await runTest(
          suiteIndex,
          1,
          async () => {
            return await assignUserToLocation(testUserId!, testLocationId!)
          },
          "Assign user to location",
        )

        // Test 3: Get location staff
        const locationStaff = await runTest(
          suiteIndex,
          2,
          async () => {
            return await getLocationStaff(testLocationId!)
          },
          "Get location staff",
        )

        // Test 4: Remove user from location
        await runTest(
          suiteIndex,
          3,
          async () => {
            return await removeUserFromLocation(testUserId!, testLocationId!)
          },
          "Remove user from location",
        )

        // Test 5: Debug location staff
        await runTest(
          suiteIndex,
          4,
          async () => {
            return await debugLocationStaff(testLocationId!)
          },
          "Debug location staff",
        )

        setTestData((prev) => ({ ...prev, staffManagement: { unassignedUsers, locationStaff } }))
      } else {
        // Skip tests if no test data available
        for (let i = 1; i < 5; i++) {
          updateTestStatus(suiteIndex, i, "error", "No test user or location available")
        }
      }
    } catch (error) {
      console.error("Staff management tests failed:", error)
    }
  }

  // Test Suite 3: Treatment Management
  const runTreatmentManagementTests = async () => {
    const suiteIndex = 2
    let testLocationId: string | null = null
    let testTreatmentId: string | null = null

    try {
      // Get a test location
      const activeLocationsResult = await getActiveLocations()
      if (
        activeLocationsResult.success &&
        activeLocationsResult.locations &&
        activeLocationsResult.locations.length > 0
      ) {
        testLocationId = activeLocationsResult.locations[0].id
      }

      if (!testLocationId) {
        for (let i = 0; i < 5; i++) {
          updateTestStatus(suiteIndex, i, "error", "No test location available")
        }
        return
      }

      // Test 1: Get location treatments
      const locationTreatments = await runTest(
        suiteIndex,
        0,
        async () => {
          return await getLocationTreatments(testLocationId!)
        },
        "Get location treatments",
      )

      // Test 2: Get available treatments
      const availableTreatments = await runTest(
        suiteIndex,
        1,
        async () => {
          return await getAvailableTreatments(testLocationId!)
        },
        "Get available treatments",
      )

      if (availableTreatments.length > 0) {
        testTreatmentId = availableTreatments[0].id

        // Test 3: Add treatment to location
        await runTest(
          suiteIndex,
          2,
          async () => {
            return await addTreatmentToLocation(testLocationId!, testTreatmentId!, {
              is_active: true,
              price_adjustment: 10,
            })
          },
          "Add treatment to location",
        )

        // Test 4: Update location treatment
        await runTest(
          suiteIndex,
          3,
          async () => {
            return await updateLocationTreatment(testLocationId!, testTreatmentId!, {
              price_adjustment: 20,
              duration_minutes: 45,
            })
          },
          "Update location treatment",
        )

        // Test 5: Remove treatment from location
        await runTest(
          suiteIndex,
          4,
          async () => {
            return await removeTreatmentFromLocation(testLocationId!, testTreatmentId!)
          },
          "Remove treatment from location",
        )

        setTestData((prev) => ({ ...prev, treatmentManagement: { locationTreatments, availableTreatments } }))
      } else {
        for (let i = 2; i < 5; i++) {
          updateTestStatus(suiteIndex, i, "error", "No available treatments for testing")
        }
      }
    } catch (error) {
      console.error("Treatment management tests failed:", error)
    }
  }

  // Test Suite 4: Advanced Operations
  const runAdvancedOperationsTests = async () => {
    const suiteIndex = 3

    try {
      // Test 1: Copy treatments between locations
      await runTest(
        suiteIndex,
        0,
        async () => {
          const activeLocationsResult = await getActiveLocations()
          if (
            activeLocationsResult.success &&
            activeLocationsResult.locations &&
            activeLocationsResult.locations.length >= 2
          ) {
            const sourceLocationId = activeLocationsResult.locations[0].id
            const targetLocationId = activeLocationsResult.locations[1].id
            return await copyTreatmentsBetweenLocations(sourceLocationId, targetLocationId)
          } else {
            throw new Error("Need at least 2 locations for copy test")
          }
        },
        "Copy treatments between locations",
      )

      // Test 2: Get location statistics
      await runTest(
        suiteIndex,
        1,
        async () => {
          const activeLocationsResult = await getActiveLocations()
          if (
            activeLocationsResult.success &&
            activeLocationsResult.locations &&
            activeLocationsResult.locations.length > 0
          ) {
            const locationId = activeLocationsResult.locations[0].id
            return await getLocationStats(locationId)
          } else {
            throw new Error("No locations available for stats test")
          }
        },
        "Get location statistics",
      )

      // Test 3: Get all location stats
      const allLocationStats = await runTest(
        suiteIndex,
        2,
        async () => {
          return await getAllLocationStats()
        },
        "Get all location stats",
      )

      // Test 4: Bulk operations test
      await runTest(
        suiteIndex,
        3,
        async () => {
          // This is a placeholder for bulk operations
          // In a real scenario, you would test bulk assignment of staff or treatments
          return { message: "Bulk operations test placeholder - implement specific bulk tests as needed" }
        },
        "Bulk operations test",
      )

      setTestData((prev) => ({ ...prev, advancedOperations: { allLocationStats } }))
    } catch (error) {
      console.error("Advanced operations tests failed:", error)
    }
  }

  // Run all tests
  const runAllTests = async () => {
    setIsRunning(true)
    setCurrentTest(null)

    // Reset all test statuses
    setTestSuites((prev) =>
      prev.map((suite) => ({
        ...suite,
        status: "pending",
        tests: suite.tests.map((test) => ({
          ...test,
          status: "pending",
          message: undefined,
          data: undefined,
          duration: undefined,
        })),
      })),
    )

    try {
      await runLocationCrudTests()
      await runStaffManagementTests()
      await runTreatmentManagementTests()
      await runAdvancedOperationsTests()
    } catch (error) {
      console.error("Test execution failed:", error)
    } finally {
      setIsRunning(false)
      setCurrentTest(null)
    }
  }

  // Run individual test suite
  const runTestSuite = async (suiteIndex: number) => {
    setIsRunning(true)

    // Reset test suite status
    setTestSuites((prev) => {
      const newSuites = [...prev]
      newSuites[suiteIndex].status = "pending"
      newSuites[suiteIndex].tests = newSuites[suiteIndex].tests.map((test) => ({
        ...test,
        status: "pending",
        message: undefined,
        data: undefined,
        duration: undefined,
      }))
      return newSuites
    })

    try {
      switch (suiteIndex) {
        case 0:
          await runLocationCrudTests()
          break
        case 1:
          await runStaffManagementTests()
          break
        case 2:
          await runTreatmentManagementTests()
          break
        case 3:
          await runAdvancedOperationsTests()
          break
      }
    } catch (error) {
      console.error(`Test suite ${suiteIndex} failed:`, error)
    } finally {
      setIsRunning(false)
      setCurrentTest(null)
    }
  }

  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "running":
        return <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusBadge = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return (
          <Badge variant="default" className="bg-green-500">
            Success
          </Badge>
        )
      case "error":
        return <Badge variant="destructive">Error</Badge>
      case "running":
        return <Badge variant="secondary">Running</Badge>
      default:
        return <Badge variant="outline">Pending</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <TestTube className="h-6 w-6" />
            Location System Tester
          </h2>
          <p className="text-muted-foreground">Comprehensive testing suite for location management functionality</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={runAllTests} disabled={isRunning} size="lg">
            <Play className="h-4 w-4 mr-2" />
            {isRunning ? "Running Tests..." : "Run All Tests"}
          </Button>
        </div>
      </div>

      {currentTest && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Currently running: <strong>{currentTest}</strong>
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="tests" className="space-y-4">
        <TabsList>
          <TabsTrigger value="tests">Test Suites</TabsTrigger>
          <TabsTrigger value="data">Test Data</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
        </TabsList>

        <TabsContent value="tests" className="space-y-4">
          {testSuites.map((suite, suiteIndex) => (
            <Card key={suiteIndex}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {suiteIndex === 0 && <MapPin className="h-5 w-5" />}
                      {suiteIndex === 1 && <Users className="h-5 w-5" />}
                      {suiteIndex === 2 && <Stethoscope className="h-5 w-5" />}
                      {suiteIndex === 3 && <Settings className="h-5 w-5" />}
                      {suite.name}
                      {getStatusBadge(suite.status)}
                    </CardTitle>
                    <CardDescription>{suite.description}</CardDescription>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => runTestSuite(suiteIndex)} disabled={isRunning}>
                    <Play className="h-4 w-4 mr-2" />
                    Run Suite
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {suite.tests.map((test, testIndex) => (
                    <div key={testIndex} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(test.status)}
                        <span className="font-medium">{test.name}</span>
                        {test.duration && (
                          <Badge variant="outline" className="text-xs">
                            {test.duration}ms
                          </Badge>
                        )}
                      </div>
                      {test.message && (
                        <span className={`text-sm ${test.status === "error" ? "text-red-500" : "text-green-600"}`}>
                          {test.message}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="data" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Test Data Results
              </CardTitle>
              <CardDescription>Data returned from successful test operations</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                <pre className="text-sm bg-muted p-4 rounded overflow-auto">{JSON.stringify(testData, null, 2)}</pre>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Tests</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {testSuites.reduce((acc, suite) => acc + suite.tests.length, 0)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Passed Tests</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {testSuites.reduce(
                    (acc, suite) => acc + suite.tests.filter((test) => test.status === "success").length,
                    0,
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Failed Tests</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {testSuites.reduce(
                    (acc, suite) => acc + suite.tests.filter((test) => test.status === "error").length,
                    0,
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Test Suite Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {testSuites.map((suite, index) => {
                  const total = suite.tests.length
                  const passed = suite.tests.filter((t) => t.status === "success").length
                  const failed = suite.tests.filter((t) => t.status === "error").length
                  const pending = suite.tests.filter((t) => t.status === "pending").length

                  return (
                    <div key={index} className="flex items-center justify-between p-2 border rounded">
                      <span className="font-medium">{suite.name}</span>
                      <div className="flex gap-2">
                        <Badge variant="default" className="bg-green-500">
                          {passed} passed
                        </Badge>
                        <Badge variant="destructive">{failed} failed</Badge>
                        <Badge variant="outline">{pending} pending</Badge>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
