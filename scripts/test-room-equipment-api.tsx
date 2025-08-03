"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default function TestRoomEquipmentAPI() {
  const [testResults, setTestResults] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const runTests = async () => {
    setIsLoading(true)
    const results = []

    try {
      // Test 1: Get all rooms
      console.log("Testing /api/rooms...")
      const roomsResponse = await fetch("/api/rooms")
      const roomsData = await roomsResponse.json()
      results.push({
        test: "Get Rooms",
        status: roomsResponse.ok ? "success" : "error",
        data: roomsData,
        count: roomsData.rooms?.length || 0,
      })

      // Test 2: Get all equipment
      console.log("Testing /api/equipment...")
      const equipmentResponse = await fetch("/api/equipment")
      const equipmentData = await equipmentResponse.json()
      results.push({
        test: "Get Equipment",
        status: equipmentResponse.ok ? "success" : "error",
        data: equipmentData,
        count: equipmentData.equipment?.length || 0,
      })

      // Test 3: Get room equipment for first room (if exists)
      if (roomsData.rooms && roomsData.rooms.length > 0) {
        const firstRoomId = roomsData.rooms[0].id
        console.log(`Testing /api/rooms/${firstRoomId}/equipment...`)
        const roomEquipmentResponse = await fetch(`/api/rooms/${firstRoomId}/equipment`)
        const roomEquipmentData = await roomEquipmentResponse.json()
        results.push({
          test: `Get Room Equipment (${roomsData.rooms[0].name})`,
          status: roomEquipmentResponse.ok ? "success" : "error",
          data: roomEquipmentData,
          count: roomEquipmentData.roomEquipment?.length || 0,
        })
      }

      // Test 4: Test room equipment structure
      console.log("Testing room equipment structure...")
      const structureResponse = await fetch("/api/rooms")
      if (structureResponse.ok) {
        const structureData = await structureResponse.json()
        const firstRoom = structureData.rooms?.[0]
        if (firstRoom && firstRoom.room_equipment) {
          const firstEquipment = firstRoom.room_equipment[0]
          const hasCorrectStructure =
            firstEquipment &&
            "is_built_in" in firstEquipment &&
            "is_active" in firstEquipment &&
            !("is_permanent" in firstEquipment)

          results.push({
            test: "Room Equipment Structure",
            status: hasCorrectStructure ? "success" : "error",
            data: firstEquipment || "No equipment found",
            count: hasCorrectStructure ? 1 : 0,
            details: hasCorrectStructure
              ? "✅ Correct structure: has is_built_in, is_active, no is_permanent"
              : "❌ Incorrect structure: missing required columns or has deprecated columns",
          })
        }
      }
    } catch (error) {
      results.push({
        test: "API Test Error",
        status: "error",
        data: error,
        count: 0,
      })
    }

    setTestResults(results)
    setIsLoading(false)
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Room Equipment API Test</h1>
          <p className="text-muted-foreground">Test the room equipment APIs and database structure</p>
        </div>
        <Button onClick={runTests} disabled={isLoading}>
          {isLoading ? "Running Tests..." : "Run Tests"}
        </Button>
      </div>

      {testResults.length > 0 && (
        <div className="grid gap-4">
          {testResults.map((result, index) => (
            <Card key={index} className={result.status === "error" ? "border-red-200" : "border-green-200"}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{result.test}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant={result.status === "success" ? "default" : "destructive"}>{result.status}</Badge>
                    <Badge variant="secondary">{result.count} records</Badge>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {result.details && (
                  <div className="mb-4 p-3 bg-muted rounded">
                    <p className="text-sm">{result.details}</p>
                  </div>
                )}
                <pre className="text-xs bg-muted p-3 rounded overflow-x-auto max-h-40">
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
