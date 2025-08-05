"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  PackageIcon,
  PlusIcon,
  SearchIcon,
  MoreHorizontal,
  Edit,
  Trash2,
  MapPin,
  Sparkles,
  ShoppingBag,
  TrendingUpIcon,
  AlertTriangleIcon,
  Building,
  DollarSign,
  Calendar,
} from "lucide-react"
import { getPackages, deletePackage } from "@/lib/packages"
import { getActiveLocations } from "@/lib/comprehensive-packages-fixed"
import { getPackagePerformanceSummary } from "@/lib/comprehensive-packages-fixed"
import ComprehensivePackageCreation from "@/components/comprehensive-package-creation"
import { toast } from "@/hooks/use-toast"

interface PackageData {
  id: string
  name: string
  description: string | null
  total_price: number
  expires_months: number
  is_active: boolean
  created_at: string
  updated_at: string
  treatments?: any[]
  products?: any[]
  locations?: any[]
}

interface LocationData {
  id: string
  name: string
  city: string
  state: string
  is_active: boolean
}

export default function AdminPackageManagement() {
  const [packages, setPackages] = useState<PackageData[]>([])
  const [locations, setLocations] = useState<LocationData[]>([])
  const [performance, setPerformance] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedLocation, setSelectedLocation] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")

  // Dialog states
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<PackageData | null>(null)

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      console.log("🔄 Loading admin package data...")

      const [packagesData, locationsData, performanceData] = await Promise.all([
        getPackages({}),
        getActiveLocations(),
        getPackagePerformanceSummary(),
      ])

      setPackages(packagesData)
      setLocations(locationsData)
      setPerformance(performanceData)

      console.log("✅ Admin package data loaded successfully")
    } catch (err) {
      console.error("❌ Error loading admin package data:", err)
      setError(err instanceof Error ? err.message : "Failed to load package data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleCreatePackage = () => {
    setSelectedPackage(null)
    setShowCreateDialog(true)
  }

  const handleEditPackage = (pkg: PackageData) => {
    setSelectedPackage(pkg)
    setShowEditDialog(true)
  }

  const handleDeletePackage = async (packageId: string) => {
    try {
      await deletePackage(packageId)
      toast({
        title: "Success",
        description: "Package deleted successfully",
      })
      await loadData()
    } catch (error) {
      console.error("Error deleting package:", error)
      toast({
        title: "Error",
        description: "Failed to delete package",
        variant: "destructive",
      })
    }
  }

  const handlePackageSuccess = async () => {
    setShowCreateDialog(false)
    setShowEditDialog(false)
    await loadData()
  }

  // Filter packages based on search and filters
  const filteredPackages = packages.filter((pkg) => {
    const matchesSearch =
      !searchTerm ||
      pkg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pkg.description?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesLocation =
      selectedLocation === "all" || pkg.locations?.some((loc: any) => loc.location_id === selectedLocation)

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && pkg.is_active) ||
      (statusFilter === "inactive" && !pkg.is_active)

    return matchesSearch && matchesLocation && matchesStatus
  })

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const getPackageType = (pkg: PackageData) => {
    const hasServices = (pkg.treatments?.length || 0) > 0
    const hasProducts = (pkg.products?.length || 0) > 0

    if (hasServices && hasProducts) return { type: "Complete", color: "purple" }
    if (hasServices) return { type: "Service", color: "blue" }
    if (hasProducts) return { type: "Product", color: "green" }
    return { type: "Empty", color: "gray" }
  }

  const getLocationBadges = (pkg: PackageData) => {
    const packageLocations = pkg.locations || []
    if (packageLocations.length === 0) return null

    return (
      <div className="flex flex-wrap gap-1">
        {packageLocations.slice(0, 3).map((loc: any) => {
          const location = locations.find((l) => l.id === loc.location_id)
          return (
            <Badge key={loc.location_id} variant="outline" className="text-xs">
              <MapPin className="h-2 w-2 mr-1" />
              {location?.name || "Unknown"}
            </Badge>
          )
        })}
        {packageLocations.length > 3 && (
          <Badge variant="outline" className="text-xs">
            +{packageLocations.length - 3} more
          </Badge>
        )}
      </div>
    )
  }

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
            <CardTitle className="text-sm font-medium">Total Packages</CardTitle>
            <PackageIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{packages.length}</div>
            <p className="text-xs text-muted-foreground">{packages.filter((p) => p.is_active).length} active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Locations</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{locations.length}</div>
            <p className="text-xs text-muted-foreground">Active locations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Package Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {packages.length > 0
                ? formatPrice(packages.reduce((sum, p) => sum + p.total_price, 0) / packages.length)
                : "$0"}
            </div>
            <p className="text-xs text-muted-foreground">Across all packages</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Performance</CardTitle>
            <TrendingUpIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{performance.length}</div>
            <p className="text-xs text-muted-foreground">Packages with sales</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="packages" className="space-y-4">
        <TabsList>
          <TabsTrigger value="packages">Package Library</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="packages" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Package Library</CardTitle>
                  <CardDescription>Manage all packages across locations</CardDescription>
                </div>
                <Button onClick={handleCreatePackage}>
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Create Package
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="flex-1">
                  <div className="relative">
                    <SearchIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search packages..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>
                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="All locations" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All locations</SelectItem>
                    {locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.name}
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
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Packages Table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Package</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Locations</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPackages.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          No packages found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPackages.map((pkg) => {
                        const packageType = getPackageType(pkg)
                        const treatmentCount = pkg.treatments?.length || 0
                        const productCount = pkg.products?.length || 0

                        return (
                          <TableRow key={pkg.id}>
                            <TableCell>
                              <div>
                                <div className="font-medium">{pkg.name}</div>
                                {pkg.description && (
                                  <div className="text-sm text-muted-foreground line-clamp-1">{pkg.description}</div>
                                )}
                                <div className="flex items-center gap-2 mt-1">
                                  {treatmentCount > 0 && (
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                      <Sparkles className="h-3 w-3" />
                                      {treatmentCount}
                                    </div>
                                  )}
                                  {productCount > 0 && (
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                      <ShoppingBag className="h-3 w-3" />
                                      {productCount}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={`text-xs ${
                                  packageType.color === "purple"
                                    ? "border-purple-200 text-purple-700 bg-purple-50"
                                    : packageType.color === "blue"
                                      ? "border-blue-200 text-blue-700 bg-blue-50"
                                      : packageType.color === "green"
                                        ? "border-green-200 text-green-700 bg-green-50"
                                        : "border-gray-200 text-gray-700 bg-gray-50"
                                }`}
                              >
                                {packageType.type}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-medium">{formatPrice(pkg.total_price)}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {pkg.expires_months} months
                              </div>
                            </TableCell>
                            <TableCell>{getLocationBadges(pkg)}</TableCell>
                            <TableCell>
                              <Badge variant={pkg.is_active ? "default" : "secondary"}>
                                {pkg.is_active ? "Active" : "Inactive"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleEditPackage(pkg)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleDeletePackage(pkg.id)}
                                    className="text-destructive"
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete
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

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Package Performance</CardTitle>
              <CardDescription>Sales and utilization metrics across all locations</CardDescription>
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
                        <TableHead>Revenue</TableHead>
                        <TableHead>Active Sessions</TableHead>
                        <TableHead>Completion Rate</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {performance.map((perf) => (
                        <TableRow key={perf.package_id}>
                          <TableCell className="font-medium">{perf.package_name}</TableCell>
                          <TableCell>{perf.total_sold}</TableCell>
                          <TableCell>{formatPrice(perf.total_revenue || 0)}</TableCell>
                          <TableCell>{perf.active_sessions}</TableCell>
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

      {/* Create Package Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Package</DialogTitle>
            <DialogDescription>
              Build a comprehensive package with treatments, products, and location availability
            </DialogDescription>
          </DialogHeader>
          <ComprehensivePackageCreation onSuccess={handlePackageSuccess} onCancel={() => setShowCreateDialog(false)} />
        </DialogContent>
      </Dialog>

      {/* Edit Package Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Package</DialogTitle>
            <DialogDescription>Update package details, treatments, products, and locations</DialogDescription>
          </DialogHeader>
          <ComprehensivePackageCreation
            existingPackage={selectedPackage}
            onSuccess={handlePackageSuccess}
            onCancel={() => setShowEditDialog(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
