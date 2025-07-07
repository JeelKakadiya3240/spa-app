"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { toast } from "@/hooks/use-toast"
import { MapPin, Phone, Mail, Activity, Plus, Search, Settings, Building2, Clock, DollarSign } from "lucide-react"
import { getAllLocations, getLocationStats, type Location } from "@/lib/locations"
import { CreateLocationForm } from "@/components/create-location-form"
import { LocationManagementDialog } from "@/components/location-management-dialog"

interface LocationWithStats extends Location {
  stats?: {
    totalTreatments: number
    activeTreatments: number
    inactiveTreatments: number
  }
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<LocationWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [showManagementDialog, setShowManagementDialog] = useState(false)

  useEffect(() => {
    loadLocations()
  }, [])

  const loadLocations = async () => {
    setLoading(true)
    try {
      const result = await getAllLocations()
      if (result.success && result.locations) {
        // Load stats for each location
        const locationsWithStats = await Promise.all(
          result.locations.map(async (location) => {
            try {
              const stats = await getLocationStats(location.id)
              return { ...location, stats }
            } catch (error) {
              console.error(`Error loading stats for location ${location.id}:`, error)
              return { ...location, stats: { totalTreatments: 0, activeTreatments: 0, inactiveTreatments: 0 } }
            }
          }),
        )
        setLocations(locationsWithStats)
      } else {
        throw new Error(result.error || "Failed to load locations")
      }
    } catch (error) {
      console.error("Error loading locations:", error)
      toast({
        title: "Error",
        description: "Failed to load locations",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleLocationCreated = () => {
    setShowCreateForm(false)
    loadLocations()
  }

  const handleManageLocation = (location: Location) => {
    setSelectedLocation(location)
    setShowManagementDialog(true)
  }

  const handleLocationUpdated = () => {
    loadLocations()
  }

  const filteredLocations = locations.filter(
    (location) =>
      location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.state.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Locations</h1>
            <p className="text-muted-foreground">Manage your spa locations</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Locations</h1>
          <p className="text-muted-foreground">Manage your spa locations and their configurations</p>
        </div>
        <Button onClick={() => setShowCreateForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Location
        </Button>
      </div>

      {/* Search and Stats */}
      <div className="flex items-center gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search locations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Building2 className="h-4 w-4" />
            <span>{locations.length} Total</span>
          </div>
          <div className="flex items-center gap-1">
            <Activity className="h-4 w-4 text-green-500" />
            <span>{locations.filter((l) => l.is_active).length} Active</span>
          </div>
        </div>
      </div>

      {/* Locations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLocations.map((location) => (
          <Card
            key={location.id}
            className={`transition-all hover:shadow-md ${!location.is_active ? "opacity-60" : ""}`}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    {location.name}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {location.city}, {location.state}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {location.is_active ? (
                    <Badge variant="default" className="bg-green-600">
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Inactive</Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Contact Info */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-3 w-3 text-muted-foreground" />
                  <span className="text-muted-foreground">{location.address}</span>
                </div>
                {location.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">{location.phone}</span>
                  </div>
                )}
                {location.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">{location.email}</span>
                  </div>
                )}
              </div>

              {/* Stats */}
              {location.stats && (
                <div className="grid grid-cols-3 gap-2 pt-3 border-t">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Activity className="h-3 w-3 text-green-500" />
                      <span className="text-sm font-medium">{location.stats.activeTreatments}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Active</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Clock className="h-3 w-3 text-blue-500" />
                      <span className="text-sm font-medium">{location.stats.totalTreatments}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <DollarSign className="h-3 w-3 text-yellow-500" />
                      <span className="text-sm font-medium">
                        {location.stats.totalTreatments - location.stats.activeTreatments}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">Inactive</p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => handleManageLocation(location)} className="flex-1">
                  <Settings className="h-3 w-3 mr-1" />
                  Manage
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredLocations.length === 0 && !loading && (
        <div className="text-center py-12">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No locations found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm ? "No locations match your search criteria." : "Get started by adding your first location."}
          </p>
          {!searchTerm && (
            <Button onClick={() => setShowCreateForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Location
            </Button>
          )}
        </div>
      )}

      {/* Create Location Form */}
      <CreateLocationForm
        open={showCreateForm}
        onOpenChange={setShowCreateForm}
        onLocationCreated={handleLocationCreated}
      />

      {/* Location Management Dialog */}
      <LocationManagementDialog
        location={selectedLocation}
        open={showManagementDialog}
        onOpenChange={setShowManagementDialog}
        onLocationUpdated={handleLocationUpdated}
      />
    </div>
  )
}
