"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LocationSwitcher } from "@/components/location-switcher"
import { InventoryDashboard } from "@/components/products/inventory-dashboard"
import { CreateLocationForm } from "@/components/create-location-form"
import { EditLocationForm } from "@/components/edit-location-form"
import { LocationStaffDialog } from "@/components/location-staff-dialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { MapPin, Building2, Users, Package, Plus, Edit, Settings } from "lucide-react"

interface Location {
  id: string
  name: string
  slug: string
  address: string
  phone: string
  email: string
  is_active: boolean
  staff_count: number
  manager_name: string
  created_at: string
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocationId, setSelectedLocationId] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingLocation, setEditingLocation] = useState<Location | null>(null)
  const [staffDialogLocation, setStaffDialogLocation] = useState<Location | null>(null)

  // Mock data - replace with actual API call
  useEffect(() => {
    const mockLocations: Location[] = [
      {
        id: "loc-1",
        name: "Downtown Spa",
        slug: "downtown-spa",
        address: "123 Main St, Downtown",
        phone: "(555) 123-4567",
        email: "downtown@spa.com",
        is_active: true,
        staff_count: 8,
        manager_name: "Sarah Johnson",
        created_at: "2024-01-15T10:00:00Z",
      },
      {
        id: "loc-2",
        name: "Uptown Spa",
        slug: "uptown-spa",
        address: "456 Oak Ave, Uptown",
        phone: "(555) 234-5678",
        email: "uptown@spa.com",
        is_active: true,
        staff_count: 6,
        manager_name: "Mike Chen",
        created_at: "2024-01-10T10:00:00Z",
      },
      {
        id: "loc-3",
        name: "Mall Spa",
        slug: "mall-spa",
        address: "789 Shopping Center, Mall",
        phone: "(555) 345-6789",
        email: "mall@spa.com",
        is_active: true,
        staff_count: 4,
        manager_name: "Lisa Wong",
        created_at: "2024-01-05T10:00:00Z",
      },
    ]

    setLocations(mockLocations)
    setSelectedLocationId(mockLocations[0]?.id || "")
    setIsLoading(false)
  }, [])

  const handleLocationChange = (locationId: string) => {
    setSelectedLocationId(locationId)
  }

  const handleCreateLocation = async (locationData: any) => {
    try {
      const newLocation: Location = {
        id: `loc-${Date.now()}`,
        ...locationData,
        staff_count: 0,
        manager_name: "TBD",
        created_at: new Date().toISOString(),
      }

      setLocations((prev) => [...prev, newLocation])
      setIsCreateDialogOpen(false)
      console.log("Created location:", newLocation)
    } catch (error) {
      console.error("Error creating location:", error)
    }
  }

  const handleEditLocation = async (locationData: any) => {
    if (!editingLocation) return

    try {
      const updatedLocation = {
        ...editingLocation,
        ...locationData,
      }

      setLocations((prev) => prev.map((loc) => (loc.id === editingLocation.id ? updatedLocation : loc)))
      setEditingLocation(null)
      console.log("Updated location:", updatedLocation)
    } catch (error) {
      console.error("Error updating location:", error)
    }
  }

  const handleStockAdjustment = async (inventoryId: string, adjustment: number, type: string, notes?: string) => {
    try {
      console.log("Stock adjustment:", { inventoryId, adjustment, type, notes })
      // TODO: Implement actual API call
    } catch (error) {
      console.error("Error adjusting stock:", error)
    }
  }

  const selectedLocation = locations.find((loc) => loc.id === selectedLocationId)
  const activeLocations = locations.filter((loc) => loc.is_active)
  const totalStaff = locations.reduce((sum, loc) => sum + loc.staff_count, 0)

  if (isLoading) {
    return <div>Loading locations...</div>
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Location Management</h1>
          <p className="text-muted-foreground">Manage your spa locations and their inventory</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Location
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Location</DialogTitle>
            </DialogHeader>
            <CreateLocationForm onSubmit={handleCreateLocation} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Building2 className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Total Locations</p>
                <p className="text-2xl font-bold">{locations.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <MapPin className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm font-medium">Active Locations</p>
                <p className="text-2xl font-bold text-green-600">{activeLocations.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm font-medium">Total Staff</p>
                <p className="text-2xl font-bold text-purple-600">{totalStaff}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Package className="h-4 w-4 text-orange-500" />
              <div>
                <p className="text-sm font-medium">Avg Staff/Location</p>
                <p className="text-2xl font-bold text-orange-600">
                  {locations.length > 0 ? Math.round(totalStaff / locations.length) : 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Location Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Select Location</CardTitle>
        </CardHeader>
        <CardContent>
          <LocationSwitcher
            currentLocationId={selectedLocationId}
            onLocationChange={handleLocationChange}
            showDetails={true}
          />
        </CardContent>
      </Card>

      {/* Location Management Tabs */}
      {selectedLocation && (
        <Tabs defaultValue="inventory" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="staff">Staff</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="overview">Overview</TabsTrigger>
          </TabsList>

          <TabsContent value="inventory">
            <InventoryDashboard
              currentLocationId={selectedLocationId}
              locationName={selectedLocation.name}
              onStockAdjustment={handleStockAdjustment}
            />
          </TabsContent>

          <TabsContent value="staff">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Staff Management - {selectedLocation.name}</span>
                  <Button onClick={() => setStaffDialogLocation(selectedLocation)}>
                    <Users className="h-4 w-4 mr-2" />
                    Manage Staff
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 border rounded-lg">
                      <p className="text-2xl font-bold">{selectedLocation.staff_count}</p>
                      <p className="text-sm text-muted-foreground">Total Staff</p>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <p className="text-lg font-medium">{selectedLocation.manager_name}</p>
                      <p className="text-sm text-muted-foreground">Manager</p>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <Badge variant={selectedLocation.is_active ? "default" : "secondary"}>
                        {selectedLocation.is_active ? "Active" : "Inactive"}
                      </Badge>
                      <p className="text-sm text-muted-foreground">Status</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Location Settings - {selectedLocation.name}</span>
                  <Button onClick={() => setEditingLocation(selectedLocation)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Location
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium mb-2">Contact Information</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4" />
                          <span>{selectedLocation.address}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span>📞</span>
                          <span>{selectedLocation.phone}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span>✉️</span>
                          <span>{selectedLocation.email}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium mb-2">Location Details</h4>
                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="font-medium">Slug:</span> {selectedLocation.slug}
                        </div>
                        <div>
                          <span className="font-medium">Created:</span>{" "}
                          {new Date(selectedLocation.created_at).toLocaleDateString()}
                        </div>
                        <div>
                          <span className="font-medium">Status:</span>{" "}
                          <Badge variant={selectedLocation.is_active ? "default" : "secondary"}>
                            {selectedLocation.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="overview">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Location Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span>Location Name</span>
                      <span className="font-medium">{selectedLocation.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Manager</span>
                      <span className="font-medium">{selectedLocation.manager_name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Staff Count</span>
                      <Badge variant="outline">{selectedLocation.staff_count} members</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Status</span>
                      <Badge variant={selectedLocation.is_active ? "default" : "secondary"}>
                        {selectedLocation.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Button className="w-full" onClick={() => setStaffDialogLocation(selectedLocation)}>
                      <Users className="h-4 w-4 mr-2" />
                      Manage Staff
                    </Button>
                    <Button
                      className="w-full bg-transparent"
                      variant="outline"
                      onClick={() => setEditingLocation(selectedLocation)}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Edit Settings
                    </Button>
                    <Button className="w-full bg-transparent" variant="outline">
                      <Package className="h-4 w-4 mr-2" />
                      View Inventory
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      )}

      {/* Edit Location Dialog */}
      <Dialog open={!!editingLocation} onOpenChange={(open) => !open && setEditingLocation(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Location</DialogTitle>
          </DialogHeader>
          {editingLocation && <EditLocationForm location={editingLocation} onSubmit={handleEditLocation} />}
        </DialogContent>
      </Dialog>

      {/* Staff Management Dialog */}
      {staffDialogLocation && (
        <LocationStaffDialog
          location={staffDialogLocation}
          isOpen={!!staffDialogLocation}
          onClose={() => setStaffDialogLocation(null)}
        />
      )}
    </div>
  )
}
