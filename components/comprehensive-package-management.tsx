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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useToast } from "@/components/ui/use-toast"
import { createClient } from "@/lib/supabase"
import {
  type PackageType,
  type CreatePackageData,
  type UpdatePackageData,
  getPackages,
  inspectDatabase,
  createSamplePackage,
  createPackage,
  updatePackage,
  deletePackage,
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
  const [error, setError] = useState<string | null>(null)
  const [hasData, setHasData] = useState(false)
  const { toast: uiToast } = useToast()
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

    // Set up real-time subscriptions for live updates
    const supabase = createClient()

    const subscription = supabase
      .channel('packages-changes')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'packages' },
        (payload) => {
          console.log('🔄 Real-time package change:', payload)
          // Refresh packages data when changes occur
          fetchPackages()
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'package_treatments' },
        (payload) => {
          console.log('🔄 Real-time package treatment change:', payload)
          // Refresh packages data when package treatments change
          fetchPackages()
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'package_locations' },
        (payload) => {
          console.log('🔄 Real-time package location change:', payload)
          // Refresh packages data when package locations change
          fetchPackages()
        }
      )
      .subscribe()

    // Cleanup subscription on unmount
    return () => {
      supabase.removeChannel(subscription)
    }
  }, [])

  useEffect(() => {
    filterPackages()
  }, [packages, searchTerm, statusFilter, locationFilter])

  // Listen for external package creation requests (from main "Add Package" button)
  useEffect(() => {
    const handleOpenCreateDialog = () => {
      setShowCreateDialog(true)
    }

    window.addEventListener('openPackageCreateDialog', handleOpenCreateDialog)

    return () => {
      window.removeEventListener('openPackageCreateDialog', handleOpenCreateDialog)
    }
  }, [])

  const fetchPackages = async () => {
    try {
      setIsLoading(true)
      setError(null)
      console.log("Fetching packages...")

      const packagesResponse = await getPackages()

      console.log("Raw packages response:", packagesResponse)

      if (packagesResponse.error) {
        const errorMessage = packagesResponse.error?.message || "Failed to load packages from database"
        console.error("Error fetching packages:", packagesResponse.error)
        setError(errorMessage)
        uiToast({
          variant: "destructive",
          title: "Error Loading Packages",
          description: errorMessage,
        })
        return
      }

      const packagesData = packagesResponse.data || []
      console.log("Packages fetched successfully:", packagesData.length)

      // Calculate stats directly from the packages data
      const totalPackages = packagesData.length
      const activePackages = packagesData.filter(pkg => pkg?.is_active === true).length
      const inactivePackages = totalPackages - activePackages
      const totalValue = packagesData.reduce((sum, pkg) => {
        const price = typeof pkg?.total_price === 'number' ? pkg.total_price : 0
        return sum + price
      }, 0)
      const averagePrice = totalPackages > 0 ? totalValue / totalPackages : 0

      const transformedStats = {
        total: totalPackages || 0,
        active: activePackages || 0,
        inactive: inactivePackages || 0,
        averagePrice: isNaN(averagePrice) ? 0 : averagePrice,
        totalValue: isNaN(totalValue) ? 0 : totalValue,
      }

      console.log("Stats calculated from packages data:", transformedStats)

      setPackages(packagesData)
      setStats(transformedStats)
      setHasData(packagesData.length > 0)
      setError(null)

      if (packagesData.length === 0) {
        uiToast({
          title: "No Packages Found",
          description: "No packages are currently configured in the system.",
        })
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred"
      console.error("Error fetching packages:", error)
      setError(errorMessage)
      uiToast({
        variant: "destructive",
        title: "Unexpected Error",
        description: errorMessage,
      })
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

  // Handle package creation with optimistic updates
  const handleCreatePackage = async (packageData: CreatePackageData) => {
    try {
      console.log("🔄 Creating package:", packageData)

      // Optimistic update - add temporary package to the list
      const tempId = `temp-${Date.now()}`
      const optimisticPackage: PackageType = {
        id: tempId,
        name: packageData.name,
        description: packageData.description || null,
        total_price: packageData.total_price,
        expires_months: packageData.expires_months,
        is_active: packageData.is_active !== false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        package_treatments: [],
        package_locations: [],
      }

      setPackages(prev => [optimisticPackage, ...prev])

      // Create package in database
      const { data, error } = await createPackage(packageData)

      if (error) {
        // Revert optimistic update on error
        setPackages(prev => prev.filter(p => p.id !== tempId))
        throw error
      }

      // Replace optimistic package with real data
      if (data) {
        setPackages(prev => prev.map(p => p.id === tempId ? data : p))
        uiToast({
          title: "Success",
          description: "Package created successfully",
        })
      }

      return { success: true, data }
    } catch (error) {
      const errorMessage = error?.message || "Failed to create package"
      console.error("❌ Error creating package:", error)
      uiToast({
        variant: "destructive",
        title: "Error Creating Package",
        description: errorMessage,
      })
      return { success: false, error: errorMessage }
    }
  }

  // Handle package update with optimistic updates
  const handleUpdatePackage = async (id: string, updates: UpdatePackageData) => {
    try {
      console.log("🔄 Updating package:", id, updates)

      // Find the original package for potential rollback
      const originalPackage = packages.find(p => p.id === id)
      if (!originalPackage) {
        throw new Error("Package not found")
      }

      // Optimistic update
      const optimisticPackage = { ...originalPackage, ...updates }
      setPackages(prev => prev.map(p => p.id === id ? optimisticPackage : p))

      // Update package in database
      const { data, error } = await updatePackage(id, updates)

      if (error) {
        // Revert optimistic update on error
        setPackages(prev => prev.map(p => p.id === id ? originalPackage : p))
        throw error
      }

      // Update with real data from database
      if (data) {
        setPackages(prev => prev.map(p => p.id === id ? data : p))
        uiToast({
          title: "Success",
          description: "Package updated successfully",
        })
      }

      return { success: true, data }
    } catch (error) {
      const errorMessage = error?.message || "Failed to update package"
      console.error("❌ Error updating package:", error)
      uiToast({
        variant: "destructive",
        title: "Error Updating Package",
        description: errorMessage,
      })
      return { success: false, error: errorMessage }
    }
  }

  // Handle package deletion with optimistic updates
  const handleDeletePackage = async (id: string) => {
    try {
      console.log("🔄 Deleting package:", id)

      // Find the original package for potential rollback
      const originalPackage = packages.find(p => p.id === id)
      if (!originalPackage) {
        throw new Error("Package not found")
      }

      // Optimistic update - remove from list
      setPackages(prev => prev.filter(p => p.id !== id))

      // Delete package in database (hard delete)
      const { data, error } = await deletePackage(id)

      if (error) {
        // Revert optimistic update on error - add package back
        setPackages(prev => [originalPackage, ...prev])
        throw error
      }

      // Package successfully deleted
      uiToast({
        title: "Package Deleted",
        description: "Package has been permanently removed from the system",
      })

      return { success: true, data }
    } catch (error) {
      const errorMessage = error?.message || "Failed to delete package"
      console.error("❌ Error deleting package:", error)
      uiToast({
        variant: "destructive",
        title: "Error Deleting Package",
        description: errorMessage,
      })
      return { success: false, error: errorMessage }
    }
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
    // Handle NaN, null, undefined, or invalid numbers
    const validPrice = typeof price === 'number' && !isNaN(price) ? price : 0
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(validPrice)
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
      (packages || []).flatMap(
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

  // Error state display
  if (error && !hasData) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold">Package Management</h2>
            <p className="text-muted-foreground">Create and manage treatment and product packages</p>
          </div>
          <Button variant="outline" onClick={fetchPackages} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Retry
          </Button>
        </div>

        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error Loading Packages</AlertTitle>
          <AlertDescription>
            {error}
            <br />
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={fetchPackages}
            >
              Try Again
            </Button>
          </AlertDescription>
        </Alert>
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

      {/* Warning alert for partial errors */}
      {error && hasData && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Warning</AlertTitle>
          <AlertDescription>
            Some data may not be up to date: {error}
            <Button
              variant="outline"
              size="sm"
              className="ml-2"
              onClick={fetchPackages}
            >
              Refresh Data
            </Button>
          </AlertDescription>
        </Alert>
      )}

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
                            {(packages || []).length === 0 ? (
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
              {(packages || []).length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-4">Raw Package Data (First 3)</h3>
                  <div className="bg-muted p-4 rounded-lg overflow-auto">
                    <pre className="text-xs">{JSON.stringify((packages || []).slice(0, 3), null, 2)}</pre>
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
        onCreatePackage={handleCreatePackage}
        onUpdatePackage={handleUpdatePackage}
        onDeletePackage={handleDeletePackage}
        onSuccess={fetchPackages}
      />
    </div>
  )
}
