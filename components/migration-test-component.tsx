"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, CheckCircle, Users, MapPin, Clock } from "lucide-react"
import {
  getAllUsers,
  getUsersWithLocations,
  assignUserToLocation,
  removeUserFromLocation,
  getUserLocationAssignments,
  type UserProfile,
  type UserWithLocations,
} from "@/lib/user"

export default function MigrationTestComponent() {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [usersWithLocations, setUsersWithLocations] = useState<UserWithLocations[]>([])
  const [loading, setLoading] = useState(true)
  const [testResults, setTestResults] = useState<string[]>([])
  const [selectedUser, setSelectedUser] = useState<string>("")

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [usersResult, usersWithLocationsResult] = await Promise.all([getAllUsers(), getUsersWithLocations()])

      if (usersResult.success) {
        setUsers(usersResult.users || [])
      }

      if (usersWithLocationsResult.success) {
        setUsersWithLocations(usersWithLocationsResult.users || [])
      }

      addTestResult("✅ Data loaded successfully")
    } catch (error) {
      addTestResult(`❌ Error loading data: ${error}`)
    } finally {
      setLoading(false)
    }
  }

  const addTestResult = (message: string) => {
    setTestResults((prev) => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  const testAssignUserToLocation = async () => {
    if (!selectedUser) {
      addTestResult("❌ Please select a user first")
      return
    }

    // Get first available location for testing
    const firstLocation = usersWithLocations[0]?.locations[0]
    if (!firstLocation) {
      addTestResult("❌ No locations available for testing")
      return
    }

    try {
      const result = await assignUserToLocation(selectedUser, firstLocation.id)
      if (result.success) {
        addTestResult(`✅ Successfully assigned user to ${firstLocation.name}`)
        await loadData() // Refresh data
      } else {
        addTestResult(`❌ Failed to assign user: ${result.error}`)
      }
    } catch (error) {
      addTestResult(`❌ Error assigning user: ${error}`)
    }
  }

  const testRemoveUserFromLocation = async () => {
    if (!selectedUser) {
      addTestResult("❌ Please select a user first")
      return
    }

    // Find a location the user is assigned to
    const userWithLocations = usersWithLocations.find((u) => u.id === selectedUser)
    const firstLocation = userWithLocations?.locations[0]

    if (!firstLocation) {
      addTestResult("❌ User has no location assignments to remove")
      return
    }

    try {
      const result = await removeUserFromLocation(selectedUser, firstLocation.id)
      if (result.success) {
        addTestResult(`✅ Successfully removed user from ${firstLocation.name}`)
        await loadData() // Refresh data
      } else {
        addTestResult(`❌ Failed to remove user: ${result.error}`)
      }
    } catch (error) {
      addTestResult(`❌ Error removing user: ${error}`)
    }
  }

  const testGetUserAssignments = async () => {
    if (!selectedUser) {
      addTestResult("❌ Please select a user first")
      return
    }

    try {
      const result = await getUserLocationAssignments(selectedUser)
      if (result.success) {
        const count = result.assignments?.length || 0
        addTestResult(`✅ User has ${count} location assignments`)
        result.assignments?.forEach((assignment) => {
          addTestResult(`  - Location: ${assignment.location_id} (assigned: ${assignment.assigned_at})`)
        })
      } else {
        addTestResult(`❌ Failed to get assignments: ${result.error}`)
      }
    } catch (error) {
      addTestResult(`❌ Error getting assignments: ${error}`)
    }
  }

  const clearTestResults = () => {
    setTestResults([])
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading migration test data...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.length}</div>
            <p className="text-xs text-muted-foreground">Active user profiles</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Users with Locations</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{usersWithLocations.length}</div>
            <p className="text-xs text-muted-foreground">Users with location assignments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Assignments</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {usersWithLocations.reduce((sum, user) => sum + user.locations.length, 0)}
            </div>
            <p className="text-xs text-muted-foreground">Location assignments</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>User Location Assignments</CardTitle>
            <CardDescription>Current state after migration from JSONB to normalized table</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {usersWithLocations.map((user) => (
              <div key={user.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{user.full_name}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                  <Badge variant={user.role === "admin" ? "default" : "secondary"}>{user.role}</Badge>
                </div>

                <div className="flex flex-wrap gap-1">
                  {user.view_all_locations ? (
                    <Badge variant="outline" className="text-xs">
                      All Locations Access
                    </Badge>
                  ) : user.locations.length > 0 ? (
                    user.locations.map((location) => (
                      <Badge key={location.id} variant="outline" className="text-xs">
                        {location.name}
                      </Badge>
                    ))
                  ) : (
                    <Badge variant="destructive" className="text-xs">
                      No Assignments
                    </Badge>
                  )}
                </div>

                {user.locations.length > 0 && (
                  <div className="text-xs text-muted-foreground">
                    Computed location_ids: [{user.location_ids?.join(", ")}]
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Function Testing</CardTitle>
            <CardDescription>Test the new normalized location assignment functions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select User for Testing:</label>
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="w-full p-2 border rounded-md"
              >
                <option value="">Select a user...</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.full_name} ({user.email})
                  </option>
                ))}
              </select>
            </div>

            <Separator />

            <div className="space-y-2">
              <Button onClick={testAssignUserToLocation} className="w-full bg-transparent" variant="outline">
                Test Assign User to Location
              </Button>
              <Button onClick={testRemoveUserFromLocation} className="w-full bg-transparent" variant="outline">
                Test Remove User from Location
              </Button>
              <Button onClick={testGetUserAssignments} className="w-full bg-transparent" variant="outline">
                Test Get User Assignments
              </Button>
              <Button onClick={loadData} className="w-full" variant="secondary">
                Refresh Data
              </Button>
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">Test Results</h4>
                <Button onClick={clearTestResults} variant="ghost" size="sm">
                  Clear
                </Button>
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1 text-xs font-mono bg-muted p-2 rounded">
                {testResults.length === 0 ? (
                  <p className="text-muted-foreground">No test results yet...</p>
                ) : (
                  testResults.map((result, index) => (
                    <div key={index} className="whitespace-pre-wrap">
                      {result}
                    </div>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Alert>
        <CheckCircle className="h-4 w-4" />
        <AlertDescription>
          Migration completed successfully! The system has been upgraded from JSONB location_ids to a normalized
          user_location_assignments table with full audit trail capabilities.
        </AlertDescription>
      </Alert>
    </div>
  )
}
