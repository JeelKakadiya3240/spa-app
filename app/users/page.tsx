"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { Users, Plus, Edit, AlertTriangle, MapPin, Shield, EyeOff } from "lucide-react"
import { EditUserForm } from "@/components/edit-user-form"
import { CreateUserForm } from "@/components/create-user-form"
import { getLocations, type Location } from "@/lib/locations"

// Add this function at the top of the component
const getUserDisplayName = (user: any): string => {
  if (!user.is_active) {
    return `Former Staff (${user.full_name || user.email.split("@")[0]})`
  }
  return user.full_name || `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email.split("@")[0]
}

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingUser, setEditingUser] = useState<any | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)

  // Load users and locations
  const loadData = async () => {
    try {
      setLoading(true)
      console.log("🔄 Fetching users from API...")

      // Fetch users directly from API
      const response = await fetch("/api/users")
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const usersData = await response.json()

      console.log("✅ Received users data:", usersData)
      setUsers(usersData)

      // Fetch locations
      const locationsResult = await getLocations()
      if (locationsResult.success && locationsResult.locations) {
        console.log("✅ Received locations data:", locationsResult.locations.length, "locations")
        setLocations(locationsResult.locations)
      } else {
        console.error("❌ Failed to load locations:", locationsResult.error)
        setError(locationsResult.error || "Failed to load locations")
      }
    } catch (err) {
      console.error("❌ Error loading data:", err)
      setError(err instanceof Error ? err.message : "An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Get location display for a user
  const getLocationDisplay = (user: any): string => {
    console.log(`🎯 Getting location display for ${user.email}:`, {
      view_all_locations: user.view_all_locations,
      location_ids: user.location_ids,
      assignments: user.user_location_assignments,
    })

    if (user.view_all_locations) {
      return "All Locations"
    }

    if (!user.location_ids || user.location_ids.length === 0) {
      return "No locations assigned"
    }

    if (user.location_ids.length === 1) {
      // Find the location name from assignments
      const assignment = user.user_location_assignments?.find(
        (a) => a.location_id === user.location_ids[0] && a.is_active,
      )
      return assignment?.locations?.name || "Unknown Location"
    }

    return `${user.location_ids.length} locations`
  }

  // Handle edit user
  const handleEditUser = (user: any) => {
    console.log("🖊️ Editing user:", user.email)
    setEditingUser(user)
  }

  // Handle user update success
  const handleUserUpdateSuccess = (updatedUser: any) => {
    console.log("✅ User updated successfully:", updatedUser.email)
    setUsers((prevUsers) => prevUsers.map((user) => (user.id === updatedUser.id ? updatedUser : user)))
    setEditingUser(null)
    toast.success("User updated successfully")
  }

  // Handle user creation success
  const handleUserCreateSuccess = (newUser: any) => {
    console.log("✅ User created successfully:", newUser.email)
    setUsers((prevUsers) => [...prevUsers, newUser])
    setShowCreateForm(false)
    toast.success("User created successfully")
  }

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Skeleton className="h-8 w-32 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div>
                      <Skeleton className="h-5 w-32 mb-2" />
                      <Skeleton className="h-4 w-48" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-6 w-20" />
                    <Skeleton className="h-8 w-8" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <div className="font-medium mb-1">Error Loading Users</div>
            <p>{error}</p>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
            User Management
          </h1>
          <p className="text-muted-foreground mt-2">Manage user accounts, roles, and location assignments</p>
        </div>
        <Button onClick={() => setShowCreateForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </div>

      {/* Users List */}
      <div className="grid gap-4">
        {users.map((user) => (
          <Card key={user.id} className={!user.is_active ? "opacity-60" : ""}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* Avatar */}
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <Users className="h-6 w-6 text-primary" />
                  </div>

                  {/* User Info */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-lg">{getUserDisplayName(user)}</h3>
                      {!user.is_active && <EyeOff className="h-4 w-4 text-muted-foreground" />}
                    </div>
                    <p className="text-muted-foreground text-sm mb-2">{user.email}</p>

                    {/* Role and Location Info */}
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-1">
                        <Shield className="h-4 w-4 text-muted-foreground" />
                        <span className="capitalize">{user.role}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span>{getLocationDisplay(user)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status and Actions */}
                <div className="flex items-center gap-3">
                  {/* Status Badge */}
                  <Badge variant={user.is_active ? "default" : "destructive"}>
                    {user.is_active ? "Active" : "Inactive"}
                  </Badge>

                  {/* Role Badge */}
                  <Badge variant="outline" className="capitalize">
                    {user.role}
                  </Badge>

                  {/* Actions */}
                  <Button variant="outline" size="sm" onClick={() => handleEditUser(user)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* No Users Message */}
      {users.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Users Found</h3>
            <p className="text-muted-foreground mb-4">Get started by creating your first user account.</p>
            <Button onClick={() => setShowCreateForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add First User
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Edit User Form */}
      {editingUser && (
        <EditUserForm
          user={editingUser}
          locations={locations}
          open={!!editingUser}
          onOpenChange={(open) => {
            if (!open) {
              setEditingUser(null)
            }
          }}
          onSuccess={handleUserUpdateSuccess}
          onCancel={() => setEditingUser(null)}
        />
      )}

      {/* Create User Form */}
      {showCreateForm && (
        <CreateUserForm
          locations={locations}
          open={showCreateForm}
          onOpenChange={setShowCreateForm}
          onSuccess={handleUserCreateSuccess}
          onCancel={() => setShowCreateForm(false)}
        />
      )}
    </div>
  )
}
