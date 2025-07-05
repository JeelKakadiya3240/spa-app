"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Users, Plus, X, Loader2, RefreshCw } from "lucide-react"
import {
  getLocationStaff,
  assignUserToLocation,
  removeUserFromLocation,
  getUnassignedUsers,
  debugLocationStaff,
  type Location,
  type StaffMember,
  type UserProfile,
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
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([])
  const [selectedUserId, setSelectedUserId] = useState("")
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null)
  const [debugMode, setDebugMode] = useState(false)

  useEffect(() => {
    if (open) {
      loadData()
    } else {
      // Reset state when dialog closes
      setStaff([])
      setAvailableUsers([])
      setSelectedUserId("")
      setMessage(null)
      setDebugMode(false)
    }
  }, [open, location.id])

  const loadData = async () => {
    setInitialLoading(true)
    setMessage(null)

    try {
      await Promise.all([loadStaff(), loadAvailableUsers()])
    } catch (error) {
      console.error("Load data error:", error)
      setMessage({ type: "error", text: "Failed to load data" })
    } finally {
      setInitialLoading(false)
    }
  }

  const loadStaff = async () => {
    try {
      console.log("Loading staff for location:", location.id)
      const result = await getLocationStaff(location.id)

      if (result.error) {
        console.error("Load staff error:", result.error)
        setMessage({ type: "error", text: `Failed to load staff: ${result.error}` })
        setStaff([])
      } else {
        console.log("Staff loaded successfully:", result.staff)
        setStaff(result.staff || [])
        if (result.staff && result.staff.length > 0) {
          setMessage({ type: "info", text: `Found ${result.staff.length} staff member(s)` })
        }
      }
    } catch (error) {
      console.error("Load staff exception:", error)
      setMessage({ type: "error", text: "Failed to load staff" })
      setStaff([])
    }
  }

  const loadAvailableUsers = async () => {
    try {
      console.log("Loading available users...")
      const result = await getUnassignedUsers()

      if (result.error) {
        console.error("Load available users error:", result.error)
        setMessage({ type: "error", text: `Failed to load available users: ${result.error}` })
        setAvailableUsers([])
      } else {
        console.log("Available users loaded:", result.users)
        setAvailableUsers(result.users || [])
      }
    } catch (error) {
      console.error("Load available users exception:", error)
      setMessage({ type: "error", text: "Failed to load available users" })
      setAvailableUsers([])
    }
  }

  const handleAssignStaff = async () => {
    if (!selectedUserId) return

    setLoading(true)
    setMessage(null)

    try {
      console.log("Assigning staff:", selectedUserId, "to location:", location.id)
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
      console.error("Assign staff exception:", error)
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
      console.error("Remove staff exception:", error)
      setMessage({ type: "error", text: "Failed to remove staff" })
    } finally {
      setLoading(false)
    }
  }

  const handleDebug = async () => {
    setDebugMode(true)
    try {
      const result = await debugLocationStaff(location.id)
      console.log("Debug result:", result)
      setMessage({ type: "info", text: "Debug information logged to console" })
    } catch (error) {
      console.error("Debug error:", error)
      setMessage({ type: "error", text: "Debug failed" })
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
            <Button variant="ghost" size="sm" onClick={() => loadData()} disabled={loading} className="ml-auto">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </DialogTitle>
          <DialogDescription>
            Assign and manage staff for this location
            <Button variant="ghost" size="sm" onClick={handleDebug} className="ml-2 text-xs">
              Debug
            </Button>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {message && (
            <Alert
              variant={message.type === "error" ? "destructive" : message.type === "success" ? "default" : "default"}
            >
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
                {debugMode && (
                  <div className="mt-4 text-xs text-left bg-gray-100 p-2 rounded">
                    <p>Debug Info:</p>
                    <p>Location ID: {location.id}</p>
                    <p>Staff Array Length: {staff.length}</p>
                  </div>
                )}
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
                          {member.is_active === false && (
                            <Badge variant="secondary" className="text-xs">
                              Inactive
                            </Badge>
                          )}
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
                        {user.is_active === false && " (Inactive)"}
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
                {debugMode && (
                  <div className="mt-4 text-xs text-left bg-gray-100 p-2 rounded">
                    <p>Debug Info:</p>
                    <p>Available Users: {availableUsers.length}</p>
                  </div>
                )}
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
