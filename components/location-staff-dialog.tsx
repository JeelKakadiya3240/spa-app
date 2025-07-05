"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Users, Plus, X } from "lucide-react"
import {
  getLocationStaff,
  assignUserToLocation,
  removeUserFromLocation,
  getUnassignedUsers,
  type Location,
} from "@/lib/locations"

interface ExtendedLocation extends Location {
  staff_count: number
}

interface LocationStaffDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  location: ExtendedLocation
  onUpdate: () => void
}

export function LocationStaffDialog({ open, onOpenChange, location, onUpdate }: LocationStaffDialogProps) {
  const [staff, setStaff] = useState<any[]>([])
  const [availableUsers, setAvailableUsers] = useState<any[]>([])
  const [selectedUserId, setSelectedUserId] = useState("")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    if (open) {
      loadStaff()
      loadAvailableUsers()
    }
  }, [open, location.id])

  const loadStaff = async () => {
    const result = await getLocationStaff(location.id)
    if (result.success) {
      setStaff(result.staff || [])
    }
  }

  const loadAvailableUsers = async () => {
    // Get all unassigned users (aesthetician and consultant only)
    const result = await getUnassignedUsers()
    if (result.success) {
      setAvailableUsers(result.users || [])
    }
  }

  const handleAssignStaff = async () => {
    if (!selectedUserId) return

    setLoading(true)
    setMessage(null)

    try {
      const result = await assignUserToLocation(selectedUserId, location.id)

      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        setMessage({ type: "success", text: "Staff assigned successfully" })
        setSelectedUserId("")
        loadStaff()
        loadAvailableUsers()
        onUpdate()
      }
    } catch (error) {
      setMessage({ type: "error", text: "Failed to assign staff" })
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveStaff = async (userId: string) => {
    if (!confirm("Are you sure you want to remove this staff member from this location?")) {
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      const result = await removeUserFromLocation(userId, location.id)

      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        setMessage({ type: "success", text: "Staff removed successfully" })
        loadStaff()
        loadAvailableUsers()
        onUpdate()
      }
    } catch (error) {
      setMessage({ type: "error", text: "Failed to remove staff" })
    } finally {
      setLoading(false)
    }
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin":
        return "destructive"
      case "office":
        return "default"
      case "aesthetician":
        return "secondary"
      case "consultant":
        return "outline"
      default:
        return "secondary"
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Manage Staff - {location.name}
          </DialogTitle>
          <DialogDescription>Assign and manage staff for this location</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {message && (
            <Alert variant={message.type === "error" ? "destructive" : "default"}>
              <AlertDescription>{message.text}</AlertDescription>
            </Alert>
          )}

          {/* Assign New Staff */}
          <div className="space-y-4">
            <h4 className="font-medium">Assign New Staff</h4>
            {availableUsers.length > 0 ? (
              <div className="flex gap-2">
                <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select a user to assign" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableUsers.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.first_name} {user.last_name} ({user.role}) - {user.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={handleAssignStaff} disabled={!selectedUserId || loading}>
                  <Plus className="h-4 w-4 mr-2" />
                  Assign
                </Button>
              </div>
            ) : (
              <div className="text-center py-4 text-gray-500">
                <Users className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p>No unassigned staff available</p>
                <p className="text-sm">All aestheticians and consultants are already assigned to locations</p>
              </div>
            )}
          </div>

          {/* Current Staff */}
          <div className="space-y-4">
            <h4 className="font-medium">Current Staff ({staff.length})</h4>
            {staff.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p className="font-medium">No staff assigned to this location</p>
                <p className="text-sm">Assign staff members to get started</p>
              </div>
            ) : (
              <div className="space-y-2">
                {staff.map((member) => (
                  <div key={member.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <span className="text-gray-600 font-medium text-sm">
                          {member.first_name.charAt(0)}
                          {member.last_name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <p className="font-medium">
                            {member.first_name} {member.last_name}
                          </p>
                          <Badge variant={getRoleBadgeVariant(member.role)}>
                            {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">{member.email}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveStaff(member.id)}
                      disabled={loading}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-sm text-gray-600">
              <p>
                💡 <strong>Tip:</strong> Admin and Office users automatically have access to all locations
              </p>
            </div>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
