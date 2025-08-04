"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Calendar, Clock, Users, MapPin, Plus, Edit, Trash2, AlertCircle } from "lucide-react"
import { toast } from "sonner"

interface Location {
  id: string
  name: string
  slug: string
}

interface Staff {
  id: string
  full_name: string
  email: string
  role: string
}

interface Room {
  id: string
  name: string
  room_type: string
  capacity: number
}

interface StaffSchedule {
  id: string
  location_id: string
  staff_id: string
  room_id: string
  day_of_week: number
  start_time: string
  end_time: string
  start_date?: string
  end_date?: string
  is_active: boolean
  staff?: Staff
  room?: Room
  location?: Location
}

interface StaffWorkload {
  staff_id: string
  staff_name: string
  total_hours: number
  room_count: number
  schedules: StaffSchedule[]
}

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
]

export default function StaffScheduleManagement() {
  const [selectedLocation, setSelectedLocation] = useState<string>("")
  const [locations, setLocations] = useState<Location[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [schedules, setSchedules] = useState<StaffSchedule[]>([])
  const [workloads, setWorkloads] = useState<StaffWorkload[]>([])
  const [loading, setLoading] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<StaffSchedule | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    staff_id: "",
    room_id: "",
    day_of_week: "",
    start_time: "",
    end_time: "",
    start_date: "",
    end_date: "",
  })

  // Load locations on mount
  useEffect(() => {
    loadLocations()
  }, [])

  // Load location-specific data when location changes
  useEffect(() => {
    if (selectedLocation) {
      loadLocationData()
    }
  }, [selectedLocation])

  const loadLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data = await response.json()
      setLocations(Array.isArray(data) ? data : [])

      // Auto-select if only one location
      if (data.length === 1) {
        setSelectedLocation(data[0].id)
      }
    } catch (error) {
      console.error("Error loading locations:", error)
      toast.error("Failed to load locations")
      setLocations([])
    }
  }

  const loadLocationData = async () => {
    if (!selectedLocation) return

    setLoading(true)
    try {
      // Load staff for location
      const staffResponse = await fetch(`/api/users?location_id=${selectedLocation}`)
      if (staffResponse.ok) {
        const staffData = await staffResponse.json()
        setStaff(Array.isArray(staffData) ? staffData : [])
      } else {
        setStaff([])
      }

      // Load rooms for location
      const roomsResponse = await fetch(`/api/rooms?location_id=${selectedLocation}`)
      if (roomsResponse.ok) {
        const roomsData = await roomsResponse.json()
        setRooms(Array.isArray(roomsData) ? roomsData : [])
      } else {
        setRooms([])
      }

      // Load schedules for location
      const schedulesResponse = await fetch(`/api/staff-schedules?location_id=${selectedLocation}`)
      if (schedulesResponse.ok) {
        const schedulesData = await schedulesResponse.json()
        setSchedules(Array.isArray(schedulesData) ? schedulesData : [])
      } else {
        setSchedules([])
      }

      // Load workloads for location
      const workloadsResponse = await fetch(`/api/staff-schedules?location_id=${selectedLocation}&action=workload`)
      if (workloadsResponse.ok) {
        const workloadsData = await workloadsResponse.json()
        setWorkloads(Array.isArray(workloadsData) ? workloadsData : [])
      } else {
        setWorkloads([])
      }
    } catch (error) {
      console.error("Error loading location data:", error)
      toast.error("Failed to load location data")
      setStaff([])
      setRooms([])
      setSchedules([])
      setWorkloads([])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLocation) {
      toast.error("Please select a location first")
      return
    }

    try {
      const payload = {
        ...formData,
        location_id: selectedLocation,
        day_of_week: Number.parseInt(formData.day_of_week),
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
      }

      const url = editingSchedule ? `/api/staff-schedules/${editingSchedule.id}` : "/api/staff-schedules"
      const method = editingSchedule ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to save schedule")
      }

      toast.success(`Schedule ${editingSchedule ? "updated" : "created"} successfully`)

      setIsDialogOpen(false)
      setEditingSchedule(null)
      resetForm()
      loadLocationData()
    } catch (error) {
      console.error("Error saving schedule:", error)
      toast.error(error instanceof Error ? error.message : "Failed to save schedule")
    }
  }

  const handleEdit = (schedule: StaffSchedule) => {
    setEditingSchedule(schedule)
    setFormData({
      staff_id: schedule.staff_id,
      room_id: schedule.room_id,
      day_of_week: schedule.day_of_week.toString(),
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      start_date: schedule.start_date || "",
      end_date: schedule.end_date || "",
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (scheduleId: string) => {
    if (!confirm("Are you sure you want to delete this schedule?")) return

    try {
      const response = await fetch(`/api/staff-schedules/${scheduleId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete schedule")
      }

      toast.success("Schedule deleted successfully")
      loadLocationData()
    } catch (error) {
      console.error("Error deleting schedule:", error)
      toast.error("Failed to delete schedule")
    }
  }

  const resetForm = () => {
    setFormData({
      staff_id: "",
      room_id: "",
      day_of_week: "",
      start_time: "",
      end_time: "",
      start_date: "",
      end_date: "",
    })
  }

  const formatTime = (time: string) => {
    try {
      return new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch {
      return time
    }
  }

  if (!selectedLocation) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          <h1 className="text-2xl font-bold">Staff Schedule Management</h1>
        </div>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Please select a location to manage staff schedules.</AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>Select Location</CardTitle>
            <CardDescription>Choose a location to view and manage staff room schedules</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedLocation} onValueChange={setSelectedLocation}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a location..." />
              </SelectTrigger>
              <SelectContent>
                {locations.map((location) => (
                  <SelectItem key={location.id} value={location.id}>
                    {location.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>
    )
  }

  const selectedLocationName = locations.find((l) => l.id === selectedLocation)?.name || "Unknown Location"

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          <h1 className="text-2xl font-bold">Staff Schedules - {selectedLocationName}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedLocation} onValueChange={setSelectedLocation}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  resetForm()
                  setEditingSchedule(null)
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Schedule
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{editingSchedule ? "Edit Schedule" : "Create New Schedule"}</DialogTitle>
                <DialogDescription>
                  Assign staff to rooms for specific days and times at {selectedLocationName}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="staff_id">Staff Member</Label>
                  <Select
                    value={formData.staff_id}
                    onValueChange={(value) => setFormData({ ...formData, staff_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select staff member..." />
                    </SelectTrigger>
                    <SelectContent>
                      {staff.map((member) => (
                        <SelectItem key={member.id} value={member.id}>
                          {member.full_name} ({member.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="room_id">Room</Label>
                  <Select
                    value={formData.room_id}
                    onValueChange={(value) => setFormData({ ...formData, room_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select room..." />
                    </SelectTrigger>
                    <SelectContent>
                      {rooms.map((room) => (
                        <SelectItem key={room.id} value={room.id}>
                          {room.name} ({room.room_type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="day_of_week">Day of Week</Label>
                  <Select
                    value={formData.day_of_week}
                    onValueChange={(value) => setFormData({ ...formData, day_of_week: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select day..." />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS_OF_WEEK.map((day) => (
                        <SelectItem key={day.value} value={day.value.toString()}>
                          {day.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start_time">Start Time</Label>
                    <Input
                      id="start_time"
                      type="time"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="end_time">End Time</Label>
                    <Input
                      id="end_time"
                      type="time"
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start_date">Start Date (Optional)</Label>
                    <Input
                      id="start_date"
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="end_date">End Date (Optional)</Label>
                    <Input
                      id="end_date"
                      type="date"
                      value={formData.end_date}
                      onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">{editingSchedule ? "Update" : "Create"} Schedule</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="schedules" className="space-y-4">
        <TabsList>
          <TabsTrigger value="schedules">Current Schedules</TabsTrigger>
          <TabsTrigger value="workload">Staff Workload</TabsTrigger>
        </TabsList>

        <TabsContent value="schedules" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Staff Room Schedules
              </CardTitle>
              <CardDescription>Weekly staff assignments to rooms at {selectedLocationName}</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">Loading schedules...</div>
              ) : schedules.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No schedules found. Create your first staff schedule to get started.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Staff Member</TableHead>
                      <TableHead>Room</TableHead>
                      <TableHead>Day</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schedules.map((schedule) => (
                      <TableRow key={schedule.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{schedule.staff?.full_name || "Unknown Staff"}</div>
                            <div className="text-sm text-muted-foreground">{schedule.staff?.email || ""}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{schedule.room?.name || "Unknown Room"}</div>
                            <div className="text-sm text-muted-foreground">{schedule.room?.room_type || ""}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {DAYS_OF_WEEK.find((d) => d.value === schedule.day_of_week)?.label || "Unknown"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {formatTime(schedule.start_time)} - {formatTime(schedule.end_time)}
                          </div>
                        </TableCell>
                        <TableCell>
                          {(() => {
                            try {
                              const start = new Date(`2000-01-01T${schedule.start_time}`)
                              const end = new Date(`2000-01-01T${schedule.end_time}`)
                              const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60)
                              return `${hours}h`
                            } catch {
                              return "N/A"
                            }
                          })()}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(schedule)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(schedule.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workload" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Staff Workload Summary
              </CardTitle>
              <CardDescription>Weekly hours and room assignments for staff at {selectedLocationName}</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">Loading workload data...</div>
              ) : workloads.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No workload data available. Create staff schedules to see workload distribution.
                </div>
              ) : (
                <div className="space-y-4">
                  {workloads.map((workload) => (
                    <Card key={workload.staff_id}>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{workload.staff_name}</CardTitle>
                          <div className="flex items-center gap-4">
                            <Badge variant="secondary">{workload.total_hours}h/week</Badge>
                            <Badge variant="outline">{workload.room_count} rooms</Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                          {workload.schedules.map((schedule) => (
                            <div key={schedule.id} className="p-3 border rounded-lg">
                              <div className="font-medium">{schedule.room?.name || "Unknown Room"}</div>
                              <div className="text-sm text-muted-foreground">
                                {DAYS_OF_WEEK.find((d) => d.value === schedule.day_of_week)?.label || "Unknown"}
                              </div>
                              <div className="text-sm">
                                {formatTime(schedule.start_time)} - {formatTime(schedule.end_time)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
