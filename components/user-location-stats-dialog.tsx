"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { BarChart3, MapPin, Activity, TrendingUp } from "lucide-react"
import { getUserLocationStats } from "@/lib/admin"

interface UserLocationStatsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: any
}

export function UserLocationStatsDialog({ open, onOpenChange, user }: UserLocationStatsDialogProps) {
  const [stats, setStats] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && user) {
      loadStats()
    }
  }, [open, user])

  const loadStats = async () => {
    setLoading(true)
    try {
      const result = await getUserLocationStats(user.id)
      if (result.success) {
        setStats(result.stats || [])
      }
    } catch (error) {
      console.error("Failed to load user stats:", error)
    } finally {
      setLoading(false)
    }
  }

  const totalActivities = stats.reduce((sum, stat) => sum + stat.totalActivities, 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Location Statistics - {user?.first_name} {user?.last_name}
          </DialogTitle>
          <DialogDescription>Activity breakdown across different locations</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Summary Stats */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-gray-900">{stats.length}</p>
                  <p className="text-sm text-gray-600">Locations Used</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">{totalActivities}</p>
                  <p className="text-sm text-gray-600">Total Activities</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">
                    {stats.length > 0 ? Math.round(totalActivities / stats.length) : 0}
                  </p>
                  <p className="text-sm text-gray-600">Avg per Location</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Location Breakdown */}
          {loading ? (
            <div className="text-center py-8 text-gray-500">Loading statistics...</div>
          ) : stats.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No activity statistics available</p>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="font-medium">Activity by Location</h3>
              {stats.map((stat, index) => (
                <Card key={index}>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center justify-between text-lg">
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-5 w-5 text-blue-600" />
                        <span>{stat.location.name}</span>
                        {stat.location.city && <span className="text-sm text-gray-500">• {stat.location.city}</span>}
                      </div>
                      <Badge variant="secondary">{stat.totalActivities} activities</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Activity Distribution</span>
                        <div className="flex items-center space-x-1">
                          <TrendingUp className="h-4 w-4 text-green-600" />
                          <span className="text-sm font-medium">
                            {Math.round((stat.totalActivities / totalActivities) * 100)}%
                          </span>
                        </div>
                      </div>

                      {/* Activity Types */}
                      <div className="grid gap-2 md:grid-cols-2">
                        {Object.entries(stat.activityTypes).map(([type, count]) => (
                          <div key={type} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div className="flex items-center space-x-2">
                              <Activity className="h-3 w-3 text-gray-500" />
                              <span className="text-sm capitalize">{type.replace("_", " ")}</span>
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {count as number}
                            </Badge>
                          </div>
                        ))}
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{
                            width: `${(stat.totalActivities / totalActivities) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
