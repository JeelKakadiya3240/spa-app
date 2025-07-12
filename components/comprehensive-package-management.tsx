"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import {
  type Package,
  type PackageSession,
  type PackagePerformanceSummary,
  getPackages,
  getPackageSessions,
  getExpiringPackageSessions,
  getPackagePerformanceSummary,
  getPackageRevenue,
  calculatePackageValue,
  calculatePackageSavings,
  calculateSavingsPercentage,
  isPackageExpiringSoon,
  getDaysUntilExpiration,
} from "@/lib/comprehensive-packages"
import {
  Plus,
  Edit,
  Trash2,
  DollarSign,
  Users,
  AlertTriangle,
  PackageIcon,
  MapPin,
  Search,
  Eye,
  Settings,
} from "lucide-react"
import PackageActionDialogs from "./package-action-dialogs"

interface Location {
  id: string
  name: string
  slug: string
}

export default function ComprehensivePackageManagement() {
  const [packages, setPackages] = useState<Package[]>([])
  const [sessions, setSessions] = useState<PackageSession[]>([])
  const [expiringSessions, setExpiringSessions] = useState<PackageSession[]>([])
  const [performanceSummary, setPerformanceSummary] = useState<PackagePerformanceSummary[]>([])
  const [revenueData, setRevenueData] = useState<any[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
  const [searchTerm, setSearchTerm] = useState("")
  const [activeTab, setActiveTab] = useState("packages")

  // Dialog states
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showLocationDialog, setShowLocationDialog] = useState(false)
  const [showPackageDetails, setShowPackageDetails] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null)

  useEffect(() => {
    loadData()
  }, [selectedLocation])

  const loadData = async () => {
    try {
      setLoading(true)
      const [packagesData, sessionsData, expiringData, performanceData, revenueDataResult] = await Promise.all([
        getPackages(selectedLocation === "all" ? undefined : selectedLocation),
        getPackageSessions(selectedLocation === "all" ? undefined : selectedLocation),
        getExpiringPackageSessions(30, selectedLocation === "all" ? undefined : selectedLocation),
        getPackagePerformanceSummary(selectedLocation === "all" ? undefined : selectedLocation),
        getPackageRevenue(selectedLocation === "all" ? undefined : selectedLocation),
      ])

      setPackages(packagesData)
      setSessions(sessionsData)
      setExpiringSessions(expiringData)
      setPerformanceSummary(performanceData)
      setRevenueData(revenueDataResult)

      // Load mock locations data
      const mockLocations: Location[] = [
        { id: "loc-1", name: "Downtown Spa", slug: "downtown" },
        { id: "loc-2", name: "Uptown Spa", slug: "uptown" },
        { id: "loc-3", name: "Mall Spa", slug: "mall" },
      ]

      setLocations(mockLocations)
    } catch (error) {
      console.error("Error loading data:", error)
      toast.error("Failed to load package data")
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (pkg: Package) => {
    setSelectedPackage(pkg)
    setShowEditDialog(true)
  }

  const handleDelete = (pkg: Package) => {
    setSelectedPackage(pkg)
    setShowDeleteDialog(true)
  }

  const handleLocationAssignment = (pkg: Package) => {
    setSelectedPackage(pkg)
    setShowLocationDialog(true)
  }

  const openPackageDetails = (pkg: Package) => {
    setSelectedPackage(pkg)
    setShowPackageDetails(true)
  }

  const filteredPackages = packages.filter(
    (pkg) =>
      pkg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pkg.description?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const totalRevenue = revenueData.reduce((sum, item) => sum + item.amount_paid, 0)
  const totalSessions = sessions.length
  const activeSessions = sessions.filter((s) => s.status === "active").length
  const expiringCount = expiringSessions.length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Package Management</h1>
          <p className="text-muted-foreground">Manage treatment packages and client sessions</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Package
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">From package sales</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeSessions}</div>
            <p className="text-xs text-muted-foreground">Out of {totalSessions} total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Packages</CardTitle>
            <PackageIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{packages.length}</div>
            <p className="text-xs text-muted-foreground">Available packages</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expiring Soon</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{expiringCount}</div>
            <p className="text-xs text-muted-foreground">Within 30 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search packages..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
        <Select value={selectedLocation} onValueChange={setSelectedLocation}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Locations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Locations</SelectItem>
            {locations.map((location) => (
              <SelectItem key={location.id} value={location.id}>
                {location.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="packages">Packages</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="expiring">Expiring</TabsTrigger>
        </TabsList>

        {/* Packages Tab */}
        <TabsContent value="packages" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPackages.map((pkg) => (
              <Card key={pkg.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{pkg.name}</CardTitle>
                      <CardDescription className="mt-1">{pkg.description}</CardDescription>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openPackageDetails(pkg)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(pkg)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleLocationAssignment(pkg)}>
                        <Settings className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(pkg)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-2xl font-bold text-green-600">${pkg.total_price}</span>
                      <Badge variant="secondary">{pkg.expires_months} months</Badge>
                    </div>

                    {pkg.treatments && pkg.treatments.length > 0 && (
                      <div>
                        <p className="text-sm font-medium mb-1">Treatments:</p>
                        <div className="space-y-1">
                          {pkg.treatments.map((treatment) => (
                            <div key={treatment.id} className="text-xs text-muted-foreground flex justify-between">
                              <span>{treatment.treatment?.name}</span>
                              <span>×{treatment.quantity}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {pkg.products && pkg.products.length > 0 && (
                      <div>
                        <p className="text-sm font-medium mb-1">Products:</p>
                        <div className="space-y-1">
                          {pkg.products.map((product) => (
                            <div key={product.id} className="text-xs text-muted-foreground flex justify-between">
                              <span>{product.product?.name}</span>
                              <span>×{product.quantity}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-2 border-t">
                      <div className="flex justify-between text-sm">
                        <span>Individual Value:</span>
                        <span>${calculatePackageValue(pkg).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm text-green-600">
                        <span>You Save:</span>
                        <span>
                          ${calculatePackageSavings(pkg).toFixed(2)} ({calculateSavingsPercentage(pkg)}%)
                        </span>
                      </div>
                    </div>

                    {pkg.locations && pkg.locations.length > 0 && (
                      <div>
                        <p className="text-sm font-medium mb-1">Available at:</p>
                        <div className="flex flex-wrap gap-1">
                          {pkg.locations
                            .filter((l) => l.is_active)
                            .map((location) => (
                              <Badge key={location.id} variant="outline" className="text-xs">
                                {location.location?.name}
                              </Badge>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Sessions Tab */}
        <TabsContent value="sessions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Package Sessions</CardTitle>
              <CardDescription>All client package sessions</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Package</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Sessions</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((session) => (
                    <TableRow key={session.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{session.client?.full_name}</p>
                          <p className="text-sm text-muted-foreground">{session.client?.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{session.package?.name}</p>
                          <p className="text-sm text-muted-foreground">${session.total_paid}</p>
                        </div>
                      </TableCell>
                      <TableCell>{session.location?.name}</TableCell>
                      <TableCell>
                        <div className="text-center">
                          <p className="font-medium">{session.sessions_remaining}</p>
                          <p className="text-xs text-muted-foreground">of {session.total_sessions}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            session.status === "active"
                              ? "default"
                              : session.status === "completed"
                                ? "secondary"
                                : session.status === "expired"
                                  ? "destructive"
                                  : "outline"
                          }
                        >
                          {session.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{new Date(session.expires_at).toLocaleDateString()}</p>
                          {isPackageExpiringSoon(session) && (
                            <p className="text-xs text-orange-600">{getDaysUntilExpiration(session)} days left</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Package Performance</CardTitle>
                <CardDescription>Revenue and utilization metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Package</TableHead>
                      <TableHead>Sold</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>Utilization</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {performanceSummary.map((summary) => (
                      <TableRow key={summary.package_id}>
                        <TableCell className="font-medium">{summary.package_name}</TableCell>
                        <TableCell>{summary.total_sold}</TableCell>
                        <TableCell>${summary.total_revenue?.toFixed(2) || "0.00"}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full"
                                style={{ width: `${Math.min(100, summary.utilization_percentage || 0)}%` }}
                              ></div>
                            </div>
                            <span className="text-sm">{summary.utilization_percentage?.toFixed(1) || "0.0"}%</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Revenue</CardTitle>
                <CardDescription>Latest package sales</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-64">
                  <div className="space-y-2">
                    {revenueData.slice(0, 10).map((revenue) => (
                      <div key={revenue.id} className="flex justify-between items-center p-2 border rounded">
                        <div>
                          <p className="font-medium">{revenue.package?.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {revenue.client?.full_name} • {revenue.location?.name}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">${revenue.amount_paid}</p>
                          <p className="text-xs text-muted-foreground">{revenue.sale_date}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Expiring Tab */}
        <TabsContent value="expiring" className="space-y-4">
          {expiringCount > 0 ? (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {expiringCount} package sessions are expiring within the next 30 days. Consider reaching out to these
                clients for renewals.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <AlertDescription>No packages are expiring in the next 30 days.</AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Expiring Package Sessions</CardTitle>
              <CardDescription>Sessions expiring within 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Package</TableHead>
                    <TableHead>Sessions Left</TableHead>
                    <TableHead>Days Until Expiry</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expiringSessions.map((session) => (
                    <TableRow key={session.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{session.client?.full_name}</p>
                          <p className="text-sm text-muted-foreground">{session.client?.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>{session.package?.name}</TableCell>
                      <TableCell>
                        <Badge variant={session.sessions_remaining === 0 ? "destructive" : "secondary"}>
                          {session.sessions_remaining} left
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-orange-600">
                          {getDaysUntilExpiration(session)} days
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="outline" size="sm">
                            Contact
                          </Button>
                          <Button variant="outline" size="sm">
                            Renew
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Package Action Dialogs */}
      <PackageActionDialogs
        showCreateDialog={showCreateDialog}
        onCreateDialogChange={setShowCreateDialog}
        showEditDialog={showEditDialog}
        onEditDialogChange={setShowEditDialog}
        selectedPackage={selectedPackage}
        showDeleteDialog={showDeleteDialog}
        onDeleteDialogChange={setShowDeleteDialog}
        showLocationDialog={showLocationDialog}
        onLocationDialogChange={setShowLocationDialog}
        onSuccess={loadData}
      />

      {/* Package Details Dialog */}
      {selectedPackage && (
        <Dialog open={showPackageDetails} onOpenChange={setShowPackageDetails}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>{selectedPackage.name}</DialogTitle>
              <DialogDescription>Package details and performance metrics</DialogDescription>
            </DialogHeader>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">Package Information</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Price:</span>
                      <span className="font-medium">${selectedPackage.total_price}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Expires:</span>
                      <span>{selectedPackage.expires_months} months</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Individual Value:</span>
                      <span>${calculatePackageValue(selectedPackage).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-green-600">
                      <span>Savings:</span>
                      <span>
                        ${calculatePackageSavings(selectedPackage).toFixed(2)} (
                        {calculateSavingsPercentage(selectedPackage)}%)
                      </span>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Performance</h4>
                  <div className="space-y-2 text-sm">
                    {performanceSummary
                      .filter((p) => p.package_id === selectedPackage.id)
                      .map((perf) => (
                        <div key={perf.package_id}>
                          <div className="flex justify-between">
                            <span>Total Sold:</span>
                            <span>{perf.total_sold}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Revenue:</span>
                            <span>${perf.total_revenue?.toFixed(2) || "0.00"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Utilization:</span>
                            <span>{perf.utilization_percentage?.toFixed(1) || "0.0"}%</span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <h4 className="font-medium mb-2">Description</h4>
                <p className="text-sm text-muted-foreground">
                  {selectedPackage.description || "No description provided"}
                </p>
              </div>

              {selectedPackage.treatments && selectedPackage.treatments.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Included Treatments</h4>
                  <div className="space-y-2">
                    {selectedPackage.treatments.map((treatment) => (
                      <div key={treatment.id} className="flex justify-between items-center p-2 border rounded">
                        <div>
                          <p className="font-medium">{treatment.treatment?.name}</p>
                          <p className="text-sm text-muted-foreground">
                            ${treatment.treatment?.price} • {treatment.treatment?.duration} min
                          </p>
                        </div>
                        <Badge variant="secondary">×{treatment.quantity}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedPackage.products && selectedPackage.products.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Included Products</h4>
                  <div className="space-y-2">
                    {selectedPackage.products.map((product) => (
                      <div key={product.id} className="flex justify-between items-center p-2 border rounded">
                        <div>
                          <p className="font-medium">{product.product?.name}</p>
                          <p className="text-sm text-muted-foreground">${product.product?.price}</p>
                        </div>
                        <Badge variant="secondary">×{product.quantity}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedPackage.locations && selectedPackage.locations.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Available Locations</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedPackage.locations
                      .filter((l) => l.is_active)
                      .map((location) => (
                        <Badge key={location.id} variant="outline">
                          <MapPin className="h-3 w-3 mr-1" />
                          {location.location?.name}
                        </Badge>
                      ))}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPackageDetails(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
