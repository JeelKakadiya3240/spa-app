"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Users, Plus, X, Loader2 } from "lucide-react"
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

interface StaffMember {
  id: string
  user_id: string
  location_id: string
  assigned_at: string
  assigned_by?: string
  email: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  created_at: string
}

interface AvailableUser {
  id: string
  email: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  created_at: string
}

interface LocationStaffDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  location: ExtendedLocation
  onUpdate: () => void
}

export function LocationStaffDialog({ open, onOpenChange, location, onUpdate }: LocationStaffDialogProps) {
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [availableUsers, setAvailableUsers] = useState<AvailableUser[]>([])
  const [selectedUserId, setSelectedUserId] = useState("")
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  useEffect(() => {
    if (open) {
      loadData()
    } else {
      // Reset state when dialog closes
      setStaff([])
      setAvailableUsers([])
      setSelectedUserId("")
      setMessage(null)
    }
  }, [open, location.id])

  const loadData = async () => {
    setInitialLoading(true)
    setMessage(null)

    try {
      await Promise.all([loadStaff(), loadAvailableUsers()])
    } catch (error) {
      setMessage({ type: "error", text: "Failed to load data" })
    } finally {
      setInitialLoading(false)
    }
  }

  const loadStaff = async () => {
    try {
      const result = await getLocationStaff(location.id)

      if (result.error) {
        setMessage({ type: "error", text: result.error })
        setStaff([])
      } else {
        setStaff(result.staff || [])
      }
    } catch (error) {
      console.error("Error loading staff:", error)
      setMessage({ type: "error", text: "Failed to load staff" })
      setStaff([])
    }
  }

  const loadAvailableUsers = async () => {
    try {
      const result = await getUnassignedUsers()

      if (result.error) {
        setMessage({ type: "error", text: result.error })
        setAvailableUsers([])
      } else {
        setAvailableUsers(result.users || [])
      }
    } catch (error) {
      console.error("Error loading available users:", error)
      setMessage({ type: "error", text: "Failed to load available users" })
      setAvailableUsers([])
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
        await loadData()
        onUpdate()
      }
    } catch (error) {
      console.error("Error assigning staff:", error)
      setMessage({ type: "error", text: "Failed to assign staff" })
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveStaff = async (userId: string, staffName: string) => {
    if (!confirm(`Are you sure you want to remove ${staffName} from this location?`)) {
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
        await loadData()
        onUpdate()
      }
    } catch (error) {
      console.error("Error removing staff:", error)
      setMessage({ type: "error", text: "Failed to remove staff" })
    } finally {
      setLoading(false)
    }
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role?.toLowerCase()) {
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

  const formatRoleName = (role: string) => {
    return role?.charAt(0).toUpperCase() + role?.slice(1).toLowerCase() || "Unknown"
  }

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase()
  }

  if (initialLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Manage Staff - {location.name}
            </DialogTitle>
            <DialogDescription>Loading staff information...</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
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
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {staff.map((member) => (
                  <div key={member.user_id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <span className="text-gray-600 font-medium text-sm">
                          {getInitials(member.first_name, member.last_name)}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <p className="font-medium">
                            {member.first_name} {member.last_name}
                          </p>
                          <Badge variant={getRoleBadgeVariant(member.role)}>{formatRoleName(member.role)}</Badge>
                        </div>
                        <p className="text-sm text-gray-600">{member.email}</p>
                        <p className="text-xs text-gray-500">
                          Assigned: {new Date(member.assigned_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveStaff(member.user_id, `${member.first_name} ${member.last_name}`)}
                      disabled={loading}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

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
                        {user.first_name} {user.last_name} ({formatRoleName(user.role)}) - {user.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={handleAssignStaff} disabled={!selectedUserId || loading}>
                  {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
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
