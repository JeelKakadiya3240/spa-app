"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, Clock, MapPin, User, Plus, Edit, Trash2, Building, Loader2, Search, BarChart3 } from "lucide-react"
import { toast } from "sonner"
import type { StaffScheduleOverview } from "@/types/staff-schedules"

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

interface Room {
  id: string
  name: string
  room_type?: string
  location_id: string
}

interface Staff {
  id: string
  full_name: string
  email: string
  phone?: string
}

interface Location {
  id: string
  name: string
}

interface WorkloadSummary {
  staff_id: string
  staff_name: string
  total_hours: number
  room_count: number
  schedule_count: number
}

export default function StaffScheduleManagement() {
  const [schedules, setSchedules] = useState<StaffScheduleOverview[]>([])
  const [workload, setWorkload] = useState<WorkloadSummary[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [staff, setStaff] = useState<Staff[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Filters
  const [locationFilter, setLocationFilter] = useState("all")
  const [staffFilter, setStaffFilter] = useState("all")
  const [roomFilter, setRoomFilter] = useState("all")
  const [dayFilter, setDayFilter] = useState("all")
  const [searchTerm, setSearchTerm] = useState("")

  // Form states
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<StaffScheduleOverview | null>(null)
  const [formData, setFormData] = useState({
    staff_id: "",
    room_id: "",
    location_id: "",
    day_of_week: 1,
    start_time: "09:00",
    end_time: "17:00",
    week_start_date: "",
    week_end_date: "",
  })

  useEffect(() => {
    loadInitialData()
  }, [])

  useEffect(() => {
    loadSchedules()
  }, [locationFilter, staffFilter, roomFilter, dayFilter])

  const loadInitialData = async () => {
    try {
      const [roomsRes, staffRes, locationsRes] = await Promise.all([
        fetch("/api/rooms?active=true"),
        fetch("/api/users?role=staff&active=true"),
        fetch("/api/locations?active=true"),
      ])

      const [roomsData, staffData, locationsData] = await Promise.all([
        roomsRes.json(),
        staffRes.json(),
        locationsRes.json(),
      ])

      setRooms(roomsData.rooms || roomsData || [])
      setStaff(staffData.users || staffData || [])
      setLocations(locationsData.locations || locationsData || [])
    } catch (error) {
      console.error("Error loading initial data:", error)
      toast.error("Failed to load initial data")
    }
  }

  const loadSchedules = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.append("view", "overview")

      if (locationFilter !== "all") params.append("location_id", locationFilter)
      if (staffFilter !== "all") params.append("staff_id", staffFilter)
      if (roomFilter !== "all") params.append("room_id", roomFilter)
      if (dayFilter !== "all") params.append("day_of_week", dayFilter)

      const [schedulesRes, workloadRes] = await Promise.all([
        fetch(`/api/staff-schedules?${params.toString()}`),
        fetch(`/api/staff-schedules?view=workload&${params.toString()}`),
      ])

      const [schedulesData, workloadData] = await Promise.all([schedulesRes.json(), workloadRes.json()])

      if (schedulesRes.ok) {
        setSchedules(schedulesData.overview || [])
      } else {
        toast.error(schedulesData.error || "Failed to load schedules")
      }

      if (workloadRes.ok) {
        setWorkload(workloadData.workload || [])
      }
    } catch (error) {
      console.error("Error loading schedules:", error)
      toast.error("Failed to load schedules")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.staff_id || !formData.room_id || !formData.location_id) {
      toast.error("Please fill in all required fields")
      return
    }

    setSubmitting(true)
    try {
      const url = editingSchedule ? `/api/staff-schedules/${editingSchedule.id}` : "/api/staff-schedules"
      const method = editingSchedule ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (response.ok) {
        toast.success(editingSchedule ? "Schedule updated successfully!" : "Schedule created successfully!")
        setIsCreateDialogOpen(false)
        setEditingSchedule(null)
        resetForm()
        loadSchedules()
      } else {
        toast.error(result.error || "Failed to save schedule")
      }
    } catch (error) {
      console.error("Error saving schedule:", error)
      toast.error("Failed to save schedule")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (scheduleId: string) => {
    if (!confirm("Are you sure you want to delete this schedule?")) {
      return
    }

    try {
      const response = await fetch(`/api/staff-schedules/${scheduleId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast.success("Schedule deleted successfully!")
        loadSchedules()
      } else {
        const result = await response.json()
        toast.error(result.error || "Failed to delete schedule")
      }
    } catch (error) {
      console.error("Error deleting schedule:", error)
      toast.error("Failed to delete schedule")
    }
  }

  const resetForm = () => {
    setFormData({
      staff_id: "",
      room_id: "",
      location_id: "",
      day_of_week: 1,
      start_time: "09:00",
      end_time: "17:00",
      week_start_date: "",
      week_end_date: "",
    })
  }

  const openEditDialog = (schedule: StaffScheduleOverview) => {
    setEditingSchedule(schedule)
    setFormData({
      staff_id: schedule.staff_id,
      room_id: schedule.room_id,
      location_id: schedule.location_id,
      day_of_week: schedule.day_of_week,
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      week_start_date: schedule.week_start_date || "",
      week_end_date: schedule.week_end_date || "",
    })
    setIsCreateDialogOpen(true)
  }

  const getDayBadge = (dayOfWeek: number) => {
    const colors = [
      "bg-red-100 text-red-800", // Sunday
      "bg-blue-100 text-blue-800", // Monday
      "bg-green-100 text-green-800", // Tuesday
      "bg-yellow-100 text-yellow-800", // Wednesday
      "bg-purple-100 text-purple-800", // Thursday
      "bg-pink-100 text-pink-800", // Friday
      "bg-orange-100 text-orange-800", // Saturday
    ]

    return <Badge className={colors[dayOfWeek]}>{DAY_NAMES[dayOfWeek]}</Badge>
  }

  const filteredSchedules = schedules.filter((schedule) => {
    const matchesSearch =
      searchTerm === "" ||
      schedule.staff_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.room_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.location_name.toLowerCase().includes(searchTerm.toLowerCase())

    return matchesSearch
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Staff Schedule Management</h1>
          <p className="text-gray-600">Manage weekly staff assignments to rooms</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                resetForm()
                setEditingSchedule(null)
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              New Schedule
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingSchedule ? "Edit Schedule" : "Create New Schedule"}</DialogTitle>
              <DialogDescription>
                {editingSchedule ? "Update the schedule details" : "Assign staff to a room for specific days and times"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="location_id">Location *</Label>
                  <Select
                    value={formData.location_id}
                    onValueChange={(value) => {
                      setFormData((prev) => ({ ...prev, location_id: value }))
                      // Filter rooms by location
                      const locationRooms = rooms.filter((room) => room.location_id === value)
                      if (locationRooms.length > 0 && !locationRooms.find((r) => r.id === formData.room_id)) {
                        setFormData((prev) => ({ ...prev, room_id: "" }))
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent>
                      {locations.map((location) => (
                        <SelectItem key={location.id} value={location.id}>
                          <div className="flex items-center space-x-2">
                            <Building className="h-4 w-4" />
                            <span>{location.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="room_id">Room *</Label>
                  <Select
                    value={formData.room_id}
                    onValueChange={(value) => setFormData((prev) => ({ ...prev, room_id: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select room" />
                    </SelectTrigger>
                    <SelectContent>
                      {rooms
                        .filter((room) => !formData.location_id || room.location_id === formData.location_id)
                        .map((room) => (
                          <SelectItem key={room.id} value={room.id}>
                            <div className="flex items-center space-x-2">
                              <MapPin className="h-4 w-4" />
                              <span>{room.name}</span>
                              {room.room_type && <Badge variant="outline">{room.room_type}</Badge>}
                            </div>
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="staff_id">Staff Member *</Label>
                <Select
                  value={formData.staff_id}
                  onValueChange={(value) => setFormData((prev) => ({ ...prev, staff_id: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select staff member" />
                  </SelectTrigger>
                  <SelectContent>
                    {staff.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        <div>
                          <div className="font-medium">{member.full_name}</div>
                          <div className="text-sm text-gray-500">{member.email}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="day_of_week">Day of Week *</Label>
                  <Select
                    value={formData.day_of_week.toString()}
                    onValueChange={(value) => setFormData((prev) => ({ ...prev, day_of_week: Number.parseInt(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DAY_NAMES.map((day, index) => (
                        <SelectItem key={index} value={index.toString()}>
                          {day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="start_time">Start Time *</Label>
                  <Input
                    id="start_time"
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData((prev) => ({ ...prev, start_time: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_time">End Time *</Label>
                  <Input
                    id="end_time"
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData((prev) => ({ ...prev, end_time: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="week_start_date">Week Start Date (Optional)</Label>
                  <Input
                    id="week_start_date"
                    type="date"
                    value={formData.week_start_date}
                    onChange={(e) => setFormData((prev) => ({ ...prev, week_start_date: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="week_end_date">Week End Date (Optional)</Label>
                  <Input
                    id="week_end_date"
                    type="date"
                    value={formData.week_end_date}
                    onChange={(e) => setFormData((prev) => ({ ...prev, week_end_date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {editingSchedule ? "Updating..." : "Creating..."}
                    </>
                  ) : editingSchedule ? (
                    "Update Schedule"
                  ) : (
                    "Create Schedule"
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="schedules" className="space-y-4">
        <TabsList>
          <TabsTrigger value="schedules">Schedules</TabsTrigger>
          <TabsTrigger value="workload">Staff Workload</TabsTrigger>
        </TabsList>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-gray-500" />
            <Input
              placeholder="Search schedules..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-64"
            />
          </div>
          <Select value={locationFilter} onValueChange={setLocationFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={staffFilter} onValueChange={setStaffFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Staff</SelectItem>
              {staff.map((member) => (
                <SelectItem key={member.id} value={member.id}>
                  {member.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={roomFilter} onValueChange={setRoomFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Rooms</SelectItem>
              {rooms.map((room) => (
                <SelectItem key={room.id} value={room.id}>
                  {room.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={dayFilter} onValueChange={setDayFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Days</SelectItem>
              {DAY_NAMES.map((day, index) => (
                <SelectItem key={index} value={index.toString()}>
                  {day}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <TabsContent value="schedules" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Staff Room Schedules</CardTitle>
              <CardDescription>
                {filteredSchedules.length} schedule{filteredSchedules.length !== 1 ? "s" : ""} found
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  <span>Loading schedules...</span>
                </div>
              ) : filteredSchedules.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No schedules found</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Staff Member</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Room</TableHead>
                      <TableHead>Day</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Week Range</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSchedules.map((schedule) => (
                      <TableRow key={schedule.id}>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <User className="h-4 w-4" />
                            <div>
                              <div className="font-medium">{schedule.staff_name}</div>
                              <div className="text-sm text-gray-500">{schedule.staff_email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Building className="h-4 w-4" />
                            <span>{schedule.location_name}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <MapPin className="h-4 w-4" />
                            <span>{schedule.room_name}</span>
                            <Badge variant="outline">{schedule.room_type}</Badge>
                          </div>
                        </TableCell>
                        <TableCell>{getDayBadge(schedule.day_of_week)}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Clock className="h-4 w-4" />
                            <span>
                              {schedule.start_time} - {schedule.end_time}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {schedule.week_start_date || schedule.week_end_date ? (
                            <div className="text-sm">
                              {schedule.week_start_date && (
                                <div>From: {new Date(schedule.week_start_date).toLocaleDateString()}</div>
                              )}
                              {schedule.week_end_date && (
                                <div>To: {new Date(schedule.week_end_date).toLocaleDateString()}</div>
                              )}
                            </div>
                          ) : (
                            <Badge variant="secondary">Ongoing</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button variant="outline" size="sm" onClick={() => openEditDialog(schedule)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(schedule.id)}
                              className="text-red-600 hover:text-red-700"
                            >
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
              <CardTitle>Staff Workload Summary</CardTitle>
              <CardDescription>Overview of staff working hours and room assignments</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  <span>Loading workload data...</span>
                </div>
              ) : workload.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No workload data found</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Staff Member</TableHead>
                      <TableHead>Total Hours/Week</TableHead>
                      <TableHead>Rooms Assigned</TableHead>
                      <TableHead>Schedule Count</TableHead>
                      <TableHead>Workload</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {workload.map((staff) => (
                      <TableRow key={staff.staff_id}>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <User className="h-4 w-4" />
                            <span className="font-medium">{staff.staff_name}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Clock className="h-4 w-4" />
                            <span>{staff.total_hours}h</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{staff.room_count} rooms</Badge>
                        </TableCell>
                        <TableCell>{staff.schedule_count} schedules</TableCell>
                        <TableCell>
                          <Badge
                            className={
                              staff.total_hours > 40
                                ? "bg-red-100 text-red-800"
                                : staff.total_hours > 30
                                  ? "bg-yellow-100 text-yellow-800"
                                  : "bg-green-100 text-green-800"
                            }
                          >
                            {staff.total_hours > 40 ? "High" : staff.total_hours > 30 ? "Medium" : "Low"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
