"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Activity, MapPin, Calendar, User, Clock, FileText, UserCheck } from "lucide-react"
import { getUserActivity } from "@/lib/admin"

interface UserActivityDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: any
}

export function UserActivityDialog({ open, onOpenChange, user }: UserActivityDialogProps) {
  const [activities, setActivities] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && user) {
      loadActivity()
    }
  }, [open, user])

  const loadActivity = async () => {
    setLoading(true)
    try {
      const result = await getUserActivity(user.id)
      if (result.success) {
        setActivities(result.activities || [])
      }
    } catch (error) {
      console.error("Failed to load user activity:", error)
    } finally {
      setLoading(false)
    }
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "user_login":
      case "location_selected":
        return <User className="h-4 w-4" />
      case "user_created":
      case "user_activated":
      case "user_deactivated":
        return <UserCheck className="h-4 w-4" />
      case "appointment_created":
        return <Calendar className="h-4 w-4" />
      case "client_updated":
        return <User className="h-4 w-4" />
      case "report_viewed":
        return <FileText className="h-4 w-4" />
      case "password_reset":
        return <Activity className="h-4 w-4" />
      default:
        return <Activity className="h-4 w-4" />
    }
  }

  const getActivityColor = (type: string) => {
    switch (type) {
      case "user_login":
      case "location_selected":
        return "text-green-600"
      case "user_created":
      case "user_activated":
        return "text-blue-600"
      case "user_deactivated":
        return "text-red-600"
      case "appointment_created":
        return "text-purple-600"
      case "client_updated":
        return "text-orange-600"
      case "report_viewed":
        return "text-indigo-600"
      case "password_reset":
        return "text-yellow-600"
      default:
        return "text-gray-600"
    }
  }

  const formatActivityType = (type: string) => {
    return type
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            User Activity - {user?.first_name} {user?.last_name}
          </DialogTitle>
          <DialogDescription>Recent activity and interactions across locations</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-8 text-gray-500">
              <Clock className="h-8 w-8 animate-spin mx-auto mb-4" />
              <p>Loading activity...</p>
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Activity className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No activity recorded yet</p>
              <p className="text-sm text-gray-400 mt-2">
                Activity will appear here as the user interacts with the system
              </p>
            </div>
          ) : (
            <ScrollArea className="h-96">
              <div className="space-y-3">
                {activities.map((activity) => (
                  <div key={activity.id} className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                    <div className={`mt-1 ${getActivityColor(activity.activity_type)}`}>
                      {getActivityIcon(activity.activity_type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">{activity.activity_description}</p>
                        <Badge variant="outline" className="text-xs">
                          {formatActivityType(activity.activity_type)}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3" />
                          <span>{new Date(activity.created_at).toLocaleString()}</span>
                        </div>
                        {activity.location && (
                          <div className="flex items-center space-x-1">
                            <MapPin className="h-3 w-3" />
                            <span>
                              {activity.location.name}
                              {activity.location.city && ` • ${activity.location.city}`}
                            </span>
                          </div>
                        )}
                      </div>
                      {activity.metadata && (
                        <div className="mt-2 text-xs text-gray-500 bg-gray-100 p-2 rounded">
                          <pre>{JSON.stringify(activity.metadata, null, 2)}</pre>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}

          {activities.length > 0 && (
            <div className="text-center text-sm text-gray-500 pt-2 border-t">
              Showing {activities.length} most recent activities
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
