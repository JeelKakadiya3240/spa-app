"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, Users, MapPin } from "lucide-react"
import { SimpleTimeClock } from "@/components/simple-time-clock"
import { StaffDayScheduler } from "@/components/staff-day-scheduler"

// Mock data - replace with actual API calls
const mockLocations = [
  { id: 1, name: "Downtown Spa", slug: "downtown" },
  { id: 2, name: "Westside Wellness", slug: "westside" },
  { id: 3, name: "Northside Retreat", slug: "northside" },
]

const mockUser = {
  id: 1,
  name: "Sarah Johnson",
  role: "Massage Therapist",
}

export default function StaffSchedulingPage() {
  const [selectedLocationId, setSelectedLocationId] = useState<number>(1)
  const [selectedLocation, setSelectedLocation] = useState(mockLocations[0])

  const handleLocationChange = (locationId: string) => {
    const id = Number.parseInt(locationId)
    const location = mockLocations.find((l) => l.id === id)
    setSelectedLocationId(id)
    setSelectedLocation(location || mockLocations[0])
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff Scheduling</h1>
          <p className="text-muted-foreground">Manage your work schedule and track your time</p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="px-3 py-1">
            <Users className="h-3 w-3 mr-1" />
            {mockUser.name}
          </Badge>
          <Badge variant="secondary" className="px-3 py-1">
            {mockUser.role}
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Location Selection
          </CardTitle>
          <CardDescription>Choose the location you want to manage scheduling for</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={selectedLocationId.toString()} onValueChange={handleLocationChange}>
            <SelectTrigger className="w-full max-w-xs">
              <SelectValue placeholder="Select a location" />
            </SelectTrigger>
            <SelectContent>
              {mockLocations.map((location) => (
                <SelectItem key={location.id} value={location.id.toString()}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Tabs defaultValue="clock" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="clock" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Time Clock
          </TabsTrigger>
          <TabsTrigger value="schedule" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Day Schedule
          </TabsTrigger>
          <TabsTrigger value="team" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Team Status
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="clock" className="space-y-4">
          <SimpleTimeClock userId={mockUser.id} locationId={selectedLocationId} />
        </TabsContent>

        <TabsContent value="schedule" className="space-y-4">
          <StaffDayScheduler
            userId={mockUser.id}
            locationId={selectedLocationId}
            locationName={selectedLocation.name}
          />
        </TabsContent>

        <TabsContent value="team" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Team Status
              </CardTitle>
              <CardDescription>View who's currently working at {selectedLocation.name}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Team status feature coming soon</p>
                <p className="text-sm">This will show who's currently clocked in, on break, or clocked out</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Time Clock History
              </CardTitle>
              <CardDescription>View your recent time entries and work patterns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>History feature coming soon</p>
                <p className="text-sm">This will show your recent time clock entries and work patterns</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
