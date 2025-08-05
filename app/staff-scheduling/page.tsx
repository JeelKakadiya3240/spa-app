"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StaffScheduleManager } from "@/components/staff-schedule-manager"
import { SimpleTimeClock } from "@/components/simple-time-clock"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { supabase } from "@/lib/supabase"

interface Location {
  id: string
  name: string
  slug: string
}

interface User {
  id: string
  email: string
  full_name: string
}

export default function StaffSchedulingPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [selectedLocationId, setSelectedLocationId] = useState<string>("")
  const [selectedUserId, setSelectedUserId] = useState<string>("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [locationsResponse, usersResponse] = await Promise.all([
        supabase.from("locations").select("id, name, slug").eq("is_active", true),
        supabase.from("user_profiles").select("id, email, full_name").eq("is_active", true),
      ])

      if (locationsResponse.data) setLocations(locationsResponse.data)
      if (usersResponse.data) setUsers(usersResponse.data)

      // Set default selections
      if (locationsResponse.data && locationsResponse.data.length > 0) {
        setSelectedLocationId(locationsResponse.data[0].id)
      }
      if (usersResponse.data && usersResponse.data.length > 0) {
        setSelectedUserId(usersResponse.data[0].id)
      }
    } catch (error) {
      console.error("Error loading data:", error)
    } finally {
      setLoading(false)
    }
  }

  const selectedLocation = locations.find((l) => l.id === selectedLocationId)
  const selectedUser = users.find((u) => u.id === selectedUserId)

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Staff Scheduling</h1>
        <p className="text-gray-600">Manage staff schedules and time tracking</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Select Location and User</CardTitle>
          <CardDescription>Choose the location and user for scheduling operations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Location</label>
              <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">User</label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a user" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedLocationId && selectedUserId && (
        <Tabs defaultValue="schedule" className="space-y-6">
          <TabsList>
            <TabsTrigger value="schedule">Schedule Management</TabsTrigger>
            <TabsTrigger value="timeclock">Time Clock</TabsTrigger>
          </TabsList>

          <TabsContent value="schedule">
            <StaffScheduleManager
              locationId={selectedLocationId}
              locationName={selectedLocation?.name || "Unknown Location"}
            />
          </TabsContent>

          <TabsContent value="timeclock">
            <SimpleTimeClock userId={selectedUserId} locationId={selectedLocationId} />
          </TabsContent>
        </Tabs>
      )}

      {(!selectedLocationId || !selectedUserId) && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-500">Please select both a location and user to continue.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
