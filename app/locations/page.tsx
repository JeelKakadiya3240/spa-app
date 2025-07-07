"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { DashboardLayout } from "@/components/dashboard-layout"
import { LocationManagementDialog } from "@/components/location-management-dialog"
import { CreateLocationForm } from "@/components/create-location-form"
import { EditLocationForm } from "@/components/edit-location-form"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { MapPin, Phone, Mail, Clock, Plus, Settings, Search, Building2, AlertCircle } from "lucide-react"
import { getAllLocations, getLocationStats, getLocationStaff, type Location } from "@/lib/locations"

interface LocationWithStats extends Location {
  stats?: {
    totalTreatments: number
    activeTreatments: number
    inactiveTreatments: number
    staffCount: number
  }
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<LocationWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isManageDialogOpen, setIsManageDialogOpen] = useState(false)

  // Load locations on mount
  useEffect(() => {
    loadLocations()
  }, [])

  const loadLocations = async () => {
    try {
      setLoading(true)
      setError(null)

      const result = await getAllLocations()

      if (result.success && result.locations) {
        // Load stats for each location
        const locationsWithStats = await Promise.all(
          result.locations.map(async (location) => {
            try {
              const [statsResult, staffResult] = await Promise.all([
                getLocationStats(location.id),
                getLocationStaff(location.id),
              ])

              return {
                ...location,
                stats: {
                  totalTreatments: statsResult.stats?.treatment_count || 0,
                  activeTreatments: statsResult.stats?.active_treatments || 0,
                  inactiveTreatments:
                    (statsResult.stats?.treatment_count || 0) - (statsResult.stats?.active_treatments || 0),
                  staffCount: staffResult.staff?.length || 0,
                },
              }
            } catch (error) {
              console.error(`Error loading stats for location ${location.id}:`, error)
              return {
                ...location,
                stats: {
                  totalTreatments: 0,
                  activeTreatments: 0,
                  inactiveTreatments: 0,
                  staffCount: 0,
                },
              }
            }
          }),
        )

        setLocations(locationsWithStats)
      } else {
        setError(result.error || "Failed to load locations")
      }
    } catch (error) {
      console.error("Error loading locations:", error)
      setError("Failed to load locations")
    } finally {
      setLoading(false)
    }
  }

  const openManageDialog = (location: Location) => {
    setSelectedLocation(location)
    setIsManageDialogOpen(true)
  }

  const openEditDialog = (location: Location) => {
    setSelectedLocation(location)
    setIsEditDialogOpen(true)
  }

  const filteredLocations = locations.filter(
    (location) =>
      location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.state.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Locations</h1>
            <p className="text-muted-foreground">Manage your business locations</p>
          </div>

          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Location
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden">
              <DialogHeader>
                <DialogTitle>Create New Location</DialogTitle>
                <DialogDescription>Add a new business location to your system.</DialogDescription>
              </DialogHeader>
              <CreateLocationForm
                onLocationCreated={() => {
                  setIsCreateDialogOpen(false)
                  loadLocations()
                }}
                onCancel={() => setIsCreateDialogOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="flex items-center space-x-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search locations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Locations Grid */}
        {!loading && !error && (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredLocations.map((location) => (
                <Card key={location.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Building2 className="h-5 w-5" />
                          {location.name}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-1 mt-1">
                          <MapPin className="h-3 w-3" />
                          {location.city}, {location.state}
                        </CardDescription>
                      </div>
                      <Badge variant={location.is_active ? "default" : "secondary"}>
                        {location.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        <span className="truncate">{location.address}</span>
                      </div>

                      {location.phone && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="h-3 w-3" />
                          <span>{location.phone}</span>
                        </div>
                      )}

                      {location.email && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Mail className="h-3 w-3" />
                          <span className="truncate">{location.email}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>{location.timezone}</span>
                      </div>
                    </div>

                    {location.stats && (
                      <div className="grid grid-cols-2 gap-4 pt-2 border-t">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-primary">{location.stats.staffCount}</div>
                          <div className="text-xs text-muted-foreground">Staff</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-primary">{location.stats.activeTreatments}</div>
                          <div className="text-xs text-muted-foreground">Treatments</div>
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button onClick={() => openEditDialog(location)} variant="outline" size="sm" className="flex-1">
                        Edit
                      </Button>
                      <Button onClick={() => openManageDialog(location)} size="sm" className="flex-1">
                        <Settings className="mr-2 h-4 w-4" />
                        Manage
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {filteredLocations.length === 0 && !loading && (
              <div className="text-center py-12">
                <Building2 className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">No locations found</h3>
                <p className="text-muted-foreground">
                  {searchTerm ? "Try adjusting your search terms." : "Get started by creating your first location."}
                </p>
              </div>
            )}
          </>
        )}

        {/* Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle>Edit Location</DialogTitle>
              <DialogDescription>Update the details for this location.</DialogDescription>
            </DialogHeader>
            {selectedLocation && (
              <EditLocationForm
                location={selectedLocation}
                onLocationUpdated={() => {
                  setIsEditDialogOpen(false)
                  loadLocations()
                }}
                onCancel={() => setIsEditDialogOpen(false)}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Management Dialog */}
        {selectedLocation && (
          <LocationManagementDialog
            location={selectedLocation}
            open={isManageDialogOpen}
            onOpenChange={setIsManageDialogOpen}
            onLocationUpdated={loadLocations}
          />
        )}
      </div>
    </DashboardLayout>
  )
}
