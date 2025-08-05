"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Clock, Play, Square, Coffee, CoffeeIcon, User, MapPin, Calendar } from "lucide-react"
import { toast } from "@/hooks/use-toast"

import {
  getCurrentTimeClockEntry,
  clockIn,
  clockOut,
  startBreak,
  endBreak,
  type TimeClockEntry,
} from "@/lib/staff-scheduling-corrected"

interface SimpleTimeClockProps {
  userId: string
  locationId: string
  userName?: string
  locationName?: string
}

export function SimpleTimeClock({ userId, locationId, userName, locationName }: SimpleTimeClockProps) {
  const [currentEntry, setCurrentEntry] = useState<TimeClockEntry | null>(null)
  const [loading, setLoading] = useState(false)
  const [notes, setNotes] = useState("")
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    loadCurrentEntry()
    const interval = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(interval)
  }, [userId])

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
      const entry = await clockIn(userId, locationId, notes)
      setCurrentEntry(entry)
      setNotes("")
      toast({
        title: "Clocked In",
        description: "Successfully clocked in for your shift",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to clock in",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleClockOut = async () => {
    setLoading(true)
    try {
      const entry = await clockOut(userId)
      setCurrentEntry(null)
      toast({
        title: "Clocked Out",
        description: "Successfully clocked out from your shift",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to clock out",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleStartBreak = async () => {
    setLoading(true)
    try {
      const entry = await startBreak(userId)
      setCurrentEntry(entry)
      toast({
        title: "Break Started",
        description: "Enjoy your break!",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to start break",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleEndBreak = async () => {
    setLoading(true)
    try {
      const entry = await endBreak(userId)
      setCurrentEntry(entry)
      toast({
        title: "Break Ended",
        description: "Welcome back to work!",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to end break",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    })
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const calculateWorkedTime = () => {
    if (!currentEntry?.clock_in_time) return "0h 0m"

    const clockInTime = new Date(currentEntry.clock_in_time)
    const now = new Date()
    const diffMs = now.getTime() - clockInTime.getTime()
    const diffMinutes = Math.floor(diffMs / (1000 * 60))
    const hours = Math.floor(diffMinutes / 60)
    const minutes = diffMinutes % 60

    return `${hours}h ${minutes}m`
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "clocked_in":
        return "bg-green-500"
      case "on_break":
        return "bg-yellow-500"
      case "clocked_out":
        return "bg-gray-500"
      default:
        return "bg-gray-500"
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "clocked_in":
        return "Working"
      case "on_break":
        return "On Break"
      case "clocked_out":
        return "Clocked Out"
      default:
        return "Unknown"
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
          <CardDescription>Track your work hours and breaks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Time Display */}
          <div className="text-center space-y-2">
            <div className="text-4xl font-mono font-bold">{formatTime(currentTime)}</div>
            <div className="text-sm text-muted-foreground">{formatDate(currentTime)}</div>
          </div>

          {/* User and Location Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <User className="h-4 w-4" />
              <div>
                <div className="font-medium">{userName || "Unknown User"}</div>
                <div className="text-sm text-muted-foreground">Staff Member</div>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <MapPin className="h-4 w-4" />
              <div>
                <div className="font-medium">{locationName || "Unknown Location"}</div>
                <div className="text-sm text-muted-foreground">Work Location</div>
              </div>
            </div>
          </div>

          {/* Current Status */}
          {currentEntry && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${getStatusColor(currentEntry.status)}`} />
                  <div>
                    <div className="font-medium">{getStatusText(currentEntry.status)}</div>
                    <div className="text-sm text-muted-foreground">
                      Since {new Date(currentEntry.clock_in_time).toLocaleTimeString("en-US", { hour12: true })}
                    </div>
                  </div>
                </div>
                <Badge variant="outline">{calculateWorkedTime()}</Badge>
              </div>

              {currentEntry.total_break_minutes > 0 && (
                <div className="flex items-center justify-between p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Coffee className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm text-yellow-800">Total break time today</span>
                  </div>
                  <Badge variant="secondary">
                    {Math.floor(currentEntry.total_break_minutes / 60)}h {currentEntry.total_break_minutes % 60}m
                  </Badge>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-4">
            {!currentEntry ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Notes (optional)</Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any notes about your shift..."
                    rows={3}
                  />
                </div>
                <Button onClick={handleClockIn} disabled={loading} className="w-full" size="lg">
                  <Play className="h-4 w-4 mr-2" />
                  Clock In
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentEntry.status === "clocked_in" && (
                  <Button onClick={handleStartBreak} disabled={loading} variant="outline">
                    <CoffeeIcon className="h-4 w-4 mr-2" />
                    Start Break
                  </Button>
                )}
                {currentEntry.status === "on_break" && (
                  <Button onClick={handleEndBreak} disabled={loading} variant="outline">
                    <Play className="h-4 w-4 mr-2" />
                    End Break
                  </Button>
                )}
                <Button onClick={handleClockOut} disabled={loading} variant="destructive">
                  <Square className="h-4 w-4 mr-2" />
                  Clock Out
                </Button>
              </div>
            )}
          </div>

          {/* Instructions */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-blue-600 mt-0.5" />
              <div className="text-sm text-blue-800">
                <div className="font-medium mb-1">Time Clock Instructions:</div>
                <ul className="space-y-1 text-xs">
                  <li>• Clock in when you start your shift</li>
                  <li>• Use breaks for lunch and rest periods</li>
                  <li>• Clock out when your shift ends</li>
                  <li>• All times are automatically recorded</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
