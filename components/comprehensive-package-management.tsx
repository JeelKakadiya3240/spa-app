"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  PackageIcon,
  UsersIcon,
  TrendingUpIcon,
  AlertTriangleIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  ClockIcon,
  ActivityIcon,
  CheckCircleIcon,
  XCircleIcon,
} from "lucide-react"
import { getPackages } from "@/lib/packages"
import { getAllClients } from "@/lib/api"
import {
  getPackageSessions,
  getExpiringPackageSessions,
  getPackagePerformanceSummary,
  createPackageSession,
  usePackageSession,
  deletePackageSession,
  isPackageExpiringSoon,
  getDaysUntilExpiration,
  type PackageSession,
  type PackagePerformanceSummary,
} from "@/lib/comprehensive-packages"

interface PackageData {
  id: string
  name: string
  description: string | null
  price: number
  sessions_included: number
  validity_days: number | null
  category_id: string | null
  location_id: string | null
  is_active: boolean
}

interface ClientData {
  id: string
  first_name: string
  last_name: string
  full_name: string
  email: string
  phone: string | null
}

export default function ComprehensivePackageManagement() {
  const [packages, setPackages] = useState<PackageData[]>([])
  const [clients, setClients] = useState<ClientData[]>([])
  const [packageSessions, setPackageSessions] = useState<PackageSession[]>([])
  const [expiringSessions, setExpiringSessions] = useState<PackageSession[]>([])
  const [performance, setPerformance] = useState<PackagePerformanceSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedPackage, setSelectedPackage] = useState("")
  const [statusFilter, setStatusFilter] = useState("")

  // Dialog states
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [selectedSession, setSelectedSession] = useState<PackageSession | null>(null)

  // Form states
  const [newSession, setNewSession] = useState({
    package_id: "",
    client_id: "",
    sessions_remaining: "",
    expires_at: "",
  })

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      console.log("🔄 Loading comprehensive package data...")

      const [packagesData, clientsData, sessionsData, expiringData, performanceData] = await Promise.all([
        getPackages({}),
        getAllClients(),
        getPackageSessions(),
        getExpiringPackageSessions(30),
        getPackagePerformanceSummary(),
      ])

      setPackages(packagesData)
      setClients(clientsData)
      setPackageSessions(sessionsData)
      setExpiringSessions(expiringData)
      setPerformance(performanceData)

      console.log("✅ All package data loaded successfully")
    } catch (err) {
      console.error("❌ Error loading package data:", err)
      setError(err instanceof Error ? err.message : "Failed to load package data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleCreateSession = async () => {
    try {
      if (!newSession.package_id || !newSession.client_id) {
        setError("Please select both package and client")
        return
      }

      const sessionData = {
        package_id: newSession.package_id,
        client_id: newSession.client_id,
        location_id: "default-location-id", // You might want to make this selectable
        total_paid: 0, // You might want to make this configurable
        ...(newSession.sessions_remaining && { total_sessions: Number.parseInt(newSession.sessions_remaining) }),
      }

      const created = await createPackageSession(sessionData)

      if (created) {
        await loadData()
        setShowCreateDialog(false)
        setNewSession({ package_id: "", client_id: "", sessions_remaining: "", expires_at: "" })
        setError(null)
      } else {
        setError("Failed to create package session")
      }
    } catch (err) {
      console.error("❌ Error creating session:", err)
      setError(err instanceof Error ? err.message : "Failed to create session")
    }
  }

  const handleUseSession = async (sessionId: string) => {
    try {
      const updated = await usePackageSession(sessionId)
      if (updated) {
        await loadData()
        setError(null)
      } else {
        setError("Failed to use session")
      }
    } catch (err) {
      console.error("❌ Error using session:", err)
      setError(err instanceof Error ? err.message : "Failed to use session")
    }
  }

  const handleDeleteSession = async (sessionId: string) => {
    try {
      const success = await deletePackageSession(sessionId)
      if (success) {
        await loadData()
        setError(null)
      } else {
        setError("Failed to delete session")
      }
    } catch (err) {
      console.error("❌ Error deleting session:", err)
      setError(err instanceof Error ? err.message : "Failed to delete session")
    }
  }

  // Filter sessions based on search and filters
  const filteredSessions = packageSessions.filter((session) => {
    const matchesSearch =
      !searchTerm ||
      session.client?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.package?.name?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesPackage = !selectedPackage || session.package_id === selectedPackage

    const matchesStatus =
      !statusFilter ||
      (statusFilter === "active" && session.is_active) ||
      (statusFilter === "expired" && !session.is_active) ||
      (statusFilter === "expiring" && isPackageExpiringSoon(session))

    return matchesSearch && matchesPackage && matchesStatus
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <PackageIcon className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading package management...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertTriangleIcon className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
            <PackageIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{packageSessions.length}</div>
            <p className="text-xs text-muted-foreground">{packageSessions.filter((s) => s.is_active).length} active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expiring Soon</CardTitle>
            <ClockIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{expiringSessions.length}</div>
            <p className="text-xs text-muted-foreground">Next 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Packages</CardTitle>
            <ActivityIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{packages.filter((p) => p.is_active).length}</div>
            <p className="text-xs text-muted-foreground">of {packages.length} total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <UsersIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{clients.length}</div>
            <p className="text-xs text-muted-foreground">Registered clients</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sessions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sessions">Package Sessions</TabsTrigger>
          <TabsTrigger value="expiring">Expiring Soon</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="sessions" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Package Sessions</CardTitle>
                  <CardDescription>Manage all package sessions</CardDescription>
                </div>
                <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                  <DialogTrigger asChild>
                    <Button>
                      <PlusIcon className="h-4 w-4 mr-2" />
                      New Session
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Package Session</DialogTitle>
                      <DialogDescription>Create a new package session for a client</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="package">Package</Label>
                        <Select
                          value={newSession.package_id}
                          onValueChange={(value) => setNewSession((prev) => ({ ...prev, package_id: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select package" />
                          </SelectTrigger>
                          <SelectContent>
                            {packages
                              .filter((p) => p.is_active)
                              .map((pkg) => (
                                <SelectItem key={pkg.id} value={pkg.id}>
                                  {pkg.name} - ${pkg.price} ({pkg.sessions_included} sessions)
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="client">Client</Label>
                        <Select
                          value={newSession.client_id}
                          onValueChange={(value) => setNewSession((prev) => ({ ...prev, client_id: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select client" />
                          </SelectTrigger>
                          <SelectContent>
                            {clients.map((client) => (
                              <SelectItem key={client.id} value={client.id}>
                                {client.full_name} - {client.email}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="sessions">Custom Sessions (optional)</Label>
                        <Input
                          id="sessions"
                          type="number"
                          placeholder="Leave empty for package default"
                          value={newSession.sessions_remaining}
                          onChange={(e) => setNewSession((prev) => ({ ...prev, sessions_remaining: e.target.value }))}
                        />
                      </div>

                      <div>
                        <Label htmlFor="expires">Custom Expiry (optional)</Label>
                        <Input
                          id="expires"
                          type="date"
                          value={newSession.expires_at}
                          onChange={(e) => setNewSession((prev) => ({ ...prev, expires_at: e.target.value }))}
                        />
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                          Cancel
                        </Button>
                        <Button onClick={handleCreateSession}>Create Session</Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="flex-1">
                  <div className="relative">
                    <SearchIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by client or package name..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>
                <Select value={selectedPackage} onValueChange={setSelectedPackage}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="All packages" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All packages</SelectItem>
                    {packages.map((pkg) => (
                      <SelectItem key={pkg.id} value={pkg.id}>
                        {pkg.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="All status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                    <SelectItem value="expiring">Expiring Soon</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Sessions Table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Client</TableHead>
                      <TableHead>Package</TableHead>
                      <TableHead>Sessions</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSessions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          No package sessions found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredSessions.map((session) => (
                        <TableRow key={session.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{session.client?.full_name}</div>
                              <div className="text-sm text-muted-foreground">{session.client?.email}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{session.package?.name}</div>
                              <div className="text-sm text-muted-foreground">${session.package?.price}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-center">
                              <div className="font-medium">
                                {session.sessions_remaining}/{session.total_sessions}
                              </div>
                              <div className="text-sm text-muted-foreground">remaining</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={session.is_active ? "default" : "secondary"}>
                              {session.is_active ? (
                                <>
                                  <CheckCircleIcon className="h-3 w-3 mr-1" />
                                  Active
                                </>
                              ) : (
                                <>
                                  <XCircleIcon className="h-3 w-3 mr-1" />
                                  Expired
                                </>
                              )}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {session.expires_at ? (
                              <div className="text-sm">{new Date(session.expires_at).toLocaleDateString()}</div>
                            ) : (
                              <span className="text-muted-foreground">No expiry</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              {session.is_active && session.sessions_remaining > 0 && (
                                <Button size="sm" variant="outline" onClick={() => handleUseSession(session.id)}>
                                  Use Session
                                </Button>
                              )}
                              <Button size="sm" variant="outline" onClick={() => handleDeleteSession(session.id)}>
                                <Trash2Icon className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expiring" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Expiring Sessions</CardTitle>
              <CardDescription>Sessions expiring in the next 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              {expiringSessions.length === 0 ? (
                <div className="text-center py-8">
                  <ClockIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No sessions expiring soon</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {expiringSessions.map((session) => (
                    <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{session.client?.full_name}</div>
                        <div className="text-sm text-muted-foreground">
                          {session.package?.name} • {session.sessions_remaining} sessions remaining
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-orange-600">
                          Expires {new Date(session.expires_at!).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-muted-foreground">{getDaysUntilExpiration(session)} days left</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Package Performance</CardTitle>
              <CardDescription>Performance metrics for all packages</CardDescription>
            </CardHeader>
            <CardContent>
              {performance.length === 0 ? (
                <div className="text-center py-8">
                  <TrendingUpIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No performance data available</p>
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Package</TableHead>
                        <TableHead>Total Sold</TableHead>
                        <TableHead>Active Sessions</TableHead>
                        <TableHead>Expired Sessions</TableHead>
                        <TableHead>Completion Rate</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {performance.map((perf) => (
                        <TableRow key={perf.package_id}>
                          <TableCell className="font-medium">{perf.package_name}</TableCell>
                          <TableCell>{perf.total_sold}</TableCell>
                          <TableCell>{perf.active_sessions}</TableCell>
                          <TableCell>{perf.completed_sessions}</TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <div className="flex-1 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-blue-600 h-2 rounded-full"
                                  style={{ width: `${perf.utilization_percentage}%` }}
                                />
                              </div>
                              <span className="text-sm">{perf.utilization_percentage.toFixed(1)}%</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
