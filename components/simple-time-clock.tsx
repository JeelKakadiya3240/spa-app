"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Clock, Play, Square, Coffee, LogOut } from "lucide-react"
import { toast } from "sonner"
import {
  getCurrentTimeClockEntry,
  clockIn,
  clockOut,
  startBreak,
  endBreak,
  formatTime,
  type TimeClockEntry,
} from "@/lib/staff-scheduling-corrected"

interface SimpleTimeClockProps {
  userId: string
  locationId: string
}

export function SimpleTimeClock({ userId, locationId }: SimpleTimeClockProps) {
  const [currentEntry, setCurrentEntry] = useState<TimeClockEntry | null>(null)
  const [loading, setLoading] = useState(false)
  const [notes, setNotes] = useState("")
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    loadCurrentEntry()
    const interval = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])

  const loadCurrentEntry = async () => {
    try {
      const entry = await getCurrentTimeClockEntry(userId)
      setCurrentEntry(entry)
    } catch (error) {
      console.error("Error loading current entry:", error)
    }
  }

  const handleClockIn = async () => {
    setLoading(true)
    try {
      await clockIn(userId, locationId, notes)
      setNotes("")
      await loadCurrentEntry()
      toast.success("Clocked in successfully!")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to clock in")
    } finally {
      setLoading(false)
    }
  }

  const handleClockOut = async () => {
    setLoading(true)
    try {
      await clockOut(userId)
      await loadCurrentEntry()
      toast.success("Clocked out successfully!")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to clock out")
    } finally {
      setLoading(false)
    }
  }

  const handleStartBreak = async () => {
    setLoading(true)
    try {
      await startBreak(userId)
      await loadCurrentEntry()
      toast.success("Break started!")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to start break")
    } finally {
      setLoading(false)
    }
  }

  const handleEndBreak = async () => {
    setLoading(true)
    try {
      await endBreak(userId)
      await loadCurrentEntry()
      toast.success("Break ended!")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to end break")
    } finally {
      setLoading(false)
    }
  }

  const getWorkingTime = () => {
    if (!currentEntry?.clock_in_time) return 0

    const clockInTime = new Date(currentEntry.clock_in_time)
    const now = currentTime
    const totalMinutes = Math.floor((now.getTime() - clockInTime.getTime()) / (1000 * 60))

    return Math.max(0, totalMinutes - currentEntry.total_break_minutes)
  }

  const getBreakTime = () => {
    if (!currentEntry) return 0

    let totalBreakMinutes = currentEntry.total_break_minutes

    // Add current break time if on break
    if (currentEntry.status === "on_break" && currentEntry.break_start_time) {
      const breakStartTime = new Date(currentEntry.break_start_time)
      const currentBreakMinutes = Math.floor((currentTime.getTime() - breakStartTime.getTime()) / (1000 * 60))
      totalBreakMinutes += currentBreakMinutes
    }

    return totalBreakMinutes
  }

  const getStatusBadge = () => {
    if (!currentEntry) {
      return <Badge variant="secondary">Clocked Out</Badge>
    }

    switch (currentEntry.status) {
      case "clocked_in":
        return (
          <Badge variant="default" className="bg-green-500">
            Working
          </Badge>
        )
      case "on_break":
        return (
          <Badge variant="default" className="bg-yellow-500">
            On Break
          </Badge>
        )
      default:
        return <Badge variant="secondary">Clocked Out</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Time Clock
          </CardTitle>
          <CardDescription>Current time: {currentTime.toLocaleTimeString()}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Status:</span>
            {getStatusBadge()}
          </div>

          {currentEntry && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Working Time</Label>
                  <div className="text-2xl font-bold text-green-600">{formatTime(getWorkingTime())}</div>
                </div>
                <div>
                  <Label className="text-sm font-medium">Break Time</Label>
                  <div className="text-2xl font-bold text-yellow-600">{formatTime(getBreakTime())}</div>
                </div>
              </div>

              {currentEntry.clock_in_time && (
                <div>
                  <Label className="text-sm font-medium">Clocked in at:</Label>
                  <div className="text-sm text-gray-600">
                    {new Date(currentEntry.clock_in_time).toLocaleTimeString()}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex gap-2">
            {!currentEntry ? (
              <Button onClick={handleClockIn} disabled={loading} className="flex-1">
                <Play className="h-4 w-4 mr-2" />
                Clock In
              </Button>
            ) : (
              <>
                {currentEntry.status === "clocked_in" && (
                  <>
                    <Button
                      onClick={handleStartBreak}
                      disabled={loading}
                      variant="outline"
                      className="flex-1 bg-transparent"
                    >
                      <Coffee className="h-4 w-4 mr-2" />
                      Start Break
                    </Button>
                    <Button onClick={handleClockOut} disabled={loading} variant="destructive" className="flex-1">
                      <LogOut className="h-4 w-4 mr-2" />
                      Clock Out
                    </Button>
                  </>
                )}

                {currentEntry.status === "on_break" && (
                  <>
                    <Button onClick={handleEndBreak} disabled={loading} className="flex-1">
                      <Square className="h-4 w-4 mr-2" />
                      End Break
                    </Button>
                    <Button onClick={handleClockOut} disabled={loading} variant="destructive" className="flex-1">
                      <LogOut className="h-4 w-4 mr-2" />
                      Clock Out
                    </Button>
                  </>
                )}
              </>
            )}
          </div>

          {!currentEntry && (
            <div>
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any notes about your shift..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1"
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
