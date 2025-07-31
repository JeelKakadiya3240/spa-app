"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/hooks/use-toast"
import {
  MapPin,
  Phone,
  Mail,
  Users,
  Eye,
  Edit,
  Trash2,
  Plus,
  Building,
  CheckCircle,
  XCircle,
  AlertCircle,
  Package,
  Calendar,
} from "lucide-react"
import { CreateLocationForm } from "@/components/create-location-form"
import { EditLocationForm } from "@/components/edit-location-form"
import { LocationStaffDialog } from "@/components/location-staff-dialog"
import { InventoryDashboard } from "@/components/products/inventory-dashboard"
import { DashboardLayout } from "@/components/dashboard-layout"
import { createClient } from "@/lib/supabase"

interface Location {
  id: string
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  is_active: boolean
  created_at: string
  updated_at: string
  staff_count?: number
  treatment_count?: number
}

interface LocationStats {
  total_staff: number
  active_staff: number
  total_treatments: number
  active_treatments: number
  recent_appointments: number
}

export default function AdminLocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [locationStats, setLocationStats] = useState<LocationStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [showEditForm, setShowEditForm] = useState(false)
  const [showDetailsDialog, setShowDetailsDialog] = useState(false)
  const [showStaffDialog, setShowStaffDialog] = useState(false)
  const [activeTab, setActiveTab] = useState("overview")

  useEffect(() => {
    loadLocations()
  }, [])

  const loadLocations = async () => {
    try {
      setLoading(true)
      setError(null)

      const supabase = createClient()

      // Get locations first
      const { data: locationsData, error: locationsError } = await supabase.from("locations").select("*").order("name")

      if (locationsError) {
        console.error("Error fetching locations:", locationsError)
        throw new Error("Failed to load locations: " + locationsError.message)
      }

      if (!locationsData) {
        setLocations([])
        return
      }

      // Get staff counts for each location
      const locationsWithCounts = await Promise.all(
        locationsData.map(async (location) => {
          try {
            const { data: staffData } = await supabase
              .from("user_location_assignments")
              .select("id")
              .eq("location_id", location.id)
              .eq("is_active", true)

            return {
              ...location,
              staff_count: staffData?.length || 0,
            }
          } catch (err) {
            console.error(`Error getting staff count for location ${location.id}:`, err)
            return {
              ...location,
              staff_count: 0,
            }
          }
        }),
      )

      setLocations(locationsWithCounts)
    } catch (err) {
      console.error("Error loading locations:", err)
      setError(err instanceof Error ? err.message : "Failed to load locations")
    } finally {
      setLoading(false)
    }
  }

  const loadLocationStats = async (locationId: string) => {
    try {
      const supabase = createClient()

      // Get staff count
      const { data: staffData } = await supabase
        .from("user_location_assignments")
        .select(`
          id,
          user_profiles!inner(id, is_active)
        `)
        .eq("location_id", locationId)
        .eq("is_active", true)

      // Get treatments count
      const { data: treatmentsData } = await supabase
        .from("location_treatments")
        .select("id, is_active")
        .eq("location_id", locationId)

      const stats: LocationStats = {
        total_staff: staffData?.length || 0,
        active_staff: staffData?.filter((s) => s.user_profiles?.is_active)?.length || 0,
        total_treatments: treatmentsData?.length || 0,
        active_treatments: treatmentsData?.filter((t) => t.is_active)?.length || 0,
        recent_appointments: 0, // TODO: Add when appointments table is ready
      }

      setLocationStats(stats)
    } catch (err) {
      console.error("Error loading location stats:", err)
      setLocationStats({
        total_staff: 0,
        active_staff: 0,
        total_treatments: 0,
        active_treatments: 0,
        recent_appointments: 0,
      })
    }
  }

  const handleViewDetails = async (location: Location) => {
    setSelectedLocation(location)
    setShowDetailsDialog(true)
    setActiveTab("overview")
    await loadLocationStats(location.id)
  }

  const handleEditLocation = (location: Location) => {
    setSelectedLocation(location)
    setShowEditForm(true)
  }

  const handleDeleteLocation = async (location: Location) => {
    if (!confirm(`Are you sure you want to delete "${location.name}"?`)) {
      return
    }

    try {
      const supabase = createClient()

      const { error } = await supabase.from("locations").update({ is_active: false }).eq("id", location.id)

      if (error) {
        throw new Error(error.message)
      }

      toast({
        title: "Location Deleted",
        description: `${location.name} has been deactivated successfully.`,
      })
      await loadLocations()
    } catch (err) {
      console.error("Error deleting location:", err)
      toast({
        title: "Delete Failed",
        description: err instanceof Error ? err.message : "Failed to delete location",
        variant: "destructive",
      })
    }
  }

  const handleToggleStatus = async (location: Location) => {
    try {
      const supabase = createClient()

      const { error } = await supabase
        .from("locations")
        .update({ is_active: !location.is_active })
        .eq("id", location.id)

      if (error) {
        throw new Error(error.message)
      }

      toast({
        title: "Status Updated",
        description: `${location.name} has been ${location.is_active ? "deactivated" : "activated"}.`,
      })
      await loadLocations()
    } catch (err) {
      console.error("Error updating status:", err)
      toast({
        title: "Update Failed",
        description: err instanceof Error ? err.message : "Failed to update status",
        variant: "destructive",
      })
    }
  }

  const handleManageStaff = (location: Location) => {
    setSelectedLocation(location)
    setShowStaffDialog(true)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const activeLocations = locations.filter((loc) => loc.is_active)
  const inactiveLocations = locations.filter((loc) => !loc.is_active)

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Locations</h1>
              <p className="text-muted-foreground">Manage your spa locations</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted rounded w-1/2 mb-4"></div>
                  <div className="space-y-2">
                    <div className="h-3 bg-muted rounded"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Locations</h1>
            <p className="text-muted-foreground">Manage your spa locations and staff</p>
          </div>
          <Button onClick={() => setShowCreateForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Location
          </Button>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Locations</p>
                  <p className="text-2xl font-bold">{locations.length}</p>
                </div>
                <Building className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Locations</p>
                  <p className="text-2xl font-bold">{activeLocations.length}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Inactive Locations</p>
                  <p className="text-2xl font-bold">{inactiveLocations.length}</p>
                </div>
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Staff</p>
                  <p className="text-2xl font-bold">
                    {locations.reduce((sum, loc) => sum + (loc.staff_count || 0), 0)}
                  </p>
                </div>
                <Users className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Locations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {locations.map((location) => (
            <Card key={location.id} className={`${!location.is_active ? "opacity-60" : ""}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="h-5 w-5" />
                      {location.name}
                    </CardTitle>
                    <Badge variant={location.is_active ? "default" : "secondary"} className="mt-2">
                      {location.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="truncate">{location.address || "No address"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{location.phone || "No phone"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="truncate">{location.email || "No email"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{location.staff_count || 0} staff members</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>Created {formatDate(location.created_at)}</span>
                  </div>
                </div>

                <Separator />

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleViewDetails(location)} className="flex-1">
                    <Eye className="h-4 w-4 mr-1" />
                    View
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleEditLocation(location)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleManageStaff(location)}>
                    <Users className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteLocation(location)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <Button
                  variant={location.is_active ? "secondary" : "default"}
                  size="sm"
                  onClick={() => handleToggleStatus(location)}
                  className="w-full"
                >
                  {location.is_active ? (
                    <>
                      <XCircle className="h-4 w-4 mr-2" />
                      Deactivate
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Activate
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Empty State */}
        {locations.length === 0 && !loading && (
          <Card>
            <CardContent className="p-12 text-center">
              <Building className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Locations Found</h3>
              <p className="text-muted-foreground mb-4">Get started by adding your first spa location</p>
              <Button onClick={() => setShowCreateForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Location
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Location Details Dialog */}
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                {selectedLocation?.name} - Details
              </DialogTitle>
            </DialogHeader>

            {selectedLocation && (
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="staff">Staff</TabsTrigger>
                  <TabsTrigger value="treatments">Treatments</TabsTrigger>
                  <TabsTrigger value="inventory">Inventory</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle>Location Information</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Name</label>
                          <p className="text-sm">{selectedLocation.name}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Address</label>
                          <p className="text-sm">{selectedLocation.address || "No address provided"}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Phone</label>
                          <p className="text-sm">{selectedLocation.phone || "No phone provided"}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Email</label>
                          <p className="text-sm">{selectedLocation.email || "No email provided"}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Status</label>
                          <div className="mt-1">
                            <Badge variant={selectedLocation.is_active ? "default" : "secondary"}>
                              {selectedLocation.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Statistics</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {locationStats ? (
                          <div className="grid grid-cols-2 gap-4">
                            <div className="text-center">
                              <p className="text-2xl font-bold text-blue-600">{locationStats.total_staff}</p>
                              <p className="text-sm text-muted-foreground">Total Staff</p>
                            </div>
                            <div className="text-center">
                              <p className="text-2xl font-bold text-green-600">{locationStats.active_staff}</p>
                              <p className="text-sm text-muted-foreground">Active Staff</p>
                            </div>
                            <div className="text-center">
                              <p className="text-2xl font-bold text-purple-600">{locationStats.total_treatments}</p>
                              <p className="text-sm text-muted-foreground">Treatments</p>
                            </div>
                            <div className="text-center">
                              <p className="text-2xl font-bold text-orange-600">{locationStats.recent_appointments}</p>
                              <p className="text-sm text-muted-foreground">Recent Appointments</p>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-4">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="staff" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>Staff Management</span>
                        <Button size="sm" onClick={() => handleManageStaff(selectedLocation)}>
                          <Users className="h-4 w-4 mr-2" />
                          Manage Staff
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-8">
                        <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">
                          Click "Manage Staff" to view and manage staff assignments for this location
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="treatments" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Available Treatments</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-8">
                        <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">
                          Treatment management for this location will be displayed here
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="inventory" className="space-y-4">
                  <InventoryDashboard locationId={selectedLocation.id} />
                </TabsContent>
              </Tabs>
            )}
          </DialogContent>
        </Dialog>

        {/* Create Location Dialog */}
        <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Location</DialogTitle>
            </DialogHeader>
            <CreateLocationForm
              onSuccess={() => {
                setShowCreateForm(false)
                loadLocations()
              }}
              onCancel={() => setShowCreateForm(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Edit Location Dialog */}
        <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Location</DialogTitle>
            </DialogHeader>
            {selectedLocation && (
              <EditLocationForm
                location={selectedLocation}
                onSuccess={() => {
                  setShowEditForm(false)
                  loadLocations()
                }}
                onCancel={() => setShowEditForm(false)}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Staff Management Dialog */}
        {selectedLocation && (
          <LocationStaffDialog open={showStaffDialog} onOpenChange={setShowStaffDialog} location={selectedLocation} />
        )}
      </div>
    </DashboardLayout>
  )
}
