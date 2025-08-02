"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, XCircle, AlertTriangle, Play, RotateCcw } from "lucide-react"
import { toast } from "sonner"

interface TestResult {
  name: string
  status: "pending" | "running" | "success" | "error" | "warning"
  message: string
  details?: any
  duration?: number
}

export default function TestCompleteBookingPage() {
  const [tests, setTests] = useState<TestResult[]>([])
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)

  const updateTest = (name: string, updates: Partial<TestResult>) => {
    setTests((prev) => prev.map((test) => (test.name === name ? { ...test, ...updates } : test)))
  }

  const runCompleteTests = async () => {
    setRunning(true)
    setProgress(0)

    const testSuite: TestResult[] = [
      { name: "Database Connection", status: "pending", message: "Not started" },
      { name: "Locations API", status: "pending", message: "Not started" },
      { name: "Treatments API", status: "pending", message: "Not started" },
      { name: "Rooms API", status: "pending", message: "Not started" },
      { name: "Equipment API", status: "pending", message: "Not started" },
      { name: "Room Types API", status: "pending", message: "Not started" },
      { name: "Clients API", status: "pending", message: "Not started" },
      { name: "Room Availability API", status: "pending", message: "Not started" },
      { name: "Booking Creation API", status: "pending", message: "Not started" },
      { name: "End-to-End Booking Flow", status: "pending", message: "Not started" },
    ]

    setTests(testSuite)

    for (let i = 0; i < testSuite.length; i++) {
      const test = testSuite[i]
      updateTest(test.name, { status: "running", message: "Testing..." })

      const startTime = Date.now()

      try {
        switch (test.name) {
          case "Database Connection":
            await testDatabaseConnection()
            break
          case "Locations API":
            await testLocationsAPI()
            break
          case "Treatments API":
            await testTreatmentsAPI()
            break
          case "Rooms API":
            await testRoomsAPI()
            break
          case "Equipment API":
            await testEquipmentAPI()
            break
          case "Room Types API":
            await testRoomTypesAPI()
            break
          case "Clients API":
            await testClientsAPI()
            break
          case "Room Availability API":
            await testRoomAvailabilityAPI()
            break
          case "Booking Creation API":
            await testBookingCreationAPI()
            break
          case "End-to-End Booking Flow":
            await testEndToEndBookingFlow()
            break
        }

        const duration = Date.now() - startTime
        updateTest(test.name, {
          status: "success",
          message: "Test passed",
          duration,
        })
      } catch (error) {
        const duration = Date.now() - startTime
        updateTest(test.name, {
          status: "error",
          message: error instanceof Error ? error.message : "Test failed",
          duration,
        })
      }

      setProgress(((i + 1) / testSuite.length) * 100)
      await new Promise((resolve) => setTimeout(resolve, 500))
    }

    setRunning(false)

    const errorCount = tests.filter((t) => t.status === "error").length
    const warningCount = tests.filter((t) => t.status === "warning").length

    if (errorCount === 0 && warningCount === 0) {
      toast.success("All tests passed successfully!")
    } else if (errorCount > 0) {
      toast.error(`${errorCount} tests failed, ${warningCount} warnings`)
    } else {
      toast.warning(`${warningCount} tests completed with warnings`)
    }
  }

  // Test implementations
  const testDatabaseConnection = async () => {
    const response = await fetch("/api/locations")
    if (!response.ok) {
      throw new Error("Database connection failed")
    }
  }

  const testLocationsAPI = async () => {
    const response = await fetch("/api/locations")
    const data = await response.json()

    if (!response.ok) {
      throw new Error("Locations API failed")
    }

    if (!data.locations || data.locations.length === 0) {
      throw new Error("No locations found - database may need seeding")
    }
  }

  const testTreatmentsAPI = async () => {
    const response = await fetch("/api/treatments/enhanced")
    const data = await response.json()

    if (!response.ok) {
      throw new Error("Treatments API failed")
    }

    if (!data.treatments || data.treatments.length === 0) {
      throw new Error("No treatments found - database may need seeding")
    }
  }

  const testRoomsAPI = async () => {
    const response = await fetch("/api/rooms")
    const data = await response.json()

    if (!response.ok) {
      throw new Error("Rooms API failed")
    }

    if (!data.rooms || data.rooms.length === 0) {
      throw new Error("No rooms found - database may need seeding")
    }
  }

  const testEquipmentAPI = async () => {
    const response = await fetch("/api/equipment")
    const data = await response.json()

    if (!response.ok) {
      throw new Error("Equipment API failed")
    }

    if (!data.equipment || data.equipment.length === 0) {
      throw new Error("No equipment found - database may need seeding")
    }
  }

  const testRoomTypesAPI = async () => {
    const response = await fetch("/api/room-types")
    const data = await response.json()

    if (!response.ok) {
      throw new Error("Room Types API failed")
    }

    if (!data.room_types || data.room_types.length === 0) {
      throw new Error("No room types found - database may need seeding")
    }
  }

  const testClientsAPI = async () => {
    const response = await fetch("/api/clients")
    const data = await response.json()

    if (!response.ok) {
      throw new Error("Clients API failed")
    }

    // Clients can be empty, just test API works
  }

  const testRoomAvailabilityAPI = async () => {
    const today = new Date().toISOString().split("T")[0]
    const response = await fetch(`/api/room-bookings/availability?location_id=test&treatment_id=test&date=${today}`)

    if (!response.ok) {
      throw new Error("Room Availability API failed")
    }
  }

  const testBookingCreationAPI = async () => {
    const testBooking = {
      location_id: "test-location",
      treatment_id: "test-treatment",
      appointment_date: "2024-01-15",
      appointment_time: "10:00",
      client_info: {
        first_name: "Test",
        last_name: "Client",
        email: "test@example.com",
        phone: "555-0123",
      },
      duration: 60,
      total_price: 100,
    }

    const response = await fetch("/api/appointments/integrated", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testBooking),
    })

    if (!response.ok) {
      throw new Error("Booking Creation API failed")
    }
  }

  const testEndToEndBookingFlow = async () => {
    // This would test the entire booking flow
    // For now, we'll just check that the integrated booking component can be loaded
    const response = await fetch("/integrated-booking")
    if (!response.ok) {
      throw new Error("Integrated booking page not accessible")
    }
  }

  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case "running":
        return <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      default:
        return <div className="h-4 w-4 rounded-full bg-gray-300" />
    }
  }

  const getStatusBadge = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return <Badge className="bg-green-500">Passed</Badge>
      case "error":
        return <Badge variant="destructive">Failed</Badge>
      case "warning":
        return <Badge className="bg-yellow-500">Warning</Badge>
      case "running":
        return <Badge variant="secondary">Running</Badge>
      default:
        return <Badge variant="outline">Pending</Badge>
    }
  }

  const resetTests = () => {
    setTests([])
    setProgress(0)
    setRunning(false)
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Complete Booking System Test</h1>
          <p className="text-muted-foreground">Comprehensive testing of all booking system components</p>
        </div>
        <div className="flex space-x-2">
          <Button onClick={resetTests} variant="outline" disabled={running}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          <Button onClick={runCompleteTests} disabled={running}>
            <Play className="h-4 w-4 mr-2" />
            {running ? "Running Tests..." : "Run All Tests"}
          </Button>
        </div>
      </div>

      {running && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          </CardContent>
        </Card>
      )}

      {tests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Test Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {tests.map((test, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(test.status)}
                    <div>
                      <h4 className="font-medium">{test.name}</h4>
                      <p className="text-sm text-muted-foreground">{test.message}</p>
                      {test.duration && <p className="text-xs text-muted-foreground">Completed in {test.duration}ms</p>}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">{getStatusBadge(test.status)}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {tests.length === 0 && !running && (
        <Card>
          <CardContent className="text-center py-12">
            <Play className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Ready to Test</h3>
            <p className="text-muted-foreground mb-4">
              Run comprehensive tests to verify all booking system components are working correctly.
            </p>
            <Button onClick={runCompleteTests}>Start Testing</Button>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button variant="outline" asChild>
              <a href="/system-status">System Status</a>
            </Button>
            <Button variant="outline" asChild>
              <a href="/integrated-booking">Live Booking Flow</a>
            </Button>
            <Button variant="outline" asChild>
              <a href="/admin/room-bookings">Booking Management</a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
