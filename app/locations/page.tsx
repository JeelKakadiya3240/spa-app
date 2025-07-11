"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { DashboardLayout } from "@/components/dashboard-layout"
import { LocationStaffDialog } from "@/components/location-staff-dialog"
import { CreateLocationForm } from "@/components/create-location-form"
import { EditLocationForm } from "@/components/edit-location-form"
import { InventoryDashboard } from "@/components/products/inventory-dashboard"
import {
  MapPin,
  Users,
  Phone,
  Mail,
  Plus,
  Search,
  Eye,
  Edit,
  Building2,
  Calendar,
  DollarSign,
  TrendingUp,
  Settings,
} from "lucide-react"
import { createClient } from "@/lib/supabase"
import { toast } from "sonner"

interface Location {
  id: string
  name: string
  slug: string
  address?: string
  city: string
  state: string
  zip_code?: string
  phone?: string
  email?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface LocationStats {
  staff_count: number
  active_appointments: number
  monthly_revenue: number
  client_count: number
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [locationStats, setLocationStats] = useState<Record<string, LocationStats>>({})
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [showStaffDialog, setShowStaffDialog] = useState(false)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showLocationDetails, setShowLocationDetails] = useState(false)
  const [activeTab, setActiveTab] = useState("all")

  useEffect(() => {
    loadLocations()
  }, [])

  const loadLocations = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { data: locationsData, error } = await supabase.from("locations").select("*").order("name")

      if (error) {
        console.error("Error loading locations:", error)
        toast.error("Failed to load locations")
        return
      }

      setLocations(locationsData || [])

      // Load stats for each location
      const stats: Record<string, LocationStats> = {}
      for (const location of locationsData || []) {
        stats[location.id] = await loadLocationStats(location.id)
      }
      setLocationStats(stats)
    } catch (error) {
      console.error("Error loading locations:", error)
      toast.error("Failed to load locations")
    } finally {
      setLoading(false)
    }
  }

  const loadLocationStats = async (locationId: string): Promise<LocationStats> => {
    try {
      const supabase = createClient()

      // Get staff count
      const { data: staffData } = await supabase
        .from("user_location_assignments")
        .select("id")
        .eq("location_id", locationId)
        .eq("is_active", true)

      // Get active appointments (mock data for now)
      const activeAppointments = Math.floor(Math.random() * 20) + 5

      // Get monthly revenue (mock data for now)
      const monthlyRevenue = Math.floor(Math.random() * 50000) + 10000

      // Get client count (mock data for now)
      const clientCount = Math.floor(Math.random() * 200) + 50

      return {
        staff_count: staffData?.length || 0,
        active_appointments: activeAppointments,
        monthly_revenue: monthlyRevenue,
        client_count: clientCount,
      }
    } catch (error) {
      console.error("Error loading location stats:", error)
      return {
        staff_count: 0,
        active_appointments: 0,
        monthly_revenue: 0,
        client_count: 0,
      }
    }
  }

  const handleLocationCreated = () => {
    setShowCreateDialog(false)
    loadLocations()
    toast.success("Location created successfully")
  }

  const handleLocationUpdated = () => {
    setShowEditDialog(false)
    setSelectedLocation(null)
    loadLocations()
    toast.success("Location updated successfully")
  }

  const handleStaffManagement = (location: Location) => {
    setSelectedLocation(location)
    setShowStaffDialog(true)
  }

  const handleEditLocation = (location: Location) => {
    setSelectedLocation(location)
    setShowEditDialog(true)
  }

  const handleViewLocation = (location: Location) => {
    setSelectedLocation(location)
    setShowLocationDetails(true)
  }

  const handleStockAdjustment = async (inventoryId: string, adjustment: number, type: string, notes?: string) => {
    try {
      const response = await fetch("/api/products/inventory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inventory_id: inventoryId,
          adjustment_type: type,
          quantity: adjustment,
          reason: type,
          notes,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to adjust stock")
      }

      toast.success("Stock adjusted successfully")
    } catch (error) {
      console.error("Error adjusting stock:", error)
      toast.error("Failed to adjust stock")
    }
  }

  const filteredLocations = locations.filter((location) => {
    const matchesSearch =
      location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.state.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesTab =
      activeTab === "all" ||
      (activeTab === "active" && location.is_active) ||
      (activeTab === "inactive" && !location.is_active)

    return matchesSearch && matchesTab
  })

  const activeLocations = locations.filter((l) => l.is_active)
  const inactiveLocations = locations.filter((l) => !l.is_active)

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <Skeleton className="h-8 w-48 mb-2" />
              <Skeleton className="h-4 w-64" />
            </div>
            <Skeleton className="h-10 w-32" />
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-4 w-24" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <div className="flex gap-2">
                      <Skeleton className="h-8 w-20" />
                      <Skeleton className="h-8 w-20" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Locations</h1>
            <p className="text-muted-foreground">Manage your spa locations and staff assignments</p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Location
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Location</DialogTitle>
                <DialogDescription>Add a new spa location to your network</DialogDescription>
              </DialogHeader>
              <CreateLocationForm onSuccess={handleLocationCreated} onCancel={() => setShowCreateDialog(false)} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Overview */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Locations</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{locations.length}</div>
              <p className="text-xs text-muted-foreground">
                {activeLocations.length} active, {inactiveLocations.length} inactive
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Object.values(locationStats).reduce((sum, stats) => sum + stats.staff_count, 0)}
              </div>
              <p className="text-xs text-muted-foreground">Across all locations</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Appointments</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Object.values(locationStats).reduce((sum, stats) => sum + stats.active_appointments, 0)}
              </div>
              <p className="text-xs text-muted-foreground">This month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                $
                {Object.values(locationStats)
                  .reduce((sum, stats) => sum + stats.monthly_revenue, 0)
                  .toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                <TrendingUp className="inline h-3 w-3 mr-1" />
                +12% from last month
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="flex items-center space-x-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search locations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="all">All ({locations.length})</TabsTrigger>
              <TabsTrigger value="active">Active ({activeLocations.length})</TabsTrigger>
              <TabsTrigger value="inactive">Inactive ({inactiveLocations.length})</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Locations Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredLocations.map((location) => {
            const stats = locationStats[location.id] || {
              staff_count: 0,
              active_appointments: 0,
              monthly_revenue: 0,
              client_count: 0,
            }

            return (
              <Card key={location.id} className={!location.is_active ? "opacity-60" : ""}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <MapPin className="h-5 w-5" />
                        {location.name}
                      </CardTitle>
                      <CardDescription>
                        {location.city}, {location.state}
                      </CardDescription>
                    </div>
                    <Badge variant={location.is_active ? "default" : "secondary"}>
                      {location.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Location Details */}
                  <div className="space-y-2 text-sm">
                    {location.address && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        {location.address}
                      </div>
                    )}
                    {location.phone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-4 w-4" />
                        {location.phone}
                      </div>
                    )}
                    {location.email && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-4 w-4" />
                        {location.email}
                      </div>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{stats.staff_count}</div>
                      <div className="text-xs text-muted-foreground">Staff</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{stats.client_count}</div>
                      <div className="text-xs text-muted-foreground">Clients</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{stats.active_appointments}</div>
                      <div className="text-xs text-muted-foreground">Appointments</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">
                        ${(stats.monthly_revenue / 1000).toFixed(0)}k
                      </div>
                      <div className="text-xs text-muted-foreground">Revenue</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleStaffManagement(location)}
                      className="flex-1"
                    >
                      <Users className="mr-2 h-4 w-4" />
                      Staff
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleEditLocation(location)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleViewLocation(location)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {filteredLocations.length === 0 && (
          <div className="text-center py-12">
            <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No locations found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? "No locations match your search criteria." : "Get started by creating your first location."}
            </p>
            {!searchTerm && (
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Location
              </Button>
            )}
          </div>
        )}

        {/* Location Details Dialog */}
        {selectedLocation && (
          <Dialog open={showLocationDetails} onOpenChange={setShowLocationDetails}>
            <DialogContent className="max-w-6xl max-h-[90vh]">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  {selectedLocation.name} - Management
                </DialogTitle>
                <DialogDescription>
                  Manage all aspects of {selectedLocation.name} in {selectedLocation.city}, {selectedLocation.state}
                </DialogDescription>
              </DialogHeader>

              <Tabs defaultValue="overview" className="flex-1">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="staff">Staff</TabsTrigger>
                  <TabsTrigger value="inventory">Inventory</TabsTrigger>
                  <TabsTrigger value="settings">Settings</TabsTrigger>
                </TabsList>

                <div className="mt-4 max-h-[600px] overflow-y-auto">
                  <TabsContent value="overview" className="mt-0">
                    <div className="grid gap-6 md:grid-cols-2">
                      <Card>
                        <CardHeader>
                          <CardTitle>Location Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="font-medium">Name:</span>
                              <p className="text-muted-foreground">{selectedLocation.name}</p>
                            </div>
                            <div>
                              <span className="font-medium">Status:</span>
                              <p>
                                <Badge variant={selectedLocation.is_active ? "default" : "secondary"}>
                                  {selectedLocation.is_active ? "Active" : "Inactive"}
                                </Badge>
                              </p>
                            </div>
                            <div>
                              <span className="font-medium">City:</span>
                              <p className="text-muted-foreground">{selectedLocation.city}</p>
                            </div>
                            <div>
                              <span className="font-medium">State:</span>
                              <p className="text-muted-foreground">{selectedLocation.state}</p>
                            </div>
                            {selectedLocation.address && (
                              <div className="col-span-2">
                                <span className="font-medium">Address:</span>
                                <p className="text-muted-foreground">{selectedLocation.address}</p>
                              </div>
                            )}
                            {selectedLocation.phone && (
                              <div>
                                <span className="font-medium">Phone:</span>
                                <p className="text-muted-foreground">{selectedLocation.phone}</p>
                              </div>
                            )}
                            {selectedLocation.email && (
                              <div>
                                <span className="font-medium">Email:</span>
                                <p className="text-muted-foreground">{selectedLocation.email}</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>Performance Stats</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 gap-4">
                            {Object.entries(locationStats[selectedLocation.id] || {}).map(([key, value]) => (
                              <div key={key} className="text-center p-3 border rounded-lg">
                                <div className="text-2xl font-bold text-primary">
                                  {key === "monthly_revenue" ? `$${(value / 1000).toFixed(0)}k` : value}
                                </div>
                                <div className="text-xs text-muted-foreground capitalize">{key.replace("_", " ")}</div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  <TabsContent value="staff" className="mt-0">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          Staff Management
                          <Button
                            onClick={() => {
                              setShowLocationDetails(false)
                              handleStaffManagement(selectedLocation)
                            }}
                          >
                            <Users className="mr-2 h-4 w-4" />
                            Manage Staff
                          </Button>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-center py-8">
                          <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                          <h3 className="text-lg font-medium mb-2">Staff Management</h3>
                          <p className="text-muted-foreground mb-4">
                            Click "Manage Staff" to assign and manage staff for this location.
                          </p>
                          <div className="text-2xl font-bold text-primary">
                            {locationStats[selectedLocation.id]?.staff_count || 0}
                          </div>
                          <div className="text-sm text-muted-foreground">Current Staff Members</div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="inventory" className="mt-0">
                    <InventoryDashboard
                      currentLocationId={selectedLocation.id}
                      locationName={selectedLocation.name}
                      onStockAdjustment={handleStockAdjustment}
                    />
                  </TabsContent>

                  <TabsContent value="settings" className="mt-0">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          Location Settings
                          <Button
                            onClick={() => {
                              setShowLocationDetails(false)
                              handleEditLocation(selectedLocation)
                            }}
                          >
                            <Settings className="mr-2 h-4 w-4" />
                            Edit Location
                          </Button>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="font-medium">Created:</span>
                              <p className="text-muted-foreground">
                                {new Date(selectedLocation.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <div>
                              <span className="font-medium">Last Updated:</span>
                              <p className="text-muted-foreground">
                                {new Date(selectedLocation.updated_at).toLocaleDateString()}
                              </p>
                            </div>
                            <div>
                              <span className="font-medium">Slug:</span>
                              <p className="text-muted-foreground">{selectedLocation.slug}</p>
                            </div>
                            <div>
                              <span className="font-medium">ZIP Code:</span>
                              <p className="text-muted-foreground">{selectedLocation.zip_code || "Not set"}</p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </div>
              </Tabs>
            </DialogContent>
          </Dialog>
        )}

        {/* Staff Management Dialog */}
        {selectedLocation && (
          <LocationStaffDialog
            location={selectedLocation}
            isOpen={showStaffDialog}
            onClose={() => {
              setShowStaffDialog(false)
              setSelectedLocation(null)
              loadLocations() // Refresh stats after staff changes
            }}
          />
        )}

        {/* Edit Location Dialog */}
        {selectedLocation && (
          <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Edit Location</DialogTitle>
                <DialogDescription>Update location information</DialogDescription>
              </DialogHeader>
              <EditLocationForm
                location={selectedLocation}
                onSuccess={handleLocationUpdated}
                onCancel={() => {
                  setShowEditDialog(false)
                  setSelectedLocation(null)
                }}
              />
            </DialogContent>
          </Dialog>
        )}
      </div>
    </DashboardLayout>
  )
}
