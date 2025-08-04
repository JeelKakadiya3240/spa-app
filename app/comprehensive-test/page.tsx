"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Users,
  MapPin,
  Calendar,
  Package,
  TestTube,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Play,
  Loader2,
  Activity,
  Building,
  UserCheck,
  Wrench,
  BarChart3,
} from "lucide-react"
import { toast } from "sonner"

interface TestResult {
  name: string
  status: "success" | "error" | "warning" | "pending"
  message: string
  data?: any
  duration?: number
}

interface TestSection {
  name: string
  icon: any
  tests: TestResult[]
  loading: boolean
}

export default function ComprehensiveTestPage() {
  const [testSections, setTestSections] = useState<TestSection[]>([
    { name: "User Management", icon: Users, tests: [], loading: false },
    { name: "Location Management", icon: MapPin, tests: [], loading: false },
    { name: "Client Management", icon: UserCheck, tests: [], loading: false },
    { name: "Treatment Management", icon: Package, tests: [], loading: false },
    { name: "Booking System", icon: Calendar, tests: [], loading: false },
    { name: "Room Management", icon: Building, tests: [], loading: false },
    { name: "Equipment Management", icon: Wrench, tests: [], loading: false },
    { name: "Analytics & Reports", icon: BarChart3, tests: [], loading: false },
    { name: "System Health", icon: Activity, tests: [], loading: false },
  ])

  const [overallStatus, setOverallStatus] = useState<"idle" | "running" | "completed">("idle")
  const [selectedSection, setSelectedSection] = useState("User Management")

  // Test Data Forms
  const [testData, setTestData] = useState({
    user: {
      email: "test@example.com",
      first_name: "Test",
      last_name: "User",
      role: "aesthetician",
    },
    location: {
      name: "Test Spa Location",
      address: "123 Test Street",
      city: "Test City",
      state: "TS",
      zip_code: "12345",
      phone: "555-0123",
      email: "testlocation@spa.com",
    },
    client: {
      first_name: "Test",
      last_name: "Client",
      email: "testclient@example.com",
      phone: "555-0124",
    },
    treatment: {
      name: "Test Facial Treatment",
      description: "A relaxing facial treatment for testing",
      duration: 60,
      base_price: 85.0,
    },
    booking: {
      title: "Test Appointment",
      description: "Test booking for system validation",
      booking_type: "appointment",
    },
  })

  const updateTestSection = (sectionName: string, tests: TestResult[], loading = false) => {
    setTestSections((prev) =>
      prev.map((section) => (section.name === sectionName ? { ...section, tests, loading } : section)),
    )
  }

  const runTest = async (testName: string, testFn: () => Promise<TestResult>): Promise<TestResult> => {
    const startTime = Date.now()
    try {
      const result = await testFn()
      return {
        ...result,
        duration: Date.now() - startTime,
      }
    } catch (error) {
      return {
        name: testName,
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      }
    }
  }

  // User Management Tests
  const testUserManagement = async () => {
    updateTestSection("User Management", [], true)
    const tests: TestResult[] = []

    // Test 1: Fetch Users
    tests.push(
      await runTest("Fetch Users", async () => {
        const response = await fetch("/api/users")
        const data = await response.json()
        return {
          name: "Fetch Users",
          status: response.ok ? "success" : "error",
          message: response.ok ? `Found ${data.data?.length || 0} users` : data.error || "Failed to fetch users",
          data: data.data,
        }
      }),
    )

    // Test 2: Create User
    tests.push(
      await runTest("Create User", async () => {
        const response = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...testData.user,
            email: `test-${Date.now()}@example.com`,
          }),
        })
        const data = await response.json()
        return {
          name: "Create User",
          status: response.ok ? "success" : "error",
          message: response.ok ? "User created successfully" : data.error || "Failed to create user",
          data: data.data,
        }
      }),
    )

    // Test 3: User Profiles
    tests.push(
      await runTest("User Profiles", async () => {
        const response = await fetch("/api/users/profiles")
        const data = await response.json()
        return {
          name: "User Profiles",
          status: response.ok ? "success" : "error",
          message: response.ok
            ? `Found ${data.data?.length || 0} user profiles`
            : data.error || "Failed to fetch profiles",
          data: data.data,
        }
      }),
    )

    updateTestSection("User Management", tests, false)
  }

  // Location Management Tests
  const testLocationManagement = async () => {
    updateTestSection("Location Management", [], true)
    const tests: TestResult[] = []

    // Test 1: Fetch Locations
    tests.push(
      await runTest("Fetch Locations", async () => {
        const response = await fetch("/api/locations")
        const data = await response.json()
        return {
          name: "Fetch Locations",
          status: response.ok ? "success" : "error",
          message: response.ok
            ? `Found ${data.data?.length || 0} locations`
            : data.error || "Failed to fetch locations",
          data: data.data,
        }
      }),
    )

    // Test 2: Create Location
    tests.push(
      await runTest("Create Location", async () => {
        const response = await fetch("/api/locations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...testData.location,
            name: `Test Location ${Date.now()}`,
          }),
        })
        const data = await response.json()
        return {
          name: "Create Location",
          status: response.ok ? "success" : "error",
          message: response.ok ? "Location created successfully" : data.error || "Failed to create location",
          data: data,
        }
      }),
    )

    updateTestSection("Location Management", tests, false)
  }

  // Client Management Tests
  const testClientManagement = async () => {
    updateTestSection("Client Management", [], true)
    const tests: TestResult[] = []

    // Test 1: Fetch Clients
    tests.push(
      await runTest("Fetch Clients", async () => {
        const response = await fetch("/api/clients")
        const data = await response.json()
        return {
          name: "Fetch Clients",
          status: response.ok ? "success" : "error",
          message: response.ok ? `Found ${data.data?.length || 0} clients` : data.error || "Failed to fetch clients",
          data: data.data,
        }
      }),
    )

    // Test 2: Create Client
    tests.push(
      await runTest("Create Client", async () => {
        const response = await fetch("/api/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...testData.client,
            email: `testclient-${Date.now()}@example.com`,
          }),
        })
        const data = await response.json()
        return {
          name: "Create Client",
          status: response.ok ? "success" : "error",
          message: response.ok ? "Client created successfully" : data.error || "Failed to create client",
          data: data,
        }
      }),
    )

    updateTestSection("Client Management", tests, false)
  }

  // Treatment Management Tests
  const testTreatmentManagement = async () => {
    updateTestSection("Treatment Management", [], true)
    const tests: TestResult[] = []

    // Test 1: Fetch Treatments
    tests.push(
      await runTest("Fetch Treatments", async () => {
        const response = await fetch("/api/treatments")
        const data = await response.json()
        return {
          name: "Fetch Treatments",
          status: response.ok ? "success" : "error",
          message: response.ok
            ? `Found ${data.data?.length || 0} treatments`
            : data.error || "Failed to fetch treatments",
          data: data.data,
        }
      }),
    )

    // Test 2: Treatment Categories
    tests.push(
      await runTest("Treatment Categories", async () => {
        const response = await fetch("/api/treatment-categories")
        const data = await response.json()
        return {
          name: "Treatment Categories",
          status: response.ok ? "success" : "error",
          message: response.ok
            ? `Found ${data.data?.length || 0} categories`
            : data.error || "Failed to fetch categories",
          data: data.data,
        }
      }),
    )

    // Test 3: Create Treatment
    tests.push(
      await runTest("Create Treatment", async () => {
        const response = await fetch("/api/treatments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...testData.treatment,
            name: `Test Treatment ${Date.now()}`,
          }),
        })
        const data = await response.json()
        return {
          name: "Create Treatment",
          status: response.ok ? "success" : "error",
          message: response.ok ? "Treatment created successfully" : data.error || "Failed to create treatment",
          data: data.data,
        }
      }),
    )

    updateTestSection("Treatment Management", tests, false)
  }

  // Booking System Tests
  const testBookingSystem = async () => {
    updateTestSection("Booking System", [], true)
    const tests: TestResult[] = []

    // Test 1: Fetch Appointments
    tests.push(
      await runTest("Fetch Appointments", async () => {
        const response = await fetch("/api/appointments")
        const data = await response.json()
        return {
          name: "Fetch Appointments",
          status: response.ok ? "success" : "error",
          message: response.ok
            ? `Found ${data.data?.length || 0} appointments`
            : data.error || "Failed to fetch appointments",
          data: data.data,
        }
      }),
    )

    // Test 2: Room Bookings
    tests.push(
      await runTest("Room Bookings", async () => {
        const response = await fetch("/api/room-bookings")
        const data = await response.json()
        return {
          name: "Room Bookings",
          status: response.ok ? "success" : "error",
          message: response.ok
            ? `Found ${data.bookings?.length || 0} room bookings`
            : data.error || "Failed to fetch room bookings",
          data: data.bookings,
        }
      }),
    )

    // Test 3: Booking Availability
    tests.push(
      await runTest("Booking Availability", async () => {
        const tomorrow = new Date()
        tomorrow.setDate(tomorrow.getDate() + 1)
        const startTime = `${tomorrow.toISOString().split("T")[0]}T10:00:00`
        const endTime = `${tomorrow.toISOString().split("T")[0]}T11:00:00`

        const response = await fetch(`/api/room-bookings/availability?start_time=${startTime}&end_time=${endTime}`)
        const data = await response.json()
        return {
          name: "Booking Availability",
          status: response.ok ? "success" : "error",
          message: response.ok ? "Availability check successful" : data.error || "Failed to check availability",
          data: data,
        }
      }),
    )

    updateTestSection("Booking System", tests, false)
  }

  // Room Management Tests
  const testRoomManagement = async () => {
    updateTestSection("Room Management", [], true)
    const tests: TestResult[] = []

    // Test 1: Fetch Rooms
    tests.push(
      await runTest("Fetch Rooms", async () => {
        const response = await fetch("/api/rooms")
        const data = await response.json()
        return {
          name: "Fetch Rooms",
          status: response.ok ? "success" : "error",
          message: response.ok ? `Found ${data.data?.length || 0} rooms` : data.error || "Failed to fetch rooms",
          data: data.data,
        }
      }),
    )

    // Test 2: Room Types
    tests.push(
      await runTest("Room Types", async () => {
        const response = await fetch("/api/room-types")
        const data = await response.json()
        return {
          name: "Room Types",
          status: response.ok ? "success" : "error",
          message: response.ok
            ? `Found ${data.roomTypes?.length || 0} room types`
            : data.error || "Failed to fetch room types",
          data: data.roomTypes,
        }
      }),
    )

    updateTestSection("Room Management", tests, false)
  }

  // Equipment Management Tests
  const testEquipmentManagement = async () => {
    updateTestSection("Equipment Management", [], true)
    const tests: TestResult[] = []

    // Test 1: Fetch Equipment
    tests.push(
      await runTest("Fetch Equipment", async () => {
        const response = await fetch("/api/equipment")
        const data = await response.json()
        return {
          name: "Fetch Equipment",
          status: response.ok ? "success" : "error",
          message: response.ok
            ? `Found ${data.equipment?.length || 0} equipment items`
            : data.error || "Failed to fetch equipment",
          data: data.equipment,
        }
      }),
    )

    updateTestSection("Equipment Management", tests, false)
  }

  // Analytics Tests
  const testAnalytics = async () => {
    updateTestSection("Analytics & Reports", [], true)
    const tests: TestResult[] = []

    // Test 1: Room Booking Analytics
    tests.push(
      await runTest("Booking Analytics", async () => {
        const response = await fetch("/api/room-bookings/analytics")
        const data = await response.json()
        return {
          name: "Booking Analytics",
          status: response.ok ? "success" : "error",
          message: response.ok ? "Analytics data retrieved" : data.error || "Failed to fetch analytics",
          data: data,
        }
      }),
    )

    updateTestSection("Analytics & Reports", tests, false)
  }

  // System Health Tests
  const testSystemHealth = async () => {
    updateTestSection("System Health", [], true)
    const tests: TestResult[] = []

    // Test 1: System Health
    tests.push(
      await runTest("System Health", async () => {
        const response = await fetch("/api/system/health")
        const data = await response.json()
        return {
          name: "System Health",
          status: response.ok ? "success" : "error",
          message: response.ok ? "System health check passed" : data.error || "System health check failed",
          data: data,
        }
      }),
    )

    // Test 2: Environment Check
    tests.push(
      await runTest("Environment Check", async () => {
        const response = await fetch("/api/system/environment")
        const data = await response.json()
        return {
          name: "Environment Check",
          status: response.ok ? "success" : "error",
          message: response.ok ? "Environment configuration valid" : data.error || "Environment check failed",
          data: data,
        }
      }),
    )

    // Test 3: Security Check
    tests.push(
      await runTest("Security Check", async () => {
        const response = await fetch("/api/system/security")
        const data = await response.json()
        return {
          name: "Security Check",
          status: response.ok ? "success" : "error",
          message: response.ok ? "Security configuration valid" : data.error || "Security check failed",
          data: data,
        }
      }),
    )

    updateTestSection("System Health", tests, false)
  }

  const runAllTests = async () => {
    setOverallStatus("running")
    toast.info("Starting comprehensive system tests...")

    try {
      await testUserManagement()
      await testLocationManagement()
      await testClientManagement()
      await testTreatmentManagement()
      await testBookingSystem()
      await testRoomManagement()
      await testEquipmentManagement()
      await testAnalytics()
      await testSystemHealth()

      setOverallStatus("completed")
      toast.success("All tests completed!")
    } catch (error) {
      setOverallStatus("completed")
      toast.error("Test suite encountered errors")
    }
  }

  const runSectionTest = async (sectionName: string) => {
    switch (sectionName) {
      case "User Management":
        await testUserManagement()
        break
      case "Location Management":
        await testLocationManagement()
        break
      case "Client Management":
        await testClientManagement()
        break
      case "Treatment Management":
        await testTreatmentManagement()
        break
      case "Booking System":
        await testBookingSystem()
        break
      case "Room Management":
        await testRoomManagement()
        break
      case "Equipment Management":
        await testEquipmentManagement()
        break
      case "Analytics & Reports":
        await testAnalytics()
        break
      case "System Health":
        await testSystemHealth()
        break
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-600" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      default:
        return <Loader2 className="h-4 w-4 animate-spin" />
    }
  }

  const getOverallStatus = () => {
    const allTests = testSections.flatMap((section) => section.tests)
    const successCount = allTests.filter((test) => test.status === "success").length
    const errorCount = allTests.filter((test) => test.status === "error").length
    const totalCount = allTests.length

    return { successCount, errorCount, totalCount }
  }

  const { successCount, errorCount, totalCount } = getOverallStatus()

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Comprehensive System Testing</h1>
          <p className="text-muted-foreground">Test all system functions and APIs</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm">
            <Badge variant="outline" className="mr-2">
              {successCount} Passed
            </Badge>
            <Badge variant="destructive" className="mr-2">
              {errorCount} Failed
            </Badge>
            <Badge variant="secondary">{totalCount} Total</Badge>
          </div>
          <Button
            onClick={runAllTests}
            disabled={overallStatus === "running"}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {overallStatus === "running" ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Running Tests...
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                Run All Tests
              </>
            )}
          </Button>
        </div>
      </div>

      {totalCount > 0 && (
        <Alert>
          <TestTube className="h-4 w-4" />
          <AlertDescription>
            Test Results: {successCount} passed, {errorCount} failed out of {totalCount} total tests
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Test Sections Sidebar */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Test Sections</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="space-y-1">
                {testSections.map((section) => {
                  const sectionTests = section.tests
                  const sectionSuccess = sectionTests.filter((t) => t.status === "success").length
                  const sectionErrors = sectionTests.filter((t) => t.status === "error").length
                  const Icon = section.icon

                  return (
                    <button
                      key={section.name}
                      onClick={() => setSelectedSection(section.name)}
                      className={`w-full flex items-center justify-between p-3 text-left hover:bg-gray-50 transition-colors ${
                        selectedSection === section.name ? "bg-blue-50 border-r-2 border-blue-600" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        <span className="text-sm font-medium">{section.name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {section.loading && <Loader2 className="h-3 w-3 animate-spin" />}
                        {sectionTests.length > 0 && (
                          <div className="flex gap-1">
                            {sectionSuccess > 0 && (
                              <Badge variant="outline" className="text-xs px-1 py-0 text-green-600">
                                {sectionSuccess}
                              </Badge>
                            )}
                            {sectionErrors > 0 && (
                              <Badge variant="destructive" className="text-xs px-1 py-0">
                                {sectionErrors}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Test Results */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>{selectedSection}</CardTitle>
                <CardDescription>Test results and system validation</CardDescription>
              </div>
              <Button
                variant="outline"
                onClick={() => runSectionTest(selectedSection)}
                disabled={testSections.find((s) => s.name === selectedSection)?.loading}
              >
                {testSections.find((s) => s.name === selectedSection)?.loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Play className="mr-2 h-4 w-4" />
                )}
                Run Tests
              </Button>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px]">
                {(() => {
                  const section = testSections.find((s) => s.name === selectedSection)
                  if (!section || section.tests.length === 0) {
                    return (
                      <div className="text-center py-8">
                        <TestTube className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500">No tests run yet. Click "Run Tests" to start.</p>
                      </div>
                    )
                  }

                  return (
                    <div className="space-y-4">
                      {section.tests.map((test, index) => (
                        <Card
                          key={index}
                          className={`border-l-4 ${
                            test.status === "success"
                              ? "border-l-green-500"
                              : test.status === "error"
                                ? "border-l-red-500"
                                : test.status === "warning"
                                  ? "border-l-yellow-500"
                                  : "border-l-gray-300"
                          }`}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-2">
                                {getStatusIcon(test.status)}
                                <h4 className="font-medium">{test.name}</h4>
                                {test.duration && (
                                  <Badge variant="outline" className="text-xs">
                                    {test.duration}ms
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <p className="text-sm text-gray-600 mt-2">{test.message}</p>
                            {test.data && (
                              <details className="mt-3">
                                <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-700">
                                  View Response Data
                                </summary>
                                <pre className="text-xs bg-gray-50 p-2 rounded mt-2 overflow-auto max-h-40">
                                  {JSON.stringify(test.data, null, 2)}
                                </pre>
                              </details>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )
                })()}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Test Data Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Test Data Configuration</CardTitle>
          <CardDescription>Configure test data for creating new records</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="user" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="user">User</TabsTrigger>
              <TabsTrigger value="location">Location</TabsTrigger>
              <TabsTrigger value="client">Client</TabsTrigger>
              <TabsTrigger value="treatment">Treatment</TabsTrigger>
              <TabsTrigger value="booking">Booking</TabsTrigger>
            </TabsList>

            <TabsContent value="user" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Email</Label>
                  <Input
                    value={testData.user.email}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        user: { ...prev.user, email: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Role</Label>
                  <Select
                    value={testData.user.role}
                    onValueChange={(value) =>
                      setTestData((prev) => ({
                        ...prev,
                        user: { ...prev.user, role: value },
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                      <SelectItem value="aesthetician">Aesthetician</SelectItem>
                      <SelectItem value="receptionist">Receptionist</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>First Name</Label>
                  <Input
                    value={testData.user.first_name}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        user: { ...prev.user, first_name: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Last Name</Label>
                  <Input
                    value={testData.user.last_name}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        user: { ...prev.user, last_name: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="location" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Name</Label>
                  <Input
                    value={testData.location.name}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        location: { ...prev.location, name: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    value={testData.location.phone}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        location: { ...prev.location, phone: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="col-span-2">
                  <Label>Address</Label>
                  <Input
                    value={testData.location.address}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        location: { ...prev.location, address: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>City</Label>
                  <Input
                    value={testData.location.city}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        location: { ...prev.location, city: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>State</Label>
                  <Input
                    value={testData.location.state}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        location: { ...prev.location, state: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="client" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>First Name</Label>
                  <Input
                    value={testData.client.first_name}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        client: { ...prev.client, first_name: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Last Name</Label>
                  <Input
                    value={testData.client.last_name}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        client: { ...prev.client, last_name: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    value={testData.client.email}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        client: { ...prev.client, email: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    value={testData.client.phone}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        client: { ...prev.client, phone: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="treatment" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Name</Label>
                  <Input
                    value={testData.treatment.name}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        treatment: { ...prev.treatment, name: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Duration (minutes)</Label>
                  <Input
                    type="number"
                    value={testData.treatment.duration}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        treatment: { ...prev.treatment, duration: Number.parseInt(e.target.value) },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Base Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={testData.treatment.base_price}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        treatment: { ...prev.treatment, base_price: Number.parseFloat(e.target.value) },
                      }))
                    }
                  />
                </div>
                <div className="col-span-2">
                  <Label>Description</Label>
                  <Textarea
                    value={testData.treatment.description}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        treatment: { ...prev.treatment, description: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="booking" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Title</Label>
                  <Input
                    value={testData.booking.title}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        booking: { ...prev.booking, title: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Booking Type</Label>
                  <Select
                    value={testData.booking.booking_type}
                    onValueChange={(value) =>
                      setTestData((prev) => ({
                        ...prev,
                        booking: { ...prev.booking, booking_type: value },
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="appointment">Appointment</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                      <SelectItem value="blocked">Blocked</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Label>Description</Label>
                  <Textarea
                    value={testData.booking.description}
                    onChange={(e) =>
                      setTestData((prev) => ({
                        ...prev,
                        booking: { ...prev.booking, description: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
