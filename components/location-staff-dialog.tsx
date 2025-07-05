"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Users, Plus, X, Loader2, RefreshCw, Bug, Eye } from "lucide-react"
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
import { ComprehensiveStaffDialog } from "./comprehensive-staff-dialog"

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
  const [debugInfo, setDebugInfo] = useState<any>(null)
  const [showComprehensiveView, setShowComprehensiveView] = useState(false)

  useEffect(() => {
    if (open) {
      console.log("Dialog opened for location:", location)
      loadData()
    } else {
      // Reset state when dialog closes
      setStaff([])
      setAvailableUsers([])
      setSelectedUserId("")
      setMessage(null)
      setDebugMode(false)
      setDebugInfo(null)
    }
  }, [open]) // Removed location.id from the dependency array

  const loadData = async () => {
    setInitialLoading(true)
    setMessage(null)

    try {
      console.log("Loading data for location:", location.id)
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
      console.log("=== Loading staff for location ===")
      console.log("Location ID:", location.id)
      console.log("Location name:", location.name)

      const result = await getLocationStaff(location.id)
      console.log("getLocationStaff result:", result)

      if (result.error) {
        console.error("Load staff error:", result.error)
        setMessage({ type: "error", text: `Failed to load staff: ${result.error}` })
        setStaff([])
      } else {
        console.log("Staff loaded successfully:", result.staff)
        setStaff(result.staff || [])

        if (result.staff && result.staff.length > 0) {
          setMessage({ type: "info", text: `Found ${result.staff.length} staff member(s)` })
        } else {
          console.log("No staff found for this location")
          // Check if there's a data inconsistency
          if (location.staff_count > 0) {
            setMessage({
              type: "error",
              text: `Data inconsistency: Expected ${location.staff_count} staff but found 0. Click Debug for details.`,
            })
          }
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
      console.log("=== Loading available users ===")
      const result = await getUnassignedUsers()
      console.log("getUnassignedUsers result:", result)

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
      console.log("=== Assigning staff ===")
      console.log("User ID:", selectedUserId)
      console.log("Location ID:", location.id)

      const result = await assignUserToLocation(selectedUserId, location.id)
      console.log("assignUserToLocation result:", result)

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
      console.log("=== Removing staff ===")
      console.log("User ID:", userId)
      console.log("Location ID:", location.id)

      const result = await removeUserFromLocation(userId, location.id)
      console.log("removeUserFromLocation result:", result)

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
      console.log("=== Running debug ===")
      const result = await debugLocationStaff(location.id)
      console.log("Debug result:", result)
      setDebugInfo(result.debug)
      setMessage({ type: "info", text: "Debug information logged to console and displayed below" })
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
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Manage Staff - {location.name}
              <div className="ml-auto flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowComprehensiveView(true)}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Eye className="h-4 w-4 mr-1" />
                  All Locations
                </Button>
                <Button variant="ghost" size="sm" onClick={() => loadData()} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                </Button>
                <Button variant="ghost" size="sm" onClick={handleDebug}>
                  <Bug className="h-4 w-4" />
                  Debug
                </Button>
              </div>
            </DialogTitle>
            <DialogDescription>
              Assign and manage staff for this location
              <br />
              <span className="text-xs text-gray-500">
                Location ID: {location.id} | Expected Staff: {location.staff_count} | Actual Staff: {staff.length}
              </span>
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
                  {location.staff_count > 0 && (
                    <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-sm text-yellow-800">
                        ⚠️ Data inconsistency detected: Location shows {location.staff_count} staff but none are
                        displayed.
                        <br />
                        Click Debug to investigate.
                      </p>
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
                </div>
              )}
            </div>

            {/* Debug Information */}
            {debugMode && debugInfo && (
              <div className="space-y-4">
                <h4 className="font-medium">Debug Information</h4>
                <div className="bg-gray-50 p-4 rounded-lg text-xs font-mono max-h-60 overflow-y-auto">
                  <div className="space-y-2">
                    <div>
                      <strong>Location:</strong>
                      <pre className="mt-1">{JSON.stringify(debugInfo.location, null, 2)}</pre>
                    </div>
                    <div>
                      <strong>Raw Assignments:</strong>
                      <pre className="mt-1">{JSON.stringify(debugInfo.assignments, null, 2)}</pre>
                    </div>
                    <div>
                      <strong>Join Query Result:</strong>
                      <pre className="mt-1">{JSON.stringify(debugInfo.testQuery, null, 2)}</pre>
                    </div>
                    <div>
                      <strong>Alternative Query Result:</strong>
                      <pre className="mt-1">{JSON.stringify(debugInfo.altQuery, null, 2)}</pre>
                    </div>
                  </div>
                </div>
              </div>
            )}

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

      {/* Comprehensive Staff Management Dialog */}
      <ComprehensiveStaffDialog
        open={showComprehensiveView}
        onOpenChange={setShowComprehensiveView}
        currentLocation={location}
        onUpdate={() => {
          loadData()
          onUpdate()
        }}
      />
    </>
  )
}
