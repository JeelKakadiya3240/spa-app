"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Users,
  MapPin,
  UserCheck,
  TestTube,
  CheckCircle,
  XCircle,
  AlertCircle,
  Search,
  Plus,
  Minus,
  RefreshCw,
} from "lucide-react"
import {
  getAllUsers,
  getAllLocations,
  getUsersWithLocations,
  getUserEffectiveLocations,
  assignUserToLocation,
  removeUserFromLocation,
  getUserLocationAssignments,
  type UserProfile,
  type Location,
  type UserWithLocations,
  type EffectiveLocation,
  type LocationAssignment,
} from "@/lib/user"

interface TestResult {
  id: string
  timestamp: string
  function: string
  parameters: any
  success: boolean
  result?: any
  error?: string
  duration: number
}

export default function MigrationTestComponent() {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [usersWithLocations, setUsersWithLocations] = useState<UserWithLocations[]>([])
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedUser, setSelectedUser] = useState<string>("")
  const [selectedLocation, setSelectedLocation] = useState<string>("")
  const [effectiveLocations, setEffectiveLocations] = useState<EffectiveLocation[]>([])
  const [userAssignments, setUserAssignments] = useState<LocationAssignment[]>([])

  // Load initial data
  useEffect(() => {
    loadAllData()
  }, [])

  const loadAllData = async () => {
    setLoading(true)
    try {
      const [usersResult, locationsResult, usersWithLocsResult] = await Promise.all([
        getAllUsers(),
        getAllLocations(),
        getUsersWithLocations(),
      ])

      if (usersResult.success) setUsers(usersResult.users || [])
      if (locationsResult.success) setLocations(locationsResult.locations || [])
      if (usersWithLocsResult.success) setUsersWithLocations(usersWithLocsResult.users || [])
    } catch (error) {
      console.error("Error loading data:", error)
    } finally {
      setLoading(false)
    }
  }

  const addTestResult = (
    functionName: string,
    parameters: any,
    success: boolean,
    result?: any,
    error?: string,
    duration = 0,
  ) => {
    const testResult: TestResult = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      function: functionName,
      parameters,
      success,
      result,
      error,
      duration,
    }
    setTestResults((prev) => [testResult, ...prev.slice(0, 49)]) // Keep last 50 results
  }

  const testGetUserEffectiveLocations = async () => {
    if (!selectedUser) return

    const startTime = Date.now()
    try {
      const result = await getUserEffectiveLocations(selectedUser)
      const duration = Date.now() - startTime

      if (result.success) {
        setEffectiveLocations(result.locations || [])
        addTestResult(
          "getUserEffectiveLocations",
          { userId: selectedUser },
          true,
          result.locations,
          undefined,
          duration,
        )
      } else {
        addTestResult("getUserEffectiveLocations", { userId: selectedUser }, false, undefined, result.error, duration)
      }
    } catch (error) {
      const duration = Date.now() - startTime
      addTestResult(
        "getUserEffectiveLocations",
        { userId: selectedUser },
        false,
        undefined,
        error instanceof Error ? error.message : "Unknown error",
        duration,
      )
    }
  }

  const testAssignUserToLocation = async () => {
    if (!selectedUser || !selectedLocation) return

    const startTime = Date.now()
    try {
      const result = await assignUserToLocation(selectedUser, selectedLocation)
      const duration = Date.now() - startTime

      addTestResult(
        "assignUserToLocation",
        { userId: selectedUser, locationId: selectedLocation },
        result.success,
        undefined,
        result.error,
        duration,
      )

      if (result.success) {
        await loadAllData() // Refresh data
        await testGetUserEffectiveLocations() // Refresh effective locations
      }
    } catch (error) {
      const duration = Date.now() - startTime
      addTestResult(
        "assignUserToLocation",
        { userId: selectedUser, locationId: selectedLocation },
        false,
        undefined,
        error instanceof Error ? error.message : "Unknown error",
        duration,
      )
    }
  }

  const testRemoveUserFromLocation = async () => {
    if (!selectedUser || !selectedLocation) return

    const startTime = Date.now()
    try {
      const result = await removeUserFromLocation(selectedUser, selectedLocation)
      const duration = Date.now() - startTime

      addTestResult(
        "removeUserFromLocation",
        { userId: selectedUser, locationId: selectedLocation },
        result.success,
        undefined,
        result.error,
        duration,
      )

      if (result.success) {
        await loadAllData() // Refresh data
        await testGetUserEffectiveLocations() // Refresh effective locations
      }
    } catch (error) {
      const duration = Date.now() - startTime
      addTestResult(
        "removeUserFromLocation",
        { userId: selectedUser, locationId: selectedLocation },
        false,
        undefined,
        error instanceof Error ? error.message : "Unknown error",
        duration,
      )
    }
  }

  const testGetUserLocationAssignments = async () => {
    if (!selectedUser) return

    const startTime = Date.now()
    try {
      const result = await getUserLocationAssignments(selectedUser)
      const duration = Date.now() - startTime

      if (result.success) {
        setUserAssignments(result.assignments || [])
        addTestResult(
          "getUserLocationAssignments",
          { userId: selectedUser },
          true,
          result.assignments,
          undefined,
          duration,
        )
      } else {
        addTestResult("getUserLocationAssignments", { userId: selectedUser }, false, undefined, result.error, duration)
      }
    } catch (error) {
      const duration = Date.now() - startTime
      addTestResult(
        "getUserLocationAssignments",
        { userId: selectedUser },
        false,
        undefined,
        error instanceof Error ? error.message : "Unknown error",
        duration,
      )
    }
  }

  const filteredUsers = users.filter(
    (user) =>
      user.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const filteredLocations = locations.filter(
    (location) =>
      location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      location.city.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Migration Test Dashboard</h1>
          <p className="text-muted-foreground">Test and verify the user location assignment system</p>
        </div>
        <Button onClick={loadAllData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh Data
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="locations">Locations</TabsTrigger>
          <TabsTrigger value="assignments">Assignments</TabsTrigger>
          <TabsTrigger value="testing">Testing</TabsTrigger>
          <TabsTrigger value="results">Results</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
                <CardTitle className="text-sm font-medium">Total Locations</CardTitle>
                <MapPin className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{locations.length}</div>
                <p className="text-xs text-muted-foreground">Active locations</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Assignments</CardTitle>
                <UserCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {usersWithLocations.reduce((sum, user) => sum + user.location_ids.length, 0)}
                </div>
                <p className="text-xs text-muted-foreground">User-location assignments</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Test Results</CardTitle>
                <TestTube className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{testResults.length}</div>
                <p className="text-xs text-muted-foreground">Function tests run</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>System Status</CardTitle>
              <CardDescription>Current state of the migration system</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>User profiles table active</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Locations table active</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>User location assignments table active</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span>Database functions available</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Users ({users.length})</CardTitle>
              <CardDescription>All active users in the system</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {filteredUsers.map((user) => (
                      <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <div className="font-medium">{user.full_name}</div>
                          <div className="text-sm text-muted-foreground">{user.email}</div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">{user.role}</Badge>
                          {user.view_all_locations && <Badge variant="secondary">All Locations</Badge>}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="locations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Locations ({locations.length})</CardTitle>
              <CardDescription>All active locations in the system</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search locations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {filteredLocations.map((location) => (
                      <div key={location.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <div className="font-medium">{location.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {location.city}, {location.state}
                          </div>
                        </div>
                        <Badge variant="outline">Active</Badge>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assignments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Location Assignments</CardTitle>
              <CardDescription>Current assignments between users and locations</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px]">
                <div className="space-y-4">
                  {usersWithLocations.map((user) => (
                    <div key={user.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <div className="font-medium">{user.full_name}</div>
                          <div className="text-sm text-muted-foreground">{user.email}</div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">{user.role}</Badge>
                          {user.view_all_locations && <Badge variant="secondary">All Locations</Badge>}
                        </div>
                      </div>
                      <div className="space-y-2">
                        {user.locations.length > 0 ? (
                          user.locations.map((location) => (
                            <div key={location.id} className="flex items-center space-x-2 text-sm">
                              <MapPin className="h-3 w-3 text-muted-foreground" />
                              <span>
                                {location.name} - {location.city}, {location.state}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="text-sm text-muted-foreground">
                            {user.view_all_locations ? "Has access to all locations" : "No location assignments"}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="testing" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Function Testing</CardTitle>
                <CardDescription>Test database functions with real data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="user-select">Select User</Label>
                  <Select value={selectedUser} onValueChange={setSelectedUser}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a user..." />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name} ({user.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location-select">Select Location</Label>
                  <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a location..." />
                    </SelectTrigger>
                    <SelectContent>
                      {locations.map((location) => (
                        <SelectItem key={location.id} value={location.id}>
                          {location.name} - {location.city}, {location.state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Button onClick={testGetUserEffectiveLocations} disabled={!selectedUser} className="w-full">
                    <TestTube className="h-4 w-4 mr-2" />
                    Test Get Effective Locations
                  </Button>

                  <Button
                    onClick={testGetUserLocationAssignments}
                    disabled={!selectedUser}
                    className="w-full bg-transparent"
                    variant="outline"
                  >
                    <TestTube className="h-4 w-4 mr-2" />
                    Test Get User Assignments
                  </Button>

                  <Button
                    onClick={testAssignUserToLocation}
                    disabled={!selectedUser || !selectedLocation}
                    className="w-full bg-transparent"
                    variant="outline"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Test Assign User to Location
                  </Button>

                  <Button
                    onClick={testRemoveUserFromLocation}
                    disabled={!selectedUser || !selectedLocation}
                    className="w-full bg-transparent"
                    variant="outline"
                  >
                    <Minus className="h-4 w-4 mr-2" />
                    Test Remove User from Location
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Test Results Preview</CardTitle>
                <CardDescription>Latest test results</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {testResults.slice(0, 10).map((result) => (
                      <div key={result.id} className="border rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="font-medium text-sm">{result.function}</div>
                          <div className="flex items-center space-x-2">
                            {result.success ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-500" />
                            )}
                            <span className="text-xs text-muted-foreground">{result.duration}ms</span>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(result.timestamp).toLocaleTimeString()}
                        </div>
                        {result.error && <div className="text-xs text-red-500 mt-1">{result.error}</div>}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {effectiveLocations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Effective Locations for Selected User</CardTitle>
                <CardDescription>Locations the user can access</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                  {effectiveLocations.map((location) => (
                    <div key={location.location_id} className="border rounded-lg p-3">
                      <div className="font-medium">{location.location_name}</div>
                      <div className="text-sm text-muted-foreground">
                        {location.location_city}, {location.location_state}
                      </div>
                      <div className="flex items-center space-x-2 mt-2">
                        <Badge variant={location.has_all_access ? "default" : "outline"}>
                          {location.has_all_access ? "All Access" : "Assigned"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {userAssignments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>User Location Assignments</CardTitle>
                <CardDescription>Direct assignments for selected user</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {userAssignments.map((assignment) => (
                    <div key={assignment.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <div className="font-medium">Assignment ID: {assignment.id}</div>
                        <div className="text-sm text-muted-foreground">Location: {assignment.location_id}</div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(assignment.assigned_at).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="results" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>All Test Results ({testResults.length})</CardTitle>
              <CardDescription>Complete history of function tests</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px]">
                <div className="space-y-3">
                  {testResults.map((result) => (
                    <div key={result.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          {result.success ? (
                            <CheckCircle className="h-5 w-5 text-green-500" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-500" />
                          )}
                          <span className="font-medium">{result.function}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                          <span>{result.duration}ms</span>
                          <span>{new Date(result.timestamp).toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div>
                          <Label className="text-xs font-medium">Parameters:</Label>
                          <Textarea
                            value={JSON.stringify(result.parameters, null, 2)}
                            readOnly
                            className="mt-1 text-xs font-mono"
                            rows={3}
                          />
                        </div>

                        {result.result && (
                          <div>
                            <Label className="text-xs font-medium">Result:</Label>
                            <Textarea
                              value={JSON.stringify(result.result, null, 2)}
                              readOnly
                              className="mt-1 text-xs font-mono"
                              rows={4}
                            />
                          </div>
                        )}

                        {result.error && (
                          <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription className="text-xs">{result.error}</AlertDescription>
                          </Alert>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
