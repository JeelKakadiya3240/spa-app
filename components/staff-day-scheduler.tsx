"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Calendar, Clock, MapPin } from "lucide-react"
import { toast } from "sonner"
import {
  getStaffSchedule,
  updateStaffSchedule,
  getLocationOperatingHours,
  type StaffSchedule,
  type LocationOperatingHours,
} from "@/lib/simple-staff-scheduling"

interface StaffDaySchedulerProps {
  userId: string
  locationId: string
  locationName?: string
}

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday", short: "Sun" },
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
  { value: 6, label: "Saturday", short: "Sat" },
]

export function StaffDayScheduler({ userId, locationId, locationName }: StaffDaySchedulerProps) {
  const [schedule, setSchedule] = useState<StaffSchedule[]>([])
  const [operatingHours, setOperatingHours] = useState<LocationOperatingHours[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<number | null>(null)

  useEffect(() => {
    loadData()
  }, [userId, locationId])

  const loadData = async () => {
    setLoading(true)
    try {
      const [scheduleData, hoursData] = await Promise.all([
        getStaffSchedule(userId, locationId),
        getLocationOperatingHours(locationId),
      ])
      setSchedule(scheduleData)
      setOperatingHours(hoursData)
    } catch (error) {
      console.error("Error loading data:", error)
      toast.error("Failed to load schedule data")
    } finally {
      setLoading(false)
    }
  }

  const handleScheduleToggle = async (dayOfWeek: number, isScheduled: boolean) => {
    setUpdating(dayOfWeek)
    try {
      await updateStaffSchedule(userId, locationId, dayOfWeek, isScheduled)
      await loadData()
      toast.success(`Schedule updated for ${DAYS_OF_WEEK[dayOfWeek].label}`)
    } catch (error) {
      console.error("Error updating schedule:", error)
      toast.error("Failed to update schedule")
    } finally {
      setUpdating(null)
    }
  }

  const getScheduleForDay = (dayOfWeek: number): boolean => {
    const daySchedule = schedule.find((s) => s.day_of_week === dayOfWeek)
    return daySchedule?.is_scheduled || false
  }

  const getOperatingHoursForDay = (dayOfWeek: number): LocationOperatingHours | null => {
    return operatingHours.find((h) => h.day_of_week === dayOfWeek) || null
  }

  const formatTime = (timeString: string): string => {
    const time = new Date(`2000-01-01T${timeString}`)
    return time.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Weekly Schedule
          </CardTitle>
          <CardDescription className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            {locationName || `Location ${locationId}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {DAYS_OF_WEEK.map((day) => {
              const isScheduled = getScheduleForDay(day.value)
              const operatingHours = getOperatingHoursForDay(day.value)
              const isLocationOpen = operatingHours?.is_open || false
              const isUpdatingThisDay = updating === day.value

              return (
                <div key={day.value} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-16">
                      <Label className="font-medium">{day.short}</Label>
                      <div className="text-sm text-muted-foreground">{day.label}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isLocationOpen ? (
                        <Badge variant="outline" className="text-xs">
                          <Clock className="h-3 w-3 mr-1" />
                          {formatTime(operatingHours!.open_time)} - {formatTime(operatingHours!.close_time)}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">
                          Closed
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {isScheduled && (
                      <Badge variant="default" className="bg-green-500">
                        Scheduled
                      </Badge>
                    )}

                    <Switch
                      checked={isScheduled}
                      onCheckedChange={(checked) => handleScheduleToggle(day.value, checked)}
                      disabled={!isLocationOpen || isUpdatingThisDay}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-6 p-4 bg-muted rounded-lg">
            <h4 className="font-medium mb-2">Schedule Summary</h4>
            <div className="text-sm text-muted-foreground space-y-1">
              <p>• Toggle switches to assign working days</p>
              <p>• Staff can only be scheduled when location is open</p>
              <p>• Use the Time Clock tab to clock in/out on scheduled days</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
