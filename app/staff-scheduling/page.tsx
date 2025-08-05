"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { toast } from "@/hooks/use-toast"
import { MapPin, Users, Clock, Calendar, CheckCircle, Building } from "lucide-react"

import { StaffScheduleManager } from "@/components/staff-schedule-manager"
import { SimpleTimeClock } from "@/components/simple-time-clock"
import { getAllLocations, getAllStaffMembers } from "@/lib/staff-scheduling-corrected"

export default function StaffSchedulingPage() {
  const [selectedLocationId, setSelectedLocationId] = useState<string>("")
  const [selectedUserId, setSelectedUserId] = useState<string>("")
  const [locations, setLocations] = useState<any[]>([])
  const [staffMembers, setStaffMembers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    try {
      const [locationsData, staffData] = await Promise.all([getAllLocations(), getAllStaffMembers()])

      setLocations(locationsData)
      setStaffMembers(staffData)

      // Auto-select first location if available
      if (locationsData.length > 0) {
        setSelectedLocationId(locationsData[0].id)
      }
    } catch (error) {
      console.error("Error loading initial data:", error)
      toast({
        title: "Error",
        description: "Failed to load locations and staff data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const selectedLocation = locations.find((l) => l.id === selectedLocationId)
  const selectedUser = staffMembers.find((u) => u.id === selectedUserId)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff Scheduling</h1>
          <p className="text-muted-foreground">Manage staff schedules and time tracking across all locations</p>
        </div>
      </div>

      {/* Location and User Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Location & Staff Selection
          </CardTitle>
          <CardDescription>Select a location and staff member to manage schedules and time tracking</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Location</Label>
              <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a location..." />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        {location.name} - {location.city}, {location.state}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Staff Member (for Time Clock)</Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a staff member..." />
                </SelectTrigger>
                <SelectContent>
                  {staffMembers.map((staff) => (
                    <SelectItem key={staff.id} value={staff.id}>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        {staff.full_name} ({staff.role})
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedLocation && (
            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">
                Selected: <strong>{selectedLocation.name}</strong> in {selectedLocation.city}, {selectedLocation.state}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedLocationId ? (
        <Tabs defaultValue="schedules" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="schedules" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Schedule Management
            </TabsTrigger>
            <TabsTrigger value="timeclock" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Time Clock
            </TabsTrigger>
          </TabsList>

          <TabsContent value="schedules">
            <StaffScheduleManager locationId={selectedLocationId} userId={selectedUserId} />
          </TabsContent>

          <TabsContent value="timeclock">
            {selectedUserId ? (
              <SimpleTimeClock
                userId={selectedUserId}
                locationId={selectedLocationId}
                userName={selectedUser?.full_name}
                locationName={selectedLocation?.name}
              />
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Users className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Select a Staff Member</h3>
                  <p className="text-muted-foreground text-center">
                    Please select a staff member from the dropdown above to use the time clock feature.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Select a Location</h3>
            <p className="text-muted-foreground text-center">
              Please select a location from the dropdown above to manage staff schedules and time tracking.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
