"use client"

import { useState, useEffect, React } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
  Scissors,
} from "lucide-react"
import PackageActionDialogs from "./package-action-dialogs"
import { Label } from "@/components/ui/label"
import { createClient } from "@/lib/supabase"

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

      // Fetch real data from the comprehensive packages library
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

      // Fetch real locations from Supabase
      const supabase = createClient()
      const { data: locationsData, error: locationsError } = await supabase
        .from("locations")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("name")

      if (locationsError) {
        console.error("Error fetching locations:", locationsError)
        // Fallback to empty array if error
        setLocations([])
      } else {
        setLocations(locationsData || [])
      }
    } catch (error) {
      console.error("Error loading data:", error)
      toast.error("Failed to load package data")

      // Set empty states on error
      setPackages([])
      setSessions([])
      setExpiringSessions([])
      setPerformanceSummary([])
      setRevenueData([])
      setLocations([])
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

  const totalRevenue = revenueData.reduce((sum, item) => sum + (item.amount_paid || 0), 0)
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
            {filteredPackages.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <PackageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <h3 className="text-lg font-medium text-muted-foreground mb-2">No packages found</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {searchTerm ? "Try adjusting your search terms" : "Create your first package to get started"}
                </p>
                {!searchTerm && (
                  <Button onClick={() => setShowCreateDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Package
                  </Button>
                )}
              </div>
            ) : (
              filteredPackages.map((pkg) => (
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
              ))
            )}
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
                  {sessions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        <div className="text-center">
                          <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                          <h3 className="text-lg font-medium text-muted-foreground mb-2">No package sessions found</h3>
                          <p className="text-sm text-muted-foreground">
                            Package sessions will appear here once clients purchase packages
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    sessions.map((session) => (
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
                    ))
                  )}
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
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Package Details: {selectedPackage.name}
              </DialogTitle>
              <DialogDescription>Complete package information and performance metrics</DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Package Overview */}
              <Card>
                <CardHeader>
                  <CardTitle>Package Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Package Name</Label>
                        <p className="text-lg font-semibold">{selectedPackage.name}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Description</Label>
                        <p className="text-sm">{selectedPackage.description || "No description provided"}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant={selectedPackage.is_active ? "default" : "secondary"}>
                              {selectedPackage.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-muted-foreground">Expires After</Label>
                          <p className="text-sm font-medium">{selectedPackage.expires_months} months</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="p-3 border rounded-lg">
                          <div className="text-xl font-bold text-muted-foreground">
                            ${calculatePackageValue(selectedPackage).toFixed(2)}
                          </div>
                          <div className="text-xs text-muted-foreground">Individual Value</div>
                        </div>
                        <div className="p-3 border rounded-lg">
                          <div className="text-xl font-bold text-green-600">
                            ${selectedPackage.total_price.toFixed(2)}
                          </div>
                          <div className="text-xs text-muted-foreground">Package Price</div>
                        </div>
                        <div className="p-3 border rounded-lg">
                          <div className="text-xl font-bold text-blue-600">
                            ${calculatePackageSavings(selectedPackage).toFixed(2)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Savings ({calculateSavingsPercentage(selectedPackage)}%)
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Package Contents */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Treatments */}
                {selectedPackage.treatments && selectedPackage.treatments.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Scissors className="h-5 w-5" />
                        Included Treatments ({selectedPackage.treatments.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {selectedPackage.treatments.map((treatment) => (
                          <div key={treatment.id} className="flex justify-between items-center p-3 border rounded-lg">
                            <div className="flex-1">
                              <div className="font-medium">{treatment.treatment?.name}</div>
                              <div className="text-sm text-muted-foreground">
                                ${treatment.treatment?.base_price} • {treatment.treatment?.duration} minutes
                              </div>
                            </div>
                            <div className="text-right">
                              <Badge variant="secondary" className="mb-1">
                                ×{treatment.quantity}
                              </Badge>
                              <div className="text-sm font-medium">
                                ${((treatment.treatment?.base_price || 0) * treatment.quantity).toFixed(2)}
                              </div>
                            </div>
                          </div>
                        ))}
                        <div className="pt-2 border-t">
                          <div className="flex justify-between text-sm font-medium">
                            <span>Treatments Total:</span>
                            <span>
                              $
                              {selectedPackage.treatments
                                .reduce((sum, t) => sum + (t.treatment?.base_price || 0) * t.quantity, 0)
                                .toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Products */}
                {selectedPackage.products && selectedPackage.products.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <PackageIcon className="h-5 w-5" />
                        Included Products ({selectedPackage.products.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {selectedPackage.products.map((product) => (
                          <div key={product.id} className="flex justify-between items-center p-3 border rounded-lg">
                            <div className="flex-1">
                              <div className="font-medium">{product.product?.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {product.product?.brand} • {product.product?.size_volume}
                              </div>
                            </div>
                            <div className="text-right">
                              <Badge variant="secondary" className="mb-1">
                                ×{product.quantity}
                              </Badge>
                              <div className="text-sm font-medium">
                                ${((product.product?.base_retail_price || 0) * product.quantity).toFixed(2)}
                              </div>
                            </div>
                          </div>
                        ))}
                        <div className="pt-2 border-t">
                          <div className="flex justify-between text-sm font-medium">
                            <span>Products Total:</span>
                            <span>
                              $
                              {selectedPackage.products
                                .reduce((sum, p) => sum + (p.product?.base_retail_price || 0) * p.quantity, 0)
                                .toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Location Availability */}
              {selectedPackage.locations && selectedPackage.locations.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="h-5 w-5" />
                      Location Availability
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {selectedPackage.locations.map((location) => (
                        <div
                          key={location.id}
                          className={`p-3 border rounded-lg flex items-center justify-between ${
                            location.is_active ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-200"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            <span className="font-medium">{location.location?.name}</span>
                          </div>
                          <Badge variant={location.is_active ? "default" : "secondary"}>
                            {location.is_active ? "Available" : "Not Available"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 p-3 bg-muted rounded-lg">
                      <div className="text-sm">
                        <span className="font-medium">Available at:</span>{" "}
                        {selectedPackage.locations.filter((l) => l.is_active).length} of{" "}
                        {selectedPackage.locations.length} locations
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Performance Metrics */}
              <Card>
                <CardHeader>
                  <CardTitle>Performance Metrics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {performanceSummary
                      .filter((p) => p.package_id === selectedPackage.id)
                      .map((perf) => (
                        <React.Fragment key={perf.package_id}>
                          <div className="text-center p-3 border rounded-lg">
                            <div className="text-2xl font-bold">{perf.total_sold || 0}</div>
                            <div className="text-sm text-muted-foreground">Total Sold</div>
                          </div>
                          <div className="text-center p-3 border rounded-lg">
                            <div className="text-2xl font-bold text-green-600">
                              ${perf.total_revenue?.toFixed(2) || "0.00"}
                            </div>
                            <div className="text-sm text-muted-foreground">Total Revenue</div>
                          </div>
                          <div className="text-center p-3 border rounded-lg">
                            <div className="text-2xl font-bold text-blue-600">
                              {perf.utilization_percentage?.toFixed(1) || "0.0"}%
                            </div>
                            <div className="text-sm text-muted-foreground">Utilization Rate</div>
                          </div>
                          <div className="text-center p-3 border rounded-lg">
                            <div className="text-2xl font-bold text-purple-600">
                              ${perf.average_session_value?.toFixed(2) || "0.00"}
                            </div>
                            <div className="text-sm text-muted-foreground">Avg Session Value</div>
                          </div>
                        </React.Fragment>
                      ))}
                    {performanceSummary.filter((p) => p.package_id === selectedPackage.id).length === 0 && (
                      <div className="col-span-4 text-center py-8 text-muted-foreground">
                        <PackageIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>No performance data available yet</p>
                        <p className="text-sm">Data will appear once the package is sold</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Package Sessions */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Package Sessions</CardTitle>
                  <CardDescription>Latest client sessions using this package</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {sessions
                      .filter((session) => session.package_id === selectedPackage.id)
                      .slice(0, 5)
                      .map((session) => (
                        <div key={session.id} className="flex justify-between items-center p-3 border rounded-lg">
                          <div>
                            <div className="font-medium">{session.client?.full_name}</div>
                            <div className="text-sm text-muted-foreground">
                              {session.location?.name} • {new Date(session.created_at).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium">${session.total_paid}</div>
                            <div className="text-sm text-muted-foreground">
                              {session.sessions_remaining} of {session.total_sessions} left
                            </div>
                          </div>
                        </div>
                      ))}
                    {sessions.filter((session) => session.package_id === selectedPackage.id).length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>No sessions found</p>
                        <p className="text-sm">Sessions will appear once clients purchase this package</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPackageDetails(false)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  setShowPackageDetails(false)
                  handleEdit(selectedPackage)
                }}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Package
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
