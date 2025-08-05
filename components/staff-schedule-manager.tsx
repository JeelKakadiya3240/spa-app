"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Clock,
  Calendar,
  Users,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle,
  Coffee,
  Building,
  Settings,
} from "lucide-react"
import { toast } from "@/hooks/use-toast"

import {
  getLocationHours,
  getStaffSchedules,
  getUserSchedule,
  createStaffSchedule,
  deleteStaffSchedule,
  validateStaffSchedule,
  getLocationStaffCoverage,
  getAllStaffMembers,
  type StaffSchedule,
  type LocationHours,
} from "@/lib/staff-scheduling-corrected"

interface StaffScheduleManagerProps {
  locationId?: string
  userId?: string
}

const DAYS_OF_WEEK = [
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
  { value: 6, label: "Saturday", short: "Sat" },
  { value: 0, label: "Sunday", short: "Sun" },
]

export function StaffScheduleManager({ locationId, userId }: StaffScheduleManagerProps) {
  const [schedules, setSchedules] = useState<StaffSchedule[]>([])
  const [locationHours, setLocationHours] = useState<LocationHours[]>([])
  const [coverage, setCoverage] = useState<any>(null)
  const [staffMembers, setStaffMembers] = useState<any[]>([])
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0])
  const [isLoading, setIsLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [formData, setFormData] = useState({
    user_id: userId || "",
    location_id: locationId || "",
    day_of_week: 1,
    start_time: "09:00",
    end_time: "17:00",
    is_available: true,
    break_start: "12:00",
    break_end: "13:00",
    notes: "",
  })

  useEffect(() => {
    if (locationId) {
      fetchLocationData()
    }
  }, [locationId, selectedDate])

  useEffect(() => {
    loadStaffMembers()
  }, [])

  const loadStaffMembers = async () => {
    try {
      const staff = await getAllStaffMembers()
      setStaffMembers(staff)
    } catch (error) {
      console.error("Error loading staff members:", error)
    }
  }

  const fetchLocationData = async () => {
    if (!locationId) return

    setIsLoading(true)
    try {
      const [hoursData, schedulesData, coverageData] = await Promise.all([
        getLocationHours(locationId),
        userId ? getUserSchedule(userId, locationId) : getStaffSchedules(locationId),
        getLocationStaffCoverage(locationId, selectedDate),
      ])

      setLocationHours(hoursData)
      setSchedules(schedulesData)
      setCoverage(coverageData)
    } catch (error) {
      console.error("Error fetching location data:", error)
      toast({
        title: "Error",
        description: "Failed to load schedule data",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateSchedule = async () => {
    try {
      // Validate schedule against location hours
      const validation = await validateStaffSchedule(
        formData.location_id,
        formData.day_of_week,
        formData.start_time,
        formData.end_time,
      )

      if (!validation.isValid) {
        toast({
          title: "Validation Error",
          description: validation.errors.join(", "),
          variant: "destructive",
        })
        return
      }

      const newSchedule = await createStaffSchedule(
        formData.user_id,
        formData.location_id,
        formData.day_of_week,
        formData.start_time,
        formData.end_time,
        {
          isAvailable: formData.is_available,
          breakStart: formData.break_start,
          breakEnd: formData.break_end,
          notes: formData.notes,
        },
      )

      if (newSchedule) {
        toast({
          title: "Success",
          description: "Schedule created successfully",
        })
        setShowCreateForm(false)
        fetchLocationData()
      }
    } catch (error) {
      console.error("Error creating schedule:", error)
      toast({
        title: "Error",
        description: "Failed to create schedule",
        variant: "destructive",
      })
    }
  }

  const handleDeleteSchedule = async (scheduleId: string) => {
    try {
      const success = await deleteStaffSchedule(scheduleId)
      if (success) {
        toast({
          title: "Success",
          description: "Schedule deleted successfully",
        })
        fetchLocationData()
      }
    } catch (error) {
      console.error("Error deleting schedule:", error)
      toast({
        title: "Error",
        description: "Failed to delete schedule",
        variant: "destructive",
      })
    }
  }

  const formatTime = (time: string) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  }

  const getDayHours = (dayOfWeek: number) => {
    return locationHours.find((h) => h.day_of_week === dayOfWeek)
  }

  const getScheduleStatus = (schedule: StaffSchedule) => {
    const dayHours = getDayHours(schedule.day_of_week)
    if (!dayHours || dayHours.is_closed) {
      return { status: "warning", message: "Location closed" }
    }

    if (schedule.start_time < dayHours.open_time || schedule.end_time > dayHours.close_time) {
      return { status: "error", message: "Outside location hours" }
    }

    return { status: "success", message: "Valid schedule" }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Staff Scheduling</h2>
          <p className="text-muted-foreground">Manage staff schedules aligned with location operating hours</p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-auto"
          />
          <Button onClick={() => setShowCreateForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Schedule
          </Button>
        </div>
      </div>

      <Tabs defaultValue="schedules" className="space-y-4">
        <TabsList>
          <TabsTrigger value="schedules">Staff Schedules</TabsTrigger>
          <TabsTrigger value="coverage">Coverage Analysis</TabsTrigger>
          <TabsTrigger value="hours">Location Hours</TabsTrigger>
        </TabsList>

        <TabsContent value="schedules" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Weekly Staff Schedules
              </CardTitle>
              <CardDescription>Staff working hours must be within location operating hours</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {DAYS_OF_WEEK.map((day) => {
                  const daySchedules = schedules.filter((s) => s.day_of_week === day.value)
                  const dayHours = getDayHours(day.value)

                  return (
                    <div key={day.value} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">{day.label}</h3>
                          {dayHours ? (
                            dayHours.is_closed ? (
                              <Badge variant="secondary">Closed</Badge>
                            ) : (
                              <Badge variant="outline">
                                <Building className="h-3 w-3 mr-1" />
                                {formatTime(dayHours.open_time)} - {formatTime(dayHours.close_time)}
                              </Badge>
                            )
                          ) : (
                            <Badge variant="destructive">No hours set</Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {daySchedules.length} staff member{daySchedules.length !== 1 ? "s" : ""} scheduled
                        </div>
                      </div>

                      {daySchedules.length > 0 ? (
                        <div className="space-y-2">
                          {daySchedules.map((schedule) => {
                            const status = getScheduleStatus(schedule)
                            return (
                              <div
                                key={schedule.id}
                                className="flex items-center justify-between p-3 bg-muted rounded-lg"
                              >
                                <div className="flex items-center gap-3">
                                  <div>
                                    <div className="font-medium">{schedule.user?.full_name}</div>
                                    <div className="text-sm text-muted-foreground">
                                      {schedule.user?.role} • {schedule.user?.email}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm">
                                      {formatTime(schedule.start_time)} - {formatTime(schedule.end_time)}
                                    </span>
                                    {schedule.break_start && schedule.break_end && (
                                      <>
                                        <Coffee className="h-4 w-4 text-muted-foreground ml-2" />
                                        <span className="text-sm text-muted-foreground">
                                          Break: {formatTime(schedule.break_start)} - {formatTime(schedule.break_end)}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {status.status === "success" && <CheckCircle className="h-4 w-4 text-green-500" />}
                                  {status.status === "warning" && <AlertCircle className="h-4 w-4 text-yellow-500" />}
                                  {status.status === "error" && <AlertCircle className="h-4 w-4 text-red-500" />}
                                  <Button variant="ghost" size="sm" onClick={() => handleDeleteSchedule(schedule.id)}>
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="text-center py-4 text-muted-foreground">No staff scheduled for {day.label}</div>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="coverage" className="space-y-4">
          {coverage && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Staff Coverage Analysis
                </CardTitle>
                <CardDescription>
                  Hourly staff coverage for {new Date(selectedDate).toLocaleDateString()}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {coverage.locationHours ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-2xl font-bold">{coverage.staffSchedules.length}</div>
                        <div className="text-sm text-muted-foreground">Staff Scheduled</div>
                      </div>
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-2xl font-bold">
                          {formatTime(coverage.locationHours.open_time)} -{" "}
                          {formatTime(coverage.locationHours.close_time)}
                        </div>
                        <div className="text-sm text-muted-foreground">Operating Hours</div>
                      </div>
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-2xl font-bold">
                          {Math.max(...coverage.coverage.map((c) => c.staffCount), 0)}
                        </div>
                        <div className="text-sm text-muted-foreground">Peak Staff Count</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-semibold">Hourly Coverage</h4>
                      {coverage.coverage.map((hour) => (
                        <div key={hour.hour} className="flex items-center justify-between p-2 border rounded">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            <span className="font-medium">
                              {hour.hour}:00 - {hour.hour + 1}:00
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={hour.staffCount > 0 ? "default" : "secondary"}>
                              {hour.staffCount} staff
                            </Badge>
                            {hour.staffMembers.length > 0 && (
                              <div className="text-sm text-muted-foreground">{hour.staffMembers.join(", ")}</div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">Location is closed on this day</div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="hours" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                Location Operating Hours
              </CardTitle>
              <CardDescription>
                Operating hours are managed in Location Settings. Staff schedules must be within these hours.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <Settings className="h-4 w-4 text-blue-600" />
                  <span className="text-sm text-blue-800">
                    To modify operating hours, go to Admin → Locations and edit the location settings.
                  </span>
                </div>

                {DAYS_OF_WEEK.map((day) => {
                  const dayHours = getDayHours(day.value)
                  return (
                    <div key={day.value} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="font-medium">{day.label}</div>
                      <div>
                        {dayHours ? (
                          dayHours.is_closed ? (
                            <Badge variant="secondary">Closed</Badge>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4" />
                              <span>
                                {formatTime(dayHours.open_time)} - {formatTime(dayHours.close_time)}
                              </span>
                            </div>
                          )
                        ) : (
                          <Badge variant="destructive">Not configured</Badge>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Schedule Form */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-background rounded-lg shadow-lg max-w-md w-full">
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">Create Staff Schedule</h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <Label>Staff Member</Label>
                <Select
                  value={formData.user_id}
                  onValueChange={(value) => setFormData({ ...formData, user_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select staff member..." />
                  </SelectTrigger>
                  <SelectContent>
                    {staffMembers.map((staff) => (
                      <SelectItem key={staff.id} value={staff.id}>
                        {staff.full_name} ({staff.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Day of Week</Label>
                <Select
                  value={formData.day_of_week.toString()}
                  onValueChange={(value) => setFormData({ ...formData, day_of_week: Number.parseInt(value) })}
                >
                  <SelectTrigger>
                    <SelectValue />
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
                <div className="space-y-2">
                  <Label>Start Time</Label>
                  <Input
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Time</Label>
                  <Input
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Break Start</Label>
                  <Input
                    type="time"
                    value={formData.break_start}
                    onChange={(e) => setFormData({ ...formData, break_start: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Break End</Label>
                  <Input
                    type="time"
                    value={formData.break_end}
                    onChange={(e) => setFormData({ ...formData, break_end: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Optional notes about this schedule"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={formData.is_available}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_available: checked })}
                />
                <Label>Available for appointments</Label>
              </div>
            </div>
            <div className="p-6 border-t flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setShowCreateForm(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateSchedule}>Create Schedule</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
