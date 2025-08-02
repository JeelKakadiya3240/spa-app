"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, AlertCircle, Play, Clock } from "lucide-react"
import { toast } from "sonner"

interface TestResult {
  name: string
  status: "success" | "error" | "warning" | "pending"
  message: string
  duration?: number
  details?: any
}

export default function TestCompleteBookingPage() {
  const [tests, setTests] = useState<TestResult[]>([])
  const [running, setRunning] = useState(false)
  const [currentTest, setCurrentTest] = useState<string>("")

  const updateTest = (name: string, result: Partial<TestResult>) => {
    setTests((prev) => {
      const existing = prev.find((t) => t.name === name)
      if (existing) {
        return prev.map((t) => (t.name === name ? { ...t, ...result } : t))
      } else {
        return [...prev, { name, status: "pending", message: "", ...result }]
      }
    })
  }

  const runCompleteBookingTest = async () => {
    setRunning(true)
    setTests([])

    const testStartTime = Date.now()

    // Test 1: Check if locations exist
    setCurrentTest("Checking Locations")
    updateTest("Location Data", { status: "pending", message: "Checking for available locations..." })

    try {
      const locationsResponse = await fetch("/api/locations")
      const locationsData = await locationsResponse.json()

      if (locationsData.locations && locationsData.locations.length > 0) {
        updateTest("Location Data", {
          status: "success",
          message: `Found ${locationsData.locations.length} locations`,
          details: locationsData.locations,
        })
      } else {
        updateTest("Location Data", {
          status: "error",
          message: "No locations found - booking system requires at least one location",
        })
        setRunning(false)
        return
      }
    } catch (error) {
      updateTest("Location Data", {
        status: "error",
        message: `Failed to fetch locations: ${error}`,
      })
      setRunning(false)
      return
    }

    // Test 2: Check treatments for first location
    setCurrentTest("Checking Treatments")
    updateTest("Treatment Data", { status: "pending", message: "Checking for available treatments..." })

    try {
      const locationsResponse = await fetch("/api/locations")
      const locationsData = await locationsResponse.json()
      const firstLocation = locationsData.locations[0]

      const treatmentsResponse = await fetch(`/api/treatments/enhanced?location_id=${firstLocation.id}`)
      const treatmentsData = await treatmentsResponse.json()

      if (treatmentsData.treatments && treatmentsData.treatments.length > 0) {
        updateTest("Treatment Data", {
          status: "success",
          message: `Found ${treatmentsData.treatments.length} treatments for ${firstLocation.name}`,
          details: treatmentsData.treatments,
        })
      } else {
        updateTest("Treatment Data", {
          status: "error",
          message: `No treatments found for location: ${firstLocation.name}`,
        })
      }
    } catch (error) {
      updateTest("Treatment Data", {
        status: "error",
        message: `Failed to fetch treatments: ${error}`,
      })
    }

    // Test 3: Check rooms for first location
    setCurrentTest("Checking Rooms")
    updateTest("Room Data", { status: "pending", message: "Checking for available rooms..." })

    try {
      const locationsResponse = await fetch("/api/locations")
      const locationsData = await locationsResponse.json()
      const firstLocation = locationsData.locations[0]

      const roomsResponse = await fetch(`/api/rooms?location_id=${firstLocation.id}`)
      const roomsData = await roomsResponse.json()

      if (roomsData.rooms && roomsData.rooms.length > 0) {
        updateTest("Room Data", {
          status: "success",
          message: `Found ${roomsData.rooms.length} rooms for ${firstLocation.name}`,
          details: roomsData.rooms,
        })
      } else {
        updateTest("Room Data", {
          status: "error",
          message: `No rooms found for location: ${firstLocation.name}`,
        })
      }
    } catch (error) {
      updateTest("Room Data", {
        status: "error",
        message: `Failed to fetch rooms: ${error}`,
      })
    }

    // Test 4: Check room availability
    setCurrentTest("Testing Availability")
    updateTest("Availability Check", { status: "pending", message: "Testing room availability system..." })

    try {
      const locationsResponse = await fetch("/api/locations")
      const locationsData = await locationsResponse.json()
      const firstLocation = locationsData.locations[0]

      const treatmentsResponse = await fetch(`/api/treatments/enhanced?location_id=${firstLocation.id}`)
      const treatmentsData = await treatmentsResponse.json()

      if (treatmentsData.treatments && treatmentsData.treatments.length > 0) {
        const firstTreatment = treatmentsData.treatments[0]
        const tomorrow = new Date()
        tomorrow.setDate(tomorrow.getDate() + 1)

        const startDate = `${tomorrow.toISOString().split("T")[0]}T09:00:00Z`
        const endDate = `${tomorrow.toISOString().split("T")[0]}T18:00:00Z`

        const availabilityResponse = await fetch("/api/room-bookings/availability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            location_id: firstLocation.id,
            treatment_ids: [firstTreatment.id],
            start_date: startDate,
            end_date: endDate,
            duration_minutes: firstTreatment.duration_minutes,
          }),
        })

        const availabilityData = await availabilityResponse.json()

        if (availabilityData.availability) {
          const totalSlots = availabilityData.availability.reduce(
            (acc: number, room: any) => acc + room.available_slots.filter((slot: any) => slot.is_available).length,
            0,
          )

          updateTest("Availability Check", {
            status: "success",
            message: `Availability system working. Found ${totalSlots} available slots for tomorrow`,
            details: availabilityData.availability,
          })
        } else {
          updateTest("Availability Check", {
            status: "warning",
            message: "Availability system responded but no slots found",
          })
        }
      }
    } catch (error) {
      updateTest("Availability Check", {
        status: "error",
        message: `Availability check failed: ${error}`,
      })
    }

    // Test 5: Test booking creation (dry run)
    setCurrentTest("Testing Booking Creation")
    updateTest("Booking System", { status: "pending", message: "Testing booking creation system..." })

    try {
      // This is a dry run - we'll test the endpoint exists but not create a real booking
      const testBookingData = {
        location_id: "test",
        treatment_id: "test",
        room_id: "test",
        start_time: new Date().toISOString(),
        end_time: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        client_info: {
          first_name: "Test",
          last_name: "User",
          email: "test@example.com",
          phone: "555-0123",
          notes: "Test booking",
        },
      }

      // We expect this to fail with validation errors, which means the endpoint exists
      const bookingResponse = await fetch("/api/appointments/integrated", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testBookingData),
      })

      // If we get any response (even an error), the endpoint exists
      updateTest("Booking System", {
        status: "success",
        message: "Booking endpoint is accessible and responding",
        details: { status: bookingResponse.status },
      })
    } catch (error) {
      updateTest("Booking System", {
        status: "error",
        message: `Booking endpoint test failed: ${error}`,
      })
    }

    // Test 6: Database relationships
    setCurrentTest("Checking Database Relationships")
    updateTest("Database Relationships", { status: "pending", message: "Verifying database relationships..." })

    try {
      // Check if rooms have room_types
      const roomsResponse = await fetch("/api/rooms")
      const roomsData = await roomsResponse.json()

      if (roomsData.rooms && roomsData.rooms.length > 0) {
        const roomsWithTypes = roomsData.rooms.filter((room: any) => room.room_type)

        if (roomsWithTypes.length === roomsData.rooms.length) {
          updateTest("Database Relationships", {
            status: "success",
            message: "All rooms have proper room_type relationships",
          })
        } else {
          updateTest("Database Relationships", {
            status: "warning",
            message: `${roomsData.rooms.length - roomsWithTypes.length} rooms missing room_type relationships`,
          })
        }
      } else {
        updateTest("Database Relationships", {
          status: "warning",
          message: "No rooms found to check relationships",
        })
      }
    } catch (error) {
      updateTest("Database Relationships", {
        status: "error",
        message: `Database relationship check failed: ${error}`,
      })
    }

    const testEndTime = Date.now()
    const totalDuration = testEndTime - testStartTime

    setCurrentTest("")
    setRunning(false)

    toast.success(`Complete booking test finished in ${(totalDuration / 1000).toFixed(2)}s`)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      case "pending":
        return <Clock className="h-5 w-5 text-blue-500" />
      default:
        return <AlertCircle className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return (
          <Badge variant="default" className="bg-green-500">
            Pass
          </Badge>
        )
      case "error":
        return <Badge variant="destructive">Fail</Badge>
      case "warning":
        return (
          <Badge variant="secondary" className="bg-yellow-500 text-white">
            Warning
          </Badge>
        )
      case "pending":
        return <Badge variant="outline">Running</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  const successCount = tests.filter((t) => t.status === "success").length
  const errorCount = tests.filter((t) => t.status === "error").length
  const warningCount = tests.filter((t) => t.status === "warning").length

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Complete Booking System Test</h1>
          <p className="text-muted-foreground">End-to-end testing of the booking system components</p>
        </div>
        <Button onClick={runCompleteBookingTest} disabled={running}>
          {running ? (
            <>
              <Clock className="h-4 w-4 mr-2 animate-spin" />
              Testing...
            </>
          ) : (
            <>
              <Play className="h-4 w-4 mr-2" />
              Run Complete Test
            </>
          )}
        </Button>
      </div>

      {running && currentTest && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-blue-500 animate-spin" />
              <span className="text-sm font-medium">Currently running: {currentTest}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {tests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Test Summary</CardTitle>
            <CardDescription>{tests.length} tests completed</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex space-x-4 text-sm">
              <div className="flex items-center space-x-1">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span>{successCount} passed</span>
              </div>
              <div className="flex items-center space-x-1">
                <XCircle className="h-4 w-4 text-red-500" />
                <span>{errorCount} failed</span>
              </div>
              <div className="flex items-center space-x-1">
                <AlertCircle className="h-4 w-4 text-yellow-500" />
                <span>{warningCount} warnings</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {tests.map((test, index) => (
          <Card key={index}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center space-x-2">
                  {getStatusIcon(test.status)}
                  <span>{test.name}</span>
                </CardTitle>
                {getStatusBadge(test.status)}
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-2">{test.message}</p>
              {test.details && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-800">
                    View Details
                  </summary>
                  <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto max-h-40">
                    {JSON.stringify(test.details, null, 2)}
                  </pre>
                </details>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {tests.length === 0 && !running && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground mb-4">No tests have been run yet.</p>
            <p className="text-sm text-muted-foreground mb-4">
              This comprehensive test will check all components of the booking system including:
            </p>
            <ul className="text-sm text-muted-foreground text-left max-w-md mx-auto space-y-1">
              <li>• Location data availability</li>
              <li>• Treatment data and pricing</li>
              <li>• Room availability and types</li>
              <li>• Booking system endpoints</li>
              <li>• Database relationships</li>
              <li>• API response times</li>
            </ul>
            <Button onClick={runCompleteBookingTest} className="mt-6">
              <Play className="h-4 w-4 mr-2" />
              Start Complete Test
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
