"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, Users, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import {
  createStaffSchedule,
  updateStaffSchedule,
  deleteStaffSchedule,
  getStaffSchedules,
  getLocationHours,
  createLocationHours,
  getStaffCoverageForDate,
  getDayName,
  formatTimeRange,
  type StaffSchedule,
  type LocationHours,
  type StaffCoverage,
} from "@/lib/staff-scheduling-corrected"

interface StaffScheduleManagerProps {
  locationId: string
  locationName: string
}

export function StaffScheduleManager({ locationId, locationName }: StaffScheduleManagerProps) {
  const [schedules, setSchedules] = useState<StaffSchedule[]>([])
  const [locationHours, setLocationHours] = useState<LocationHours[]>([])
  const [coverage, setCoverage] = useState<StaffCoverage[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedDate, setSelectedDate] = useState(new Date())

  // Form states
  const [newSchedule, setNewSchedule] = useState({
    userId: "",
    dayOfWeek: 0,
    startTime: "09:00",
    endTime: "17:00",
  })

  const [newLocationHours, setNewLocationHours] = useState({
    dayOfWeek: 0,
    openTime: "08:00",
    closeTime: "20:00",
  })

  useEffect(() => {
    loadData()
  }, [locationId])

  useEffect(() => {
    loadCoverage()
  }, [selectedDate, locationId])

  const loadData = async () => {
    try {
      const [schedulesData, hoursData] = await Promise.all([
        getStaffSchedules(locationId),
        getLocationHours(locationId),
      ])
      setSchedules(schedulesData)
      setLocationHours(hoursData)
    } catch (error) {
      console.error("Error loading data:", error)
      toast.error("Failed to load schedule data")
    }
  }

  const loadCoverage = async () => {
    try {
      const coverageData = await getStaffCoverageForDate(locationId, selectedDate)
      setCoverage(coverageData)
    } catch (error) {
      console.error("Error loading coverage:", error)
    }
  }

  const handleCreateSchedule = async () => {
    if (!newSchedule.userId) {
      toast.error("Please select a staff member")
      return
    }

    setLoading(true)
    try {
      await createStaffSchedule(
        newSchedule.userId,
        locationId,
        newSchedule.dayOfWeek,
        newSchedule.startTime,
        newSchedule.endTime,
      )

      setNewSchedule({
        userId: "",
        dayOfWeek: 0,
        startTime: "09:00",
        endTime: "17:00",
      })

      await loadData()
      toast.success("Schedule created successfully!")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create schedule")
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteSchedule = async (scheduleId: string) => {
    setLoading(true)
    try {
      await deleteStaffSchedule(scheduleId)
      await loadData()
      toast.success("Schedule deleted successfully!")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete schedule")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateLocationHours = async () => {
    setLoading(true)
    try {
      await createLocationHours(
        locationId,
        newLocationHours.dayOfWeek,
        newLocationHours.openTime,
        newLocationHours.closeTime,
      )

      setNewLocationHours({
        dayOfWeek: 0,
        openTime: "08:00",
        closeTime: "20:00",
      })

      await loadData()
      toast.success("Location hours created successfully!")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create location hours")
    } finally {
      setLoading(false)
    }
  }

  const toggleScheduleAvailability = async (schedule: StaffSchedule) => {
    setLoading(true)
    try {
      await updateStaffSchedule(schedule.id, {
        is_available: !schedule.is_available,
      })
      await loadData()
      toast.success("Schedule updated successfully!")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update schedule")
    } finally {
      setLoading(false)
    }
  }

  const groupSchedulesByDay = () => {
    const grouped: { [key: number]: StaffSchedule[] } = {}
    schedules.forEach((schedule) => {
      if (!grouped[schedule.day_of_week]) {
        grouped[schedule.day_of_week] = []
      }
      grouped[schedule.day_of_week].push(schedule)
    })
    return grouped
  }

  const groupLocationHoursByDay = () => {
    const grouped: { [key: number]: LocationHours } = {}
    locationHours.forEach((hours) => {
      grouped[hours.day_of_week] = hours
    })
    return grouped
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Staff Schedule Manager</h2>
          <p className="text-gray-600">Manage schedules for {locationName}</p>
        </div>
      </div>

      {/* Location Hours Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Location Operating Hours
          </CardTitle>
          <CardDescription>Set the operating hours for each day of the week</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label>Day of Week</Label>
              <Select
                value={newLocationHours.dayOfWeek.toString()}
                onValueChange={(value) =>
                  setNewLocationHours({ ...newLocationHours, dayOfWeek: Number.parseInt(value) })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                    <SelectItem key={day} value={day.toString()}>
                      {getDayName(day)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Open Time</Label>
              <Input
                type="time"
                value={newLocationHours.openTime}
                onChange={(e) => setNewLocationHours({ ...newLocationHours, openTime: e.target.value })}
              />
            </div>
            <div>
              <Label>Close Time</Label>
              <Input
                type="time"
                value={newLocationHours.closeTime}
                onChange={(e) => setNewLocationHours({ ...newLocationHours, closeTime: e.target.value })}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={handleCreateLocationHours} disabled={loading}>
                <Plus className="h-4 w-4 mr-2" />
                Add Hours
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(groupLocationHoursByDay()).map(([day, hours]) => (
              <Card key={day} className="p-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">{getDayName(Number.parseInt(day))}</h4>
                  <Badge variant={hours.is_closed ? "secondary" : "default"}>
                    {hours.is_closed ? "Closed" : "Open"}
                  </Badge>
                </div>
                {!hours.is_closed && (
                  <p className="text-sm text-gray-600 mt-1">{formatTimeRange(hours.open_time, hours.close_time)}</p>
                )}
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Staff Schedule Creation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Create Staff Schedule
          </CardTitle>
          <CardDescription>Add new staff schedules for the week</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <Label>Staff Member</Label>
              <Input
                placeholder="User ID"
                value={newSchedule.userId}
                onChange={(e) => setNewSchedule({ ...newSchedule, userId: e.target.value })}
              />
            </div>
            <div>
              <Label>Day of Week</Label>
              <Select
                value={newSchedule.dayOfWeek.toString()}
                onValueChange={(value) => setNewSchedule({ ...newSchedule, dayOfWeek: Number.parseInt(value) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                    <SelectItem key={day} value={day.toString()}>
                      {getDayName(day)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Start Time</Label>
              <Input
                type="time"
                value={newSchedule.startTime}
                onChange={(e) => setNewSchedule({ ...newSchedule, startTime: e.target.value })}
              />
            </div>
            <div>
              <Label>End Time</Label>
              <Input
                type="time"
                value={newSchedule.endTime}
                onChange={(e) => setNewSchedule({ ...newSchedule, endTime: e.target.value })}
              />
            </div>
            <div className="flex items-end">
              <Button onClick={handleCreateSchedule} disabled={loading}>
                <Plus className="h-4 w-4 mr-2" />
                Add Schedule
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Current Schedules */}
      <Card>
        <CardHeader>
          <CardTitle>Current Schedules</CardTitle>
          <CardDescription>Manage existing staff schedules</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {Object.entries(groupSchedulesByDay()).map(([day, daySchedules]) => (
              <div key={day}>
                <h4 className="font-medium text-lg mb-3">{getDayName(Number.parseInt(day))}</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {daySchedules.map((schedule) => (
                    <Card key={schedule.id} className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">Staff: {schedule.user_id.slice(0, 8)}...</span>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={schedule.is_available}
                            onCheckedChange={() => toggleScheduleAvailability(schedule)}
                          />
                          <Button size="sm" variant="destructive" onClick={() => handleDeleteSchedule(schedule.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">{formatTimeRange(schedule.start_time, schedule.end_time)}</p>
                      <Badge variant={schedule.is_available ? "default" : "secondary"} className="mt-2">
                        {schedule.is_available ? "Available" : "Unavailable"}
                      </Badge>
                    </Card>
                  ))}
                </div>
                {daySchedules.length === 0 && <p className="text-gray-500 text-sm">No schedules for this day</p>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Staff Coverage Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Staff Coverage Analysis
          </CardTitle>
          <CardDescription>View staffing levels throughout the day</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Select Date</Label>
            <Input
              type="date"
              value={selectedDate.toISOString().split("T")[0]}
              onChange={(e) => setSelectedDate(new Date(e.target.value))}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {coverage.map((hourCoverage) => (
              <Card key={hourCoverage.hour} className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">
                    {hourCoverage.hour}:00 - {hourCoverage.hour + 1}:00
                  </span>
                  <Badge variant={hourCoverage.staff_count > 0 ? "default" : "secondary"}>
                    {hourCoverage.staff_count} staff
                  </Badge>
                </div>
                {hourCoverage.staff_members.length > 0 && (
                  <div className="space-y-1">
                    {hourCoverage.staff_members.map((staff) => (
                      <p key={staff.user_id} className="text-xs text-gray-600">
                        {staff.name} ({formatTimeRange(staff.start_time, staff.end_time)})
                      </p>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
