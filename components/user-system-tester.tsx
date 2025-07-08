"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "sonner"
import {
  createUser,
  updateUser,
  getUsersWithLocations,
  type CreateUserData,
  type UpdateUserData,
  type Location,
} from "@/lib/user"
import { TestTube, Play, AlertCircle, CheckCircle, XCircle, Eye, EyeOff } from "lucide-react"

interface UserSystemTesterProps {
  locations: Location[]
}

export function UserSystemTester({ locations }: UserSystemTesterProps) {
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [testResults, setTestResults] = useState<any[]>([])

  // Create User Test Data
  const [createData, setCreateData] = useState<CreateUserData>({
    email: "test@example.com",
    password: "testpass123",
    first_name: "Test",
    last_name: "User",
    role: "office",
    location_ids: [],
    current_location_id: null,
  })

  // Update User Test Data
  const [updateUserId, setUpdateUserId] = useState("")
  const [updateData, setUpdateData] = useState<UpdateUserData>({
    first_name: "Updated",
    last_name: "Name",
    role: "aesthetician",
    is_active: true,
  })

  const addTestResult = (test: string, success: boolean, data: any, error?: string) => {
    const result = {
      test,
      success,
      data,
      error,
      timestamp: new Date().toISOString(),
    }
    setTestResults((prev) => [result, ...prev])

    if (success) {
      toast.success(`${test} completed successfully`)
    } else {
      toast.error(`${test} failed: ${error}`)
    }
  }

  const testCreateUser = async () => {
    setLoading(true)
    console.log("🧪 [TEST] Starting create user test...")

    try {
      const result = await createUser(createData)
      console.log("🧪 [TEST] Create user result:", result)

      addTestResult("Create User", result.success, result, result.error)

      if (result.success && result.profile) {
        setUpdateUserId(result.profile.id)
      }
    } catch (error) {
      console.error("🧪 [TEST] Create user error:", error)
      addTestResult("Create User", false, null, error instanceof Error ? error.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }

  const testUpdateUser = async () => {
    if (!updateUserId) {
      toast.error("Please create a user first or enter a user ID")
      return
    }

    setLoading(true)
    console.log("🧪 [TEST] Starting update user test...")

    try {
      const result = await updateUser(updateUserId, updateData)
      console.log("🧪 [TEST] Update user result:", result)

      addTestResult("Update User", result.success, result, result.error)
    } catch (error) {
      console.error("🧪 [TEST] Update user error:", error)
      addTestResult("Update User", false, null, error instanceof Error ? error.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }

  const testGetUsers = async () => {
    setLoading(true)
    console.log("🧪 [TEST] Starting get users test...")

    try {
      const result = await getUsersWithLocations()
      console.log("🧪 [TEST] Get users result:", result)

      addTestResult("Get Users", result.success, result, result.error)
    } catch (error) {
      console.error("🧪 [TEST] Get users error:", error)
      addTestResult("Get Users", false, null, error instanceof Error ? error.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }

  const clearResults = () => {
    setTestResults([])
    toast.success("Test results cleared")
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
          <TestTube className="h-5 w-5 text-orange-600" />
        </div>
        <div>
          <h3 className="text-lg font-semibold">User System Tester</h3>
          <p className="text-sm text-muted-foreground">Test user creation, updates, and data fetching</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create User Test */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Test Create User</CardTitle>
            <CardDescription>Test user creation with various configurations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="create-email">Email</Label>
                <Input
                  id="create-email"
                  value={createData.email}
                  onChange={(e) => setCreateData({ ...createData, email: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="create-password">Password</Label>
                <div className="relative">
                  <Input
                    id="create-password"
                    type={showPassword ? "text" : "password"}
                    value={createData.password}
                    onChange={(e) => setCreateData({ ...createData, password: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="create-first-name">First Name</Label>
                <Input
                  id="create-first-name"
                  value={createData.first_name}
                  onChange={(e) => setCreateData({ ...createData, first_name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="create-last-name">Last Name</Label>
                <Input
                  id="create-last-name"
                  value={createData.last_name}
                  onChange={(e) => setCreateData({ ...createData, last_name: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="create-role">Role</Label>
              <Select
                value={createData.role}
                onValueChange={(value) => setCreateData({ ...createData, role: value as any })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Administrator</SelectItem>
                  <SelectItem value="office">Office Staff</SelectItem>
                  <SelectItem value="aesthetician">Aesthetician</SelectItem>
                  <SelectItem value="consultant">Consultant</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {createData.role !== "admin" && (
              <div>
                <Label className="text-sm font-medium">Location Assignments</Label>
                <div className="space-y-2 mt-2">
                  {locations.map((location) => (
                    <div key={location.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`create-location-${location.id}`}
                        checked={createData.location_ids.includes(location.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setCreateData({
                              ...createData,
                              location_ids: [...createData.location_ids, location.id],
                              current_location_id: createData.current_location_id || location.id,
                            })
                          } else {
                            const newLocationIds = createData.location_ids.filter((id) => id !== location.id)
                            setCreateData({
                              ...createData,
                              location_ids: newLocationIds,
                              current_location_id:
                                createData.current_location_id === location.id
                                  ? newLocationIds[0] || null
                                  : createData.current_location_id,
                            })
                          }
                        }}
                      />
                      <Label htmlFor={`create-location-${location.id}`} className="text-sm">
                        {location.name}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button onClick={testCreateUser} disabled={loading} className="w-full">
              <Play className="h-4 w-4 mr-2" />
              {loading ? "Creating..." : "Test Create User"}
            </Button>
          </CardContent>
        </Card>

        {/* Update User Test */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Test Update User</CardTitle>
            <CardDescription>Test user updates and modifications</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="update-user-id">User ID</Label>
              <Input
                id="update-user-id"
                value={updateUserId}
                onChange={(e) => setUpdateUserId(e.target.value)}
                placeholder="Enter user ID or create a user first"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="update-first-name">First Name</Label>
                <Input
                  id="update-first-name"
                  value={updateData.first_name || ""}
                  onChange={(e) => setUpdateData({ ...updateData, first_name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="update-last-name">Last Name</Label>
                <Input
                  id="update-last-name"
                  value={updateData.last_name || ""}
                  onChange={(e) => setUpdateData({ ...updateData, last_name: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="update-role">Role</Label>
              <Select
                value={updateData.role || ""}
                onValueChange={(value) => setUpdateData({ ...updateData, role: value as any })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Administrator</SelectItem>
                  <SelectItem value="office">Office Staff</SelectItem>
                  <SelectItem value="aesthetician">Aesthetician</SelectItem>
                  <SelectItem value="consultant">Consultant</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="update-is-active"
                checked={updateData.is_active}
                onCheckedChange={(checked) => setUpdateData({ ...updateData, is_active: checked as boolean })}
              />
              <Label htmlFor="update-is-active">Active User</Label>
            </div>

            <Button onClick={testUpdateUser} disabled={loading || !updateUserId} className="w-full">
              <Play className="h-4 w-4 mr-2" />
              {loading ? "Updating..." : "Test Update User"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Additional Tests */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Additional Tests</CardTitle>
          <CardDescription>Test other user system functions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Button onClick={testGetUsers} disabled={loading} variant="outline">
              <Play className="h-4 w-4 mr-2" />
              Test Get Users
            </Button>
            <Button onClick={clearResults} variant="outline">
              Clear Results
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Authentication Tests */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Authentication Tests</CardTitle>
          <CardDescription>Test user authentication and profile retrieval</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="auth-email">Test Email</Label>
              <Input id="auth-email" type="email" value="admin@example.com" placeholder="Enter email to test" />
            </div>
            <div>
              <Label htmlFor="auth-password">Test Password</Label>
              <Input id="auth-password" type="password" value="password123" placeholder="Enter password to test" />
            </div>
          </div>

          <div className="flex gap-4">
            <Button
              onClick={async () => {
                setLoading(true)
                try {
                  const { signInUser, getCurrentUserWithProfile } = await import("@/lib/user")

                  // Test sign in
                  const signInResult = await signInUser("admin@example.com", "password123")
                  addTestResult("Sign In User", signInResult.success, signInResult, signInResult.error)

                  if (signInResult.success) {
                    // Test get current user profile
                    const profileResult = await getCurrentUserWithProfile()
                    addTestResult("Get Current User Profile", profileResult.success, profileResult, profileResult.error)
                  }
                } catch (error) {
                  addTestResult(
                    "Authentication Test",
                    false,
                    null,
                    error instanceof Error ? error.message : "Unknown error",
                  )
                } finally {
                  setLoading(false)
                }
              }}
              disabled={loading}
              variant="outline"
            >
              <Play className="h-4 w-4 mr-2" />
              Test Authentication
            </Button>

            <Button
              onClick={async () => {
                setLoading(true)
                try {
                  const { getCurrentUserWithProfile } = await import("@/lib/user")
                  const result = await getCurrentUserWithProfile()
                  addTestResult("Get Current Profile", result.success, result, result.error)
                } catch (error) {
                  addTestResult(
                    "Get Current Profile",
                    false,
                    null,
                    error instanceof Error ? error.message : "Unknown error",
                  )
                } finally {
                  setLoading(false)
                }
              }}
              disabled={loading}
              variant="outline"
            >
              <Play className="h-4 w-4 mr-2" />
              Test Current Profile
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Test Results */}
      {testResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Test Results</CardTitle>
            <CardDescription>Results from recent tests</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
              <div className="space-y-4">
                {testResults.map((result, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {result.success ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="font-medium">{result.test}</span>
                        <Badge variant={result.success ? "default" : "destructive"}>
                          {result.success ? "Success" : "Failed"}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(result.timestamp).toLocaleTimeString()}
                      </span>
                    </div>

                    {result.error && (
                      <Alert className="mb-2">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{result.error}</AlertDescription>
                      </Alert>
                    )}

                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                        View Details
                      </summary>
                      <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto max-h-32">
                        {JSON.stringify(result.data, null, 2)}
                      </pre>
                    </details>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
