"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, XCircle, Loader2 } from "lucide-react"

interface TestResult {
  test: string
  status: "success" | "error" | "warning"
  data: any
  count: number
  details?: string
  error?: string
}

export default function TestRoomEquipmentAPI() {
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const runTests = async () => {
    setIsLoading(true)
    const results: TestResult[] = []

    try {
      // Test 1: Get all rooms
      console.log("Testing /api/rooms...")
      try {
        const roomsResponse = await fetch("/api/rooms")
        const roomsData = await roomsResponse.json()

        if (roomsResponse.ok) {
          results.push({
            test: "Get Rooms",
            status: "success",
            data: roomsData,
            count: roomsData.rooms?.length || roomsData.data?.length || 0,
            details: `Successfully fetched ${roomsData.rooms?.length || roomsData.data?.length || 0} rooms`,
          })
        } else {
          results.push({
            test: "Get Rooms",
            status: "error",
            data: roomsData,
            count: 0,
            error: roomsData.error || "Failed to fetch rooms",
          })
        }
      } catch (error) {
        results.push({
          test: "Get Rooms",
          status: "error",
          data: { error: error instanceof Error ? error.message : "Unknown error" },
          count: 0,
          error: "Network or parsing error",
        })
      }

      // Test 2: Get all equipment
      console.log("Testing /api/equipment...")
      try {
        const equipmentResponse = await fetch("/api/equipment")
        const equipmentData = await equipmentResponse.json()

        if (equipmentResponse.ok) {
          results.push({
            test: "Get Equipment",
            status: "success",
            data: equipmentData,
            count: equipmentData.equipment?.length || equipmentData.data?.length || 0,
            details: `Successfully fetched ${equipmentData.equipment?.length || equipmentData.data?.length || 0} equipment items`,
          })
        } else {
          results.push({
            test: "Get Equipment",
            status: "error",
            data: equipmentData,
            count: 0,
            error: equipmentData.error || "Failed to fetch equipment",
          })
        }
      } catch (error) {
        results.push({
          test: "Get Equipment",
          status: "error",
          data: { error: error instanceof Error ? error.message : "Unknown error" },
          count: 0,
          error: "Network or parsing error",
        })
      }

      // Test 3: Get room equipment for first room (if exists)
      const roomsResult = results.find((r) => r.test === "Get Rooms" && r.status === "success")
      if (roomsResult && roomsResult.data) {
        const rooms = roomsResult.data.rooms || roomsResult.data.data || []
        if (rooms.length > 0) {
          const firstRoom = rooms[0]
          const firstRoomId = firstRoom.id

          console.log(`Testing /api/rooms/${firstRoomId}/equipment...`)
          try {
            const roomEquipmentResponse = await fetch(`/api/rooms/${firstRoomId}/equipment`)
            const roomEquipmentData = await roomEquipmentResponse.json()

            if (roomEquipmentResponse.ok) {
              results.push({
                test: `Get Room Equipment (${firstRoom.name})`,
                status: "success",
                data: roomEquipmentData,
                count: roomEquipmentData.roomEquipment?.length || 0,
                details: `Successfully fetched equipment for room: ${firstRoom.name}`,
              })
            } else {
              results.push({
                test: `Get Room Equipment (${firstRoom.name})`,
                status: "error",
                data: roomEquipmentData,
                count: 0,
                error: roomEquipmentData.error || "Failed to fetch room equipment",
              })
            }
          } catch (error) {
            results.push({
              test: `Get Room Equipment (${firstRoom.name})`,
              status: "error",
              data: { error: error instanceof Error ? error.message : "Unknown error" },
              count: 0,
              error: "Network or parsing error",
            })
          }
        }
      }

      // Test 4: Test room equipment structure
      console.log("Testing room equipment structure...")
      try {
        const structureResponse = await fetch("/api/rooms")
        if (structureResponse.ok) {
          const structureData = await structureResponse.json()
          const rooms = structureData.rooms || structureData.data || []

          if (rooms.length > 0) {
            const firstRoom = rooms[0]
            if (firstRoom && firstRoom.room_equipment && firstRoom.room_equipment.length > 0) {
              const firstEquipment = firstRoom.room_equipment[0]
              const hasCorrectStructure =
                firstEquipment &&
                "is_built_in" in firstEquipment &&
                "is_active" in firstEquipment &&
                !("is_permanent" in firstEquipment)

              results.push({
                test: "Room Equipment Structure",
                status: hasCorrectStructure ? "success" : "error",
                data: firstEquipment,
                count: hasCorrectStructure ? 1 : 0,
                details: hasCorrectStructure
                  ? "✅ Correct structure: has is_built_in, is_active, no is_permanent"
                  : "❌ Incorrect structure: missing required columns or has deprecated columns",
              })
            } else {
              results.push({
                test: "Room Equipment Structure",
                status: "warning",
                data: { message: "No room equipment found to test structure" },
                count: 0,
                details: "⚠️ No room equipment data available for structure testing",
              })
            }
          } else {
            results.push({
              test: "Room Equipment Structure",
              status: "warning",
              data: { message: "No rooms found" },
              count: 0,
              details: "⚠️ No rooms available for structure testing",
            })
          }
        }
      } catch (error) {
        results.push({
          test: "Room Equipment Structure",
          status: "error",
          data: { error: error instanceof Error ? error.message : "Unknown error" },
          count: 0,
          error: "Failed to test structure",
        })
      }

      // Test 5: Test room types API
      console.log("Testing /api/room-types...")
      try {
        const roomTypesResponse = await fetch("/api/room-types")
        const roomTypesData = await roomTypesResponse.json()

        if (roomTypesResponse.ok) {
          results.push({
            test: "Get Room Types",
            status: "success",
            data: roomTypesData,
            count: roomTypesData.roomTypes?.length || roomTypesData.data?.length || 0,
            details: `Successfully fetched ${roomTypesData.roomTypes?.length || roomTypesData.data?.length || 0} room types`,
          })
        } else {
          results.push({
            test: "Get Room Types",
            status: "error",
            data: roomTypesData,
            count: 0,
            error: roomTypesData.error || "Failed to fetch room types",
          })
        }
      } catch (error) {
        results.push({
          test: "Get Room Types",
          status: "error",
          data: { error: error instanceof Error ? error.message : "Unknown error" },
          count: 0,
          error: "Network or parsing error",
        })
      }
    } catch (error) {
      results.push({
        test: "API Test Suite Error",
        status: "error",
        data: { error: error instanceof Error ? error.message : "Unknown error" },
        count: 0,
        error: "Critical error in test suite",
      })
    }

    setTestResults(results)
    setIsLoading(false)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-600" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-600" />
      case "warning":
        return <XCircle className="h-5 w-5 text-yellow-600" />
      default:
        return null
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "success":
        return "border-green-200 bg-green-50"
      case "error":
        return "border-red-200 bg-red-50"
      case "warning":
        return "border-yellow-200 bg-yellow-50"
      default:
        return ""
    }
  }

  const successCount = testResults.filter((r) => r.status === "success").length
  const errorCount = testResults.filter((r) => r.status === "error").length
  const warningCount = testResults.filter((r) => r.status === "warning").length

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Room Equipment API Test</h1>
          <p className="text-muted-foreground">Test the room equipment APIs and database structure</p>
        </div>
        <Button onClick={runTests} disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Running Tests...
            </>
          ) : (
            "Run Tests"
          )}
        </Button>
      </div>

      {testResults.length > 0 && (
        <>
          <Alert>
            <AlertDescription>
              <div className="flex items-center gap-4">
                <span className="font-medium">Test Results:</span>
                <Badge variant="default" className="bg-green-600">
                  {successCount} Passed
                </Badge>
                {warningCount > 0 && (
                  <Badge variant="secondary" className="bg-yellow-600">
                    {warningCount} Warnings
                  </Badge>
                )}
                {errorCount > 0 && <Badge variant="destructive">{errorCount} Failed</Badge>}
              </div>
            </AlertDescription>
          </Alert>

          <div className="grid gap-4">
            {testResults.map((result, index) => (
              <Card key={index} className={getStatusColor(result.status)}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(result.status)}
                      <span>{result.test}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          result.status === "success"
                            ? "default"
                            : result.status === "error"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {result.status}
                      </Badge>
                      <Badge variant="outline">{result.count} records</Badge>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {result.details && (
                    <div className="mb-4 p-3 bg-background rounded border">
                      <p className="text-sm font-medium">{result.details}</p>
                    </div>
                  )}
                  {result.error && (
                    <div className="mb-4 p-3 bg-red-100 text-red-800 rounded border border-red-200">
                      <p className="text-sm font-medium">Error: {result.error}</p>
                    </div>
                  )}
                  <details className="group">
                    <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                      View Response Data
                    </summary>
                    <pre className="mt-2 text-xs bg-muted p-3 rounded overflow-x-auto max-h-60 border">
                      {JSON.stringify(result.data, null, 2)}
                    </pre>
                  </details>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {testResults.length === 0 && !isLoading && (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">Click "Run Tests" to start testing the room equipment APIs</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
