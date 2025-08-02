"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CheckCircle, XCircle, AlertCircle, Play, Database } from "lucide-react"
import { IntegratedTreatmentBooking } from "@/components/integrated-treatment-booking"

interface TestResult {
  name: string
  status: "success" | "error" | "warning" | "pending"
  message: string
  details?: any
}

export default function TestCompleteBookingPage() {
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [currentTest, setCurrentTest] = useState("")

  const runAllTests = async () => {
    setIsRunning(true)
    setTestResults([])

    const tests = [
      { name: "Database Connection", test: testDatabaseConnection },
      { name: "Locations API", test: testLocationsAPI },
      { name: "Treatments API", test: testTreatmentsAPI },
      { name: "Clients API", test: testClientsAPI },
      { name: "Rooms API", test: testRoomsAPI },
      { name: "Equipment API", test: testEquipmentAPI },
      { name: "Room Types API", test: testRoomTypesAPI },
      { name: "Availability API", test: testAvailabilityAPI },
      { name: "Booking Creation", test: testBookingCreation },
      { name: "Conflict Detection", test: testConflictDetection },
      { name: "Equipment Requirements", test: testEquipmentRequirements },
      { name: "Room Requirements", test: testRoomRequirements },
    ]

    for (const { name, test } of tests) {
      setCurrentTest(name)
      try {
        const result = await test()
        setTestResults((prev) => [...prev, { name, ...result }])
      } catch (error) {
        setTestResults((prev) => [
          ...prev,
          {
            name,
            status: "error",
            message: `Test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          },
        ])
      }
      // Small delay between tests
      await new Promise((resolve) => setTimeout(resolve, 500))
    }

    setCurrentTest("")
    setIsRunning(false)
  }

  const testDatabaseConnection = async (): Promise<Omit<TestResult, "name">> => {
    try {
      const response = await fetch("/api/locations")
      if (response.ok) {
        return {
          status: "success",
          message: "Database connection successful",
        }
      } else {
        return {
          status: "error",
          message: `Database connection failed: ${response.status}`,
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Database connection error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testLocationsAPI = async (): Promise<Omit<TestResult, "name">> => {
    try {
      const response = await fetch("/api/locations")
      if (response.ok) {
        const locations = await response.json()
        return {
          status: "success",
          message: `Found ${locations.length} locations`,
          details: locations,
        }
      } else {
        return {
          status: "error",
          message: `Locations API failed: ${response.status}`,
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Locations API error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testTreatmentsAPI = async (): Promise<Omit<TestResult, "name">> => {
    try {
      const response = await fetch("/api/treatments/enhanced")
      if (response.ok) {
        const treatments = await response.json()
        return {
          status: "success",
          message: `Found ${treatments.length} treatments`,
          details: treatments,
        }
      } else {
        return {
          status: "error",
          message: `Treatments API failed: ${response.status}`,
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Treatments API error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testClientsAPI = async (): Promise<Omit<TestResult, "name">> => {
    try {
      const response = await fetch("/api/clients")
      if (response.ok) {
        const clients = await response.json()
        return {
          status: "success",
          message: `Found ${clients.length} clients`,
          details: clients,
        }
      } else {
        return {
          status: "error",
          message: `Clients API failed: ${response.status}`,
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Clients API error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testRoomsAPI = async (): Promise<Omit<TestResult, "name">> => {
    try {
      const response = await fetch("/api/rooms")
      if (response.ok) {
        const rooms = await response.json()
        return {
          status: "success",
          message: `Found ${rooms.length} rooms`,
          details: rooms,
        }
      } else {
        return {
          status: "error",
          message: `Rooms API failed: ${response.status}`,
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Rooms API error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testEquipmentAPI = async (): Promise<Omit<TestResult, "name">> => {
    try {
      const response = await fetch("/api/equipment")
      if (response.ok) {
        const equipment = await response.json()
        return {
          status: "success",
          message: `Found ${equipment.length} equipment items`,
          details: equipment,
        }
      } else {
        return {
          status: "error",
          message: `Equipment API failed: ${response.status}`,
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Equipment API error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testRoomTypesAPI = async (): Promise<Omit<TestResult, "name">> => {
    try {
      const response = await fetch("/api/room-types")
      if (response.ok) {
        const roomTypes = await response.json()
        return {
          status: "success",
          message: `Found ${roomTypes.length} room types`,
          details: roomTypes,
        }
      } else {
        return {
          status: "error",
          message: `Room Types API failed: ${response.status}`,
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Room Types API error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testAvailabilityAPI = async (): Promise<Omit<TestResult, "name">> => {
    try {
      // Get a location and treatment first
      const locationsResponse = await fetch("/api/locations")
      const locations = await locationsResponse.json()

      const treatmentsResponse = await fetch("/api/treatments/enhanced")
      const treatments = await treatmentsResponse.json()

      if (locations.length === 0 || treatments.length === 0) {
        return {
          status: "warning",
          message: "No locations or treatments available for availability test",
        }
      }

      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const dateStr = tomorrow.toISOString().split("T")[0]

      const response = await fetch(
        `/api/room-bookings/availability?location_id=${locations[0].id}&treatment_id=${treatments[0].id}&date=${dateStr}`,
      )

      if (response.ok) {
        const availability = await response.json()
        return {
          status: "success",
          message: `Found ${availability.length} time slots for tomorrow`,
          details: availability,
        }
      } else {
        return {
          status: "error",
          message: `Availability API failed: ${response.status}`,
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Availability API error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testBookingCreation = async (): Promise<Omit<TestResult, "name">> => {
    try {
      // Get required data
      const [locationsResponse, treatmentsResponse, clientsResponse] = await Promise.all([
        fetch("/api/locations"),
        fetch("/api/treatments/enhanced"),
        fetch("/api/clients"),
      ])

      const [locations, treatments, clients] = await Promise.all([
        locationsResponse.json(),
        treatmentsResponse.json(),
        clientsResponse.json(),
      ])

      if (locations.length === 0 || treatments.length === 0 || clients.length === 0) {
        return {
          status: "warning",
          message: "Missing required data for booking test",
        }
      }

      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const dateStr = tomorrow.toISOString().split("T")[0]

      const bookingData = {
        location_id: locations[0].id,
        treatment_id: treatments[0].id,
        client_id: clients[0].id,
        booking_date: dateStr,
        start_time: "10:00",
        notes: "Test booking from automated test",
      }

      const response = await fetch("/api/appointments/integrated", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bookingData),
      })

      if (response.ok) {
        const result = await response.json()
        return {
          status: "success",
          message: `Test booking created successfully`,
          details: result,
        }
      } else {
        const errorData = await response.json()
        return {
          status: "error",
          message: `Booking creation failed: ${errorData.error || response.status}`,
          details: errorData,
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Booking creation error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testConflictDetection = async (): Promise<Omit<TestResult, "name">> => {
    try {
      // Try to create a conflicting booking
      const locationsResponse = await fetch("/api/locations")
      const treatmentsResponse = await fetch("/api/treatments/enhanced")
      const clientsResponse = await fetch("/api/clients")

      const [locations, treatments, clients] = await Promise.all([
        locationsResponse.json(),
        treatmentsResponse.json(),
        clientsResponse.json(),
      ])

      if (locations.length === 0 || treatments.length === 0 || clients.length === 0) {
        return {
          status: "warning",
          message: "Missing required data for conflict test",
        }
      }

      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const dateStr = tomorrow.toISOString().split("T")[0]

      // Try to book the same time slot twice
      const bookingData = {
        location_id: locations[0].id,
        treatment_id: treatments[0].id,
        client_id: clients[0].id,
        booking_date: dateStr,
        start_time: "11:00",
        notes: "Conflict test booking",
      }

      // First booking
      const firstResponse = await fetch("/api/appointments/integrated", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bookingData),
      })

      // Second booking (should conflict)
      const secondResponse = await fetch("/api/appointments/integrated", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bookingData),
      })

      if (firstResponse.ok && !secondResponse.ok) {
        return {
          status: "success",
          message: "Conflict detection working correctly - second booking rejected",
        }
      } else if (!firstResponse.ok) {
        return {
          status: "error",
          message: "First booking failed, cannot test conflict detection",
        }
      } else {
        return {
          status: "warning",
          message: "Conflict detection may not be working - both bookings succeeded",
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Conflict detection test error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testEquipmentRequirements = async (): Promise<Omit<TestResult, "name">> => {
    try {
      const treatmentsResponse = await fetch("/api/treatments/enhanced")
      const treatments = await treatmentsResponse.json()

      if (treatments.length === 0) {
        return {
          status: "warning",
          message: "No treatments available for equipment requirements test",
        }
      }

      // Check if treatments have equipment requirements
      const treatmentWithEquipment = treatments.find(
        (t: any) => t.equipment_requirements && t.equipment_requirements.length > 0,
      )

      if (treatmentWithEquipment) {
        return {
          status: "success",
          message: `Equipment requirements found for treatment: ${treatmentWithEquipment.name}`,
          details: treatmentWithEquipment.equipment_requirements,
        }
      } else {
        return {
          status: "warning",
          message: "No equipment requirements found for any treatments",
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Equipment requirements test error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const testRoomRequirements = async (): Promise<Omit<TestResult, "name">> => {
    try {
      const treatmentsResponse = await fetch("/api/treatments/enhanced")
      const treatments = await treatmentsResponse.json()

      if (treatments.length === 0) {
        return {
          status: "warning",
          message: "No treatments available for room requirements test",
        }
      }

      // Check if treatments have room requirements
      const treatmentWithRooms = treatments.find((t: any) => t.room_requirements && t.room_requirements.length > 0)

      if (treatmentWithRooms) {
        return {
          status: "success",
          message: `Room requirements found for treatment: ${treatmentWithRooms.name}`,
          details: treatmentWithRooms.room_requirements,
        }
      } else {
        return {
          status: "warning",
          message: "No room requirements found for any treatments",
        }
      }
    } catch (error) {
      return {
        status: "error",
        message: `Room requirements test error: ${error instanceof Error ? error.message : "Unknown error"}`,
      }
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      default:
        return <AlertCircle className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return <Badge className="bg-green-100 text-green-800">Success</Badge>
      case "error":
        return <Badge className="bg-red-100 text-red-800">Error</Badge>
      case "warning":
        return <Badge className="bg-yellow-100 text-yellow-800">Warning</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-800">Pending</Badge>
    }
  }

  const successCount = testResults.filter((r) => r.status === "success").length
  const errorCount = testResults.filter((r) => r.status === "error").length
  const warningCount = testResults.filter((r) => r.status === "warning").length

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2">Complete Booking System Test</h1>
        <p className="text-muted-foreground">
          Test the fully integrated booking system with room allocation and conflict detection
        </p>
      </div>

      <IntegratedTreatmentBooking />

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-6 w-6" />
            Complete Booking System Test Suite
          </CardTitle>
          <CardDescription>
            Comprehensive testing of the integrated booking system with room allocation and conflict detection
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <Button onClick={runAllTests} disabled={isRunning} size="lg" className="flex items-center gap-2">
              <Play className="h-4 w-4" />
              {isRunning ? "Running Tests..." : "Run All Tests"}
            </Button>

            {testResults.length > 0 && (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm">{successCount} Passed</span>
                </div>
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-500" />
                  <span className="text-sm">{errorCount} Failed</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm">{warningCount} Warnings</span>
                </div>
              </div>
            )}
          </div>

          {isRunning && currentTest && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-blue-800 text-sm">
                Currently running: <strong>{currentTest}</strong>
              </p>
            </div>
          )}

          <Tabs defaultValue="results" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="results">Test Results</TabsTrigger>
              <TabsTrigger value="details">Detailed Output</TabsTrigger>
            </TabsList>

            <TabsContent value="results" className="space-y-4">
              {testResults.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Click "Run All Tests" to start the test suite
                </div>
              ) : (
                <div className="space-y-3">
                  {testResults.map((result, index) => (
                    <Card key={index}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {getStatusIcon(result.status)}
                            <div>
                              <h3 className="font-medium">{result.name}</h3>
                              <p className="text-sm text-muted-foreground">{result.message}</p>
                            </div>
                          </div>
                          {getStatusBadge(result.status)}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="details" className="space-y-4">
              {testResults.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No test details available yet</div>
              ) : (
                <div className="space-y-4">
                  {testResults.map(
                    (result, index) =>
                      result.details && (
                        <Card key={index}>
                          <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                              {getStatusIcon(result.status)}
                              {result.name}
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <pre className="bg-muted p-3 rounded-lg text-sm overflow-auto">
                              {JSON.stringify(result.details, null, 2)}
                            </pre>
                          </CardContent>
                        </Card>
                      ),
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
