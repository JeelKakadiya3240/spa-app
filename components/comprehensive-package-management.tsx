"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  MapPin,
  Package,
  DollarSign,
  Calendar,
  Activity,
  RefreshCw,
  Eye,
  Settings,
  TestTube,
  Database,
  Zap,
  CheckCircle,
  AlertTriangle,
  Loader2,
} from "lucide-react"
import { toast } from "sonner"
import {
  type PackageType,
  getPackages,
  getPackageStats,
  inspectDatabase,
  createSamplePackage,
  calculatePackageValue,
} from "@/lib/comprehensive-packages"
import PackageActionDialogs from "@/components/package-action-dialogs"

export default function ComprehensivePackageManagement() {
  const [packages, setPackages] = useState<PackageType[]>([])
  const [filteredPackages, setFilteredPackages] = useState<PackageType[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [locationFilter, setLocationFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<PackageType | null>(null)

  // Dialog states
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showLocationDialog, setShowLocationDialog] = useState(false)

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    averagePrice: 0,
    totalValue: 0,
  })

  // Tester states
  const [dbStats, setDbStats] = useState({
    packages: 0,
    treatments: 0,
    products: 0,
    locations: 0,
    packageTreatments: 0,
    packageProducts: 0,
    packageLocations: 0,
  })
  const [isInspecting, setIsInspecting] = useState(false)
  const [isCreatingSample, setIsCreatingSample] = useState(false)

  useEffect(() => {
    fetchPackages()
  }, [])

  useEffect(() => {
    filterPackages()
  }, [packages, searchTerm, statusFilter, locationFilter])

  const fetchPackages = async () => {
    try {
      setIsLoading(true)
      console.log("Fetching packages...")

      const [packagesData, statsData] = await Promise.all([getPackages(), getPackageStats()])

      console.log("Packages fetched:", packagesData.length)
      setPackages(packagesData)
      setStats(statsData)
    } catch (error) {
      console.error("Error fetching packages:", error)
      toast.error("Failed to load packages")
    } finally {
      setIsLoading(false)
    }
  }

  const refreshData = async () => {
    setIsRefreshing(true)
    await fetchPackages()
    setIsRefreshing(false)
    toast.success("Data refreshed successfully")
  }

  const filterPackages = () => {
    let filtered = packages

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (pkg) =>
          pkg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          pkg.description?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((pkg) => {
        switch (statusFilter) {
          case "active":
            return pkg.is_active
          case "inactive":
            return !pkg.is_active
          default:
            return true
        }
      })
    }

    // Location filter
    if (locationFilter !== "all") {
      filtered = filtered.filter((pkg) =>
        pkg.locations?.some((loc) => loc.location_id === locationFilter && loc.is_active),
      )
    }

    setFilteredPackages(filtered)
  }

  const handleEdit = (pkg: PackageType) => {
    setSelectedPackage(pkg)
    setShowEditDialog(true)
  }

  const handleDelete = (pkg: PackageType) => {
    setSelectedPackage(pkg)
    setShowDeleteDialog(true)
  }

  const handleLocationSettings = (pkg: PackageType) => {
    setSelectedPackage(pkg)
    setShowLocationDialog(true)
  }

  const handleView = (pkg: PackageType) => {
    setSelectedPackage(pkg)
    // Could add a view dialog here
    console.log("Viewing package:", pkg)
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const getPackageStatus = (pkg: PackageType) => {
    if (!pkg.is_active) return { label: "Inactive", variant: "secondary" as const }
    return { label: "Active", variant: "default" as const }
  }

  const getSavingsInfo = (pkg: PackageType) => {
    const individualValue = calculatePackageValue(pkg)
    const savings = individualValue - pkg.total_price
    const percentage = individualValue > 0 ? (savings / individualValue) * 100 : 0

    return {
      individualValue,
      savings: Math.max(0, savings),
      percentage: Math.max(0, percentage),
    }
  }

  // Tester functions
  const handleInspectDatabase = async () => {
    setIsInspecting(true)
    try {
      const stats = await inspectDatabase()
      setDbStats(stats)
      console.log("Database inspection results:", stats)
      toast.success("Database inspection completed")
    } catch (error) {
      console.error("Error inspecting database:", error)
      toast.error("Failed to inspect database")
    } finally {
      setIsInspecting(false)
    }
  }

  const handleCreateSample = async () => {
    setIsCreatingSample(true)
    try {
      const samplePackage = await createSamplePackage()
      console.log("Sample package created:", samplePackage)
      toast.success("Sample package created successfully")
      await fetchPackages() // Refresh the list
    } catch (error) {
      console.error("Error creating sample package:", error)
      toast.error("Failed to create sample package")
    } finally {
      setIsCreatingSample(false)
    }
  }

  // Get unique locations for filter
  const availableLocations = Array.from(
    new Set(
      packages.flatMap(
        (pkg) =>
          pkg.locations
            ?.filter((loc) => loc.is_active)
            .map((loc) => ({
              id: loc.location_id,
              name: loc.location?.name || "Unknown Location",
            })) || [],
      ),
    ),
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading packages...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Package Management</h2>
          <p className="text-muted-foreground">Create and manage treatment and product packages</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={refreshData} disabled={isRefreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Package
          </Button>
        </div>
      </div>

      <Tabs defaultValue="packages" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="packages" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Packages
          </TabsTrigger>
          <TabsTrigger value="tester" className="flex items-center gap-2">
            <TestTube className="h-4 w-4" />
            Tester
          </TabsTrigger>
        </TabsList>

        <TabsContent value="packages" className="space-y-6">
          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Packages</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.active} active, {stats.inactive} inactive
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Packages</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.active}</div>
                <p className="text-xs text-muted-foreground">Currently available</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average Price</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatPrice(stats.averagePrice)}</div>
                <p className="text-xs text-muted-foreground">Per package</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Value</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatPrice(stats.totalValue)}</div>
                <p className="text-xs text-muted-foreground">All packages combined</p>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-4">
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
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={locationFilter} onValueChange={setLocationFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="All Locations" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Locations</SelectItem>
                    {availableLocations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Packages Table */}
          <Card>
            <CardHeader>
              <CardTitle>Packages ({filteredPackages.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Package</TableHead>
                      <TableHead>Contents</TableHead>
                      <TableHead>Price & Savings</TableHead>
                      <TableHead>Locations</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-[70px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPackages.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <div className="text-muted-foreground">
                            {packages.length === 0 ? (
                              <div>
                                <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                                <p className="text-lg font-medium">No packages found</p>
                                <p className="text-sm">Create your first package to get started</p>
                              </div>
                            ) : (
                              "No packages match your current filters"
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPackages.map((pkg) => {
                        const status = getPackageStatus(pkg)
                        const savings = getSavingsInfo(pkg)

                        return (
                          <TableRow key={pkg.id}>
                            <TableCell>
                              <div>
                                <div className="font-medium">{pkg.name}</div>
                                {pkg.description && (
                                  <div className="text-sm text-muted-foreground line-clamp-1">{pkg.description}</div>
                                )}
                                <div className="text-xs text-muted-foreground mt-1">
                                  Created {formatDate(pkg.created_at)}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                {pkg.treatments && pkg.treatments.length > 0 && (
                                  <div className="flex items-center gap-1">
                                    <Badge variant="outline" className="text-xs">
                                      {pkg.treatments.length} treatment{pkg.treatments.length !== 1 ? "s" : ""}
                                    </Badge>
                                  </div>
                                )}
                                {pkg.products && pkg.products.length > 0 && (
                                  <div className="flex items-center gap-1">
                                    <Badge variant="secondary" className="text-xs">
                                      {pkg.products.length} product{pkg.products.length !== 1 ? "s" : ""}
                                    </Badge>
                                  </div>
                                )}
                                {(!pkg.treatments || pkg.treatments.length === 0) &&
                                  (!pkg.products || pkg.products.length === 0) && (
                                    <span className="text-xs text-muted-foreground">No contents</span>
                                  )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium">{formatPrice(pkg.total_price)}</div>
                                {savings.savings > 0 && (
                                  <div className="text-xs text-green-600">
                                    Save {formatPrice(savings.savings)} ({savings.percentage.toFixed(0)}% off)
                                  </div>
                                )}
                                {savings.individualValue > 0 && (
                                  <div className="text-xs text-muted-foreground">
                                    Value: {formatPrice(savings.individualValue)}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {pkg.locations
                                  ?.filter((loc) => loc.is_active)
                                  .map((location) => (
                                    <Badge key={location.id} variant="outline" className="text-xs">
                                      <MapPin className="h-3 w-3 mr-1" />
                                      {location.location?.name || "Unknown"}
                                    </Badge>
                                  )) || <span className="text-xs text-muted-foreground">No locations</span>}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-muted-foreground" />
                                <span className="text-sm">{pkg.expires_months} months</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={status.variant}>{status.label}</Badge>
                            </TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleView(pkg)}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleEdit(pkg)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit Package
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleLocationSettings(pkg)}>
                                    <Settings className="mr-2 h-4 w-4" />
                                    Location Settings
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleDelete(pkg)} className="text-destructive">
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Package
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tester" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TestTube className="h-5 w-5" />
                Package System Tester
              </CardTitle>
              <p className="text-sm text-muted-foreground">Debug and test the package management system</p>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Quick Actions */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Button
                  onClick={handleInspectDatabase}
                  disabled={isInspecting}
                  variant="outline"
                  className="h-20 flex-col gap-2 bg-transparent"
                >
                  {isInspecting ? <Loader2 className="h-6 w-6 animate-spin" /> : <Database className="h-6 w-6" />}
                  <span>Inspect Database</span>
                </Button>

                <Button
                  onClick={handleCreateSample}
                  disabled={isCreatingSample}
                  variant="outline"
                  className="h-20 flex-col gap-2 bg-transparent"
                >
                  {isCreatingSample ? <Loader2 className="h-6 w-6 animate-spin" /> : <Zap className="h-6 w-6" />}
                  <span>Create Sample Package</span>
                </Button>

                <Button
                  onClick={refreshData}
                  disabled={isRefreshing}
                  variant="outline"
                  className="h-20 flex-col gap-2 bg-transparent"
                >
                  {isRefreshing ? <Loader2 className="h-6 w-6 animate-spin" /> : <RefreshCw className="h-6 w-6" />}
                  <span>Refresh Data</span>
                </Button>
              </div>

              {/* Database Stats */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Database Statistics</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold">{dbStats.packages}</div>
                      <div className="text-sm text-muted-foreground">Packages</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold">{dbStats.treatments}</div>
                      <div className="text-sm text-muted-foreground">Treatments</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold">{dbStats.products}</div>
                      <div className="text-sm text-muted-foreground">Products</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold">{dbStats.locations}</div>
                      <div className="text-sm text-muted-foreground">Locations</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold">{dbStats.packageTreatments}</div>
                      <div className="text-sm text-muted-foreground">Package Treatments</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold">{dbStats.packageProducts}</div>
                      <div className="text-sm text-muted-foreground">Package Products</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold">{dbStats.packageLocations}</div>
                      <div className="text-sm text-muted-foreground">Package Locations</div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* System Status */}
              <div>
                <h3 className="text-lg font-semibold mb-4">System Status</h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {dbStats.packages > 0 ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    )}
                    <span className="text-sm">
                      Packages table: {dbStats.packages > 0 ? "Has data" : "Empty or missing"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {dbStats.treatments > 0 ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    )}
                    <span className="text-sm">
                      Treatments table: {dbStats.treatments > 0 ? "Has data" : "Empty or missing"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {dbStats.products > 0 ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    )}
                    <span className="text-sm">
                      Products table: {dbStats.products > 0 ? "Has data" : "Empty or missing"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {dbStats.locations > 0 ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    )}
                    <span className="text-sm">
                      Locations table: {dbStats.locations > 0 ? "Has data" : "Empty or missing"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Raw Package Data */}
              {packages.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-4">Raw Package Data (First 3)</h3>
                  <div className="bg-muted p-4 rounded-lg overflow-auto">
                    <pre className="text-xs">{JSON.stringify(packages.slice(0, 3), null, 2)}</pre>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Action Dialogs */}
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
        onSuccess={fetchPackages}
      />
    </div>
  )
}
