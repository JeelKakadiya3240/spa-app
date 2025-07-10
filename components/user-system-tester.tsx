"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Loader2,
  Play,
  CheckCircle,
  XCircle,
  Database,
  Users,
  MapPin,
  TestTube,
  RefreshCw,
  Eye,
  EyeOff,
} from "lucide-react"

interface Location {
  id: string
  name: string
  city: string
  state: string
  is_active: boolean
}

interface TestResult {
  test: string
  status: "success" | "error" | "running"
  message: string
  data?: any
  timestamp: string
}

export default function UserSystemTester() {
  const [testData, setTestData] = useState({
    email: "test@example.com",
    full_name: "Test User",
    role: "aesthetician",
    location_ids: [] as string[],
    password: "testpass123",
  })
  const [locations, setLocations] = useState<Location[]>([])
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingLocations, setLoadingLocations] = useState(true)
  const [createdUserId, setCreatedUserId] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    fetchLocations()
  }, [])

  const fetchLocations = async () => {
    try {
      setLoadingLocations(true)
      const response = await fetch("/api/locations")
      if (response.ok) {
        const data = await response.json()
        setLocations(Array.isArray(data) ? data.filter((loc: Location) => loc.is_active) : [])
      }
    } catch (error) {
      console.error("Error fetching locations:", error)
    } finally {
      setLoadingLocations(false)
    }
  }

  const addTestResult = (test: string, status: "success" | "error" | "running", message: string, data?: any) => {
    const result: TestResult = {
      test,
      status,
      message,
      data,
      timestamp: new Date().toLocaleTimeString(),
    }
    setTestResults((prev) => [result, ...prev])
    return result
  }

  const updateTestResult = (index: number, status: "success" | "error", message: string, data?: any) => {
    setTestResults((prev) =>
      prev.map((result, i) =>
        i === index
          ? {
              ...result,
              status,
              message,
              data,
              timestamp: new Date().toLocaleTimeString(),
            }
          : result,
      ),
    )
  }

  const testCreateUser = async () => {
    const resultIndex = testResults.length
    addTestResult("Create User", "running", "Creating user with auth and location assignments...")

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(testData),
      })

      const data = await response.json()

      if (response.ok) {
        setCreatedUserId(data.id)
        updateTestResult(
          resultIndex,
          "success",
          `User created successfully: ${data.email} with ${data.user_location_assignments?.length || 0} location assignments`,
          data,
        )
      } else {
        updateTestResult(resultIndex, "error", `Failed to create user: ${data.error}`, data)
      }
    } catch (error) {
      updateTestResult(resultIndex, "error", `Error creating user: ${error}`)
    }
  }

  const testGetUsers = async () => {
    const resultIndex = testResults.length
    addTestResult("Get Users", "running", "Fetching all users...")

    try {
      const response = await fetch("/api/users")
      const data = await response.json()

      if (response.ok) {
        updateTestResult(resultIndex, "success", `Successfully fetched ${data.length} users`, {
          count: data.length,
          users: data.slice(0, 3),
        })
      } else {
        updateTestResult(resultIndex, "error", `Failed to fetch users: ${data.error}`, data)
      }
    } catch (error) {
      updateTestResult(resultIndex, "error", `Error fetching users: ${error}`)
    }
  }

  const testGetSpecificUser = async () => {
    if (!createdUserId) {
      addTestResult("Get Specific User", "error", "No user ID available. Create a user first.")
      return
    }

    const resultIndex = testResults.length
    addTestResult("Get Specific User", "running", `Fetching user ${createdUserId}...`)

    try {
      const response = await fetch(`/api/users?id=${createdUserId}`)
      const data = await response.json()

      if (response.ok) {
        updateTestResult(
          resultIndex,
          "success",
          `Successfully fetched user: ${data.email} with ${data.user_location_assignments?.length || 0} assignments`,
          data,
        )
      } else {
        updateTestResult(resultIndex, "error", `Failed to fetch user: ${data.error}`, data)
      }
    } catch (error) {
      updateTestResult(resultIndex, "error", `Error fetching user: ${error}`)
    }
  }

  const testUpdateUser = async () => {
    if (!createdUserId) {
      addTestResult("Update User", "error", "No user ID available. Create a user first.")
      return
    }

    const resultIndex = testResults.length
    addTestResult("Update User", "running", "Updating user information and location assignments...")

    try {
      // Update with different location assignments
      const updatedData = {
        id: createdUserId,
        email: testData.email,
        full_name: "Updated Test User",
        role: "consultant",
        location_ids: locations.slice(0, 2).map((loc) => loc.id), // Different locations
      }

      const response = await fetch("/api/users", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updatedData),
      })

      const data = await response.json()

      if (response.ok) {
        updateTestResult(
          resultIndex,
          "success",
          `User updated successfully: ${data.full_name} (${data.role}) with ${data.user_location_assignments?.length || 0} assignments`,
          data,
        )
      } else {
        updateTestResult(resultIndex, "error", `Failed to update user: ${data.error}`, data)
      }
    } catch (error) {
      updateTestResult(resultIndex, "error", `Error updating user: ${error}`)
    }
  }

  const testDeleteUser = async () => {
    if (!createdUserId) {
      addTestResult("Delete User", "error", "No user ID available. Create a user first.")
      return
    }

    const resultIndex = testResults.length
    addTestResult("Delete User", "running", "Deactivating user...")

    try {
      const response = await fetch(`/api/users?id=${createdUserId}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (response.ok) {
        updateTestResult(resultIndex, "success", "User deactivated successfully", data)
        setCreatedUserId(null) // Clear the user ID since it's deactivated
      } else {
        updateTestResult(resultIndex, "error", `Failed to deactivate user: ${data.error}`, data)
      }
    } catch (error) {
      updateTestResult(resultIndex, "error", `Error deactivating user: ${error}`)
    }
  }

  const testLocationAssignment = async () => {
    if (!createdUserId) {
      addTestResult("Location Assignment", "error", "No user ID available. Create a user first.")
      return
    }

    const resultIndex = testResults.length
    addTestResult("Location Assignment", "running", "Testing location assignment changes...")

    try {
      // First, assign to all locations
      const allLocationIds = locations.map((loc) => loc.id)
      const response1 = await fetch("/api/users", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: createdUserId,
          email: testData.email,
          full_name: testData.full_name,
          role: testData.role,
          location_ids: allLocationIds,
        }),
      })

      if (!response1.ok) {
        const error1 = await response1.json()
        updateTestResult(resultIndex, "error", `Failed to assign all locations: ${error1.error}`)
        return
      }

      // Then, remove half of the locations
      const halfLocationIds = allLocationIds.slice(0, Math.ceil(allLocationIds.length / 2))
      const response2 = await fetch("/api/users", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: createdUserId,
          email: testData.email,
          full_name: testData.full_name,
          role: testData.role,
          location_ids: halfLocationIds,
        }),
      })

      const data2 = await response2.json()

      if (response2.ok) {
        updateTestResult(
          resultIndex,
          "success",
          `Location assignment test completed. User now has ${data2.user_location_assignments?.length || 0} active assignments`,
          data2,
        )
      } else {
        updateTestResult(resultIndex, "error", `Failed to modify location assignments: ${data2.error}`)
      }
    } catch (error) {
      updateTestResult(resultIndex, "error", `Error testing location assignments: ${error}`)
    }
  }

  const runAllTests = async () => {
    setLoading(true)
    setTestResults([])
    setCreatedUserId(null)

    try {
      await testCreateUser()
      await new Promise((resolve) => setTimeout(resolve, 1000))

      await testGetUsers()
      await new Promise((resolve) => setTimeout(resolve, 1000))

      await testGetSpecificUser()
      await new Promise((resolve) => setTimeout(resolve, 1000))

      await testLocationAssignment()
      await new Promise((resolve) => setTimeout(resolve, 1000))

      await testUpdateUser()
      await new Promise((resolve) => setTimeout(resolve, 1000))

      await testDeleteUser()
    } finally {
      setLoading(false)
    }
  }

  const clearResults = () => {
    setTestResults([])
    setCreatedUserId(null)
  }

  const handleLocationChange = (locationId: string, checked: boolean) => {
    if (checked) {
      setTestData({
        ...testData,
        location_ids: [...testData.location_ids, locationId],
      })
    } else {
      setTestData({
        ...testData,
        location_ids: testData.location_ids.filter((id) => id !== locationId),
      })
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Database User System Tester
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Test Data Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="test-email">Test Email</Label>
                <Input
                  id="test-email"
                  value={testData.email}
                  onChange={(e) => setTestData({ ...testData, email: e.target.value })}
                  placeholder="test@example.com"
                />
              </div>
              <div>
                <Label htmlFor="test-name">Full Name</Label>
                <Input
                  id="test-name"
                  value={testData.full_name}
                  onChange={(e) => setTestData({ ...testData, full_name: e.target.value })}
                  placeholder="Test User"
                />
              </div>
              <div>
                <Label htmlFor="test-password">Password</Label>
                <div className="relative">
                  <Input
                    id="test-password"
                    type={showPassword ? "text" : "password"}
                    value={testData.password}
                    onChange={(e) => setTestData({ ...testData, password: e.target.value })}
                    placeholder="testpass123"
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
              <div>
                <Label htmlFor="test-role">Role</Label>
                <Select value={testData.role} onValueChange={(value) => setTestData({ ...testData, role: value })}>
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
            </div>

            <div className="space-y-4">
              <Label>Test Location Assignments</Label>
              {loadingLocations ? (
                <div className="flex items-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Loading locations...</span>
                </div>
              ) : (
                <ScrollArea className="h-40 border rounded p-3">
                  <div className="space-y-2">
                    {locations.length === 0 ? (
                      <p className="text-sm text-gray-500">No locations available</p>
                    ) : (
                      locations.map((location) => (
                        <div key={location.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`test-location-${location.id}`}
                            checked={testData.location_ids.includes(location.id)}
                            onCheckedChange={(checked) => handleLocationChange(location.id, checked as boolean)}
                          />
                          <Label htmlFor={`test-location-${location.id}`} className="text-sm">
                            {location.name} ({location.city}, {location.state})
                          </Label>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              )}
            </div>
          </div>

          <Separator />

          {/* Test Controls */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <TestTube className="h-5 w-5" />
                Test Controls
              </h3>
              <div className="flex gap-2">
                <Button variant="outline" onClick={clearResults} disabled={loading}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Clear Results
                </Button>
                <Button onClick={runAllTests} disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Running Tests...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Run All Tests
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              <Button variant="outline" onClick={testCreateUser} disabled={loading} size="sm">
                <Users className="h-4 w-4 mr-2" />
                Create User
              </Button>
              <Button variant="outline" onClick={testGetUsers} disabled={loading} size="sm">
                <Database className="h-4 w-4 mr-2" />
                Get All Users
              </Button>
              <Button variant="outline" onClick={testGetSpecificUser} disabled={loading || !createdUserId} size="sm">
                <Users className="h-4 w-4 mr-2" />
                Get User
              </Button>
              <Button variant="outline" onClick={testLocationAssignment} disabled={loading || !createdUserId} size="sm">
                <MapPin className="h-4 w-4 mr-2" />
                Test Assignments
              </Button>
              <Button variant="outline" onClick={testUpdateUser} disabled={loading || !createdUserId} size="sm">
                <Users className="h-4 w-4 mr-2" />
                Update User
              </Button>
              <Button variant="outline" onClick={testDeleteUser} disabled={loading || !createdUserId} size="sm">
                <Users className="h-4 w-4 mr-2" />
                Delete User
              </Button>
            </div>

            {createdUserId && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Test user created with ID: <code className="bg-gray-100 px-1 rounded">{createdUserId}</code>
                </AlertDescription>
              </Alert>
            )}
          </div>

          <Separator />

          {/* Test Results */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Test Results</h3>
            <ScrollArea className="h-96 border rounded p-4">
              {testResults.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No test results yet. Run some tests to see results here.
                </p>
              ) : (
                <div className="space-y-4">
                  {testResults.map((result, index) => (
                    <div key={index} className="border rounded p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {result.status === "success" && <CheckCircle className="h-4 w-4 text-green-500" />}
                          {result.status === "error" && <XCircle className="h-4 w-4 text-red-500" />}
                          {result.status === "running" && <Loader2 className="h-4 w-4 animate-spin text-blue-500" />}
                          <span className="font-medium">{result.test}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={result.status === "success" ? "default" : "destructive"}>
                            {result.status}
                          </Badge>
                          <span className="text-xs text-gray-500">{result.timestamp}</span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-700 mb-2">{result.message}</p>
                      {result.data && (
                        <details className="text-xs">
                          <summary className="cursor-pointer text-blue-600 hover:text-blue-800">
                            View Response Data
                          </summary>
                          <pre className="mt-2 bg-gray-50 p-2 rounded overflow-x-auto">
                            {JSON.stringify(result.data, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
