"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { DashboardLayout } from "@/components/dashboard-layout"
import { LocationStaffDialog } from "@/components/location-staff-dialog"
import { CreateLocationForm } from "@/components/create-location-form"
import { EditLocationForm } from "@/components/edit-location-form"
import { LocationSystemTester } from "@/components/location-system-tester"
import { createClient } from "@/lib/supabase"
import { toast } from "sonner"
import {
  Plus,
  Search,
  MapPin,
  Users,
  Stethoscope,
  Edit,
  Trash2,
  AlertCircle,
  Building2,
  Phone,
  Mail,
  Clock,
} from "lucide-react"

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone?: string
  email?: string
  slug: string
  is_active: boolean
  created_at: string
  staff_count?: number
  treatment_count?: number
}

interface User {
  id: string
  role: string
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [user, setUser] = useState<User | null>(null)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [staffDialogOpen, setStaffDialogOpen] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)

  useEffect(() => {
    checkAccess()
  }, [])

  const checkAccess = async () => {
    try {
      const supabase = createClient()
      const {
        data: { user: authUser },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !authUser) {
        window.location.href = "/login"
        return
      }

      // Get user profile to check role
      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("id, role")
        .eq("id", authUser.id)
        .single()

      if (profileError || !profile) {
        toast.error("Failed to load user profile")
        return
      }

      if (profile.role !== "admin") {
        toast.error("Access denied. Admin privileges required.")
        return
      }

      setUser(profile)
      await fetchLocations()
    } catch (error) {
      console.error("Error checking access:", error)
      toast.error("Failed to verify access")
    } finally {
      setLoading(false)
    }
  }

  const fetchLocations = async () => {
    try {
      const supabase = createClient()

      // Get locations
      const { data: locationsData, error: locationsError } = await supabase
        .from("locations")
        .select("*")
        .order("created_at", { ascending: false })

      if (locationsError) throw locationsError

      // Get staff counts for each location
      const locationsWithCounts = await Promise.all(
        (locationsData || []).map(async (location) => {
          // Get staff count
          const { count: staffCount, error: staffError } = await supabase
            .from("user_location_assignments")
            .select("*", { count: "exact", head: true })
            .eq("location_id", location.id)
            .eq("is_active", true)

          // Get treatment count
          const { count: treatmentCount, error: treatmentError } = await supabase
            .from("location_treatments")
            .select("*", { count: "exact", head: true })
            .eq("location_id", location.id)
            .eq("is_active", true)

          return {
            ...location,
            staff_count: staffError ? 0 : staffCount || 0,
            treatment_count: treatmentError ? 0 : treatmentCount || 0,
          }
        }),
      )

      setLocations(locationsWithCounts)
    } catch (error) {
      console.error("Error fetching locations:", error)
      toast.error("Failed to load locations")
    }
  }

  const handleDeleteLocation = async (location: Location) => {
    if (!confirm(`Are you sure you want to delete ${location.name}? This action cannot be undone.`)) {
      return
    }

    try {
      const supabase = createClient()
      const { error } = await supabase.from("locations").delete().eq("id", location.id)

      if (error) throw error

      toast.success("Location deleted successfully")
      await fetchLocations()
    } catch (error) {
      console.error("Error deleting location:", error)
      toast.error("Failed to delete location")
    }
  }

  const handleEditLocation = (location: Location) => {
    setSelectedLocation(location)
    setEditDialogOpen(true)
  }

  const handleManageStaff = (location: Location) => {
    setSelectedLocation(location)
    setStaffDialogOpen(true)
  }

  const filteredLocations = locations.filter(
    (location) =>
      location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.state.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-10 w-32" />
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                    <div className="flex space-x-2">
                      <Skeleton className="h-6 w-16" />
                      <Skeleton className="h-6 w-16" />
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

  if (!user || user.role !== "admin") {
    return (
      <DashboardLayout>
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Access denied. Admin privileges required to manage locations.</AlertDescription>
        </Alert>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Locations</h1>
            <p className="text-muted-foreground">Manage spa locations and their settings</p>
          </div>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Location
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Location</DialogTitle>
              </DialogHeader>
              <CreateLocationForm
                onSuccess={() => {
                  setCreateDialogOpen(false)
                  fetchLocations()
                }}
                onCancel={() => setCreateDialogOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="flex items-center space-x-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search locations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Locations Grid */}
        {filteredLocations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No locations found</h3>
              <p className="text-muted-foreground text-center mb-4">
                {searchTerm
                  ? "No locations match your search criteria."
                  : "Get started by creating your first location."}
              </p>
              {!searchTerm && (
                <Button onClick={() => setCreateDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Location
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredLocations.map((location) => (
              <Card key={location.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="flex items-center space-x-2">
                        <span>{location.name}</span>
                        <Badge variant={location.is_active ? "default" : "secondary"}>
                          {location.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </CardTitle>
                      <CardDescription className="flex items-center space-x-1">
                        <MapPin className="h-3 w-3" />
                        <span>
                          {location.city}, {location.state}
                        </span>
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {/* Address */}
                    <div className="text-sm text-muted-foreground">
                      <div>{location.address}</div>
                      <div>
                        {location.city}, {location.state} {location.zip_code}
                      </div>
                    </div>

                    {/* Contact Info */}
                    {(location.phone || location.email) && (
                      <div className="space-y-1">
                        {location.phone && (
                          <div className="flex items-center space-x-2 text-sm">
                            <Phone className="h-3 w-3 text-muted-foreground" />
                            <span>{location.phone}</span>
                          </div>
                        )}
                        {location.email && (
                          <div className="flex items-center space-x-2 text-sm">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            <span>{location.email}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Stats */}
                    <div className="flex items-center space-x-4 text-sm">
                      <div className="flex items-center space-x-1">
                        <Users className="h-3 w-3 text-muted-foreground" />
                        <span>{location.staff_count || 0} staff</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Stethoscope className="h-3 w-3 text-muted-foreground" />
                        <span>{location.treatment_count || 0} treatments</span>
                      </div>
                    </div>

                    {/* Created Date */}
                    <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>Created {new Date(location.created_at).toLocaleDateString()}</span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-2 pt-2">
                      <Button variant="outline" size="sm" onClick={() => handleManageStaff(location)}>
                        <Users className="mr-1 h-3 w-3" />
                        Staff
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleEditLocation(location)}>
                        <Edit className="mr-1 h-3 w-3" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteLocation(location)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Edit Location Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Location</DialogTitle>
            </DialogHeader>
            {selectedLocation && (
              <EditLocationForm
                location={selectedLocation}
                onSuccess={() => {
                  setEditDialogOpen(false)
                  setSelectedLocation(null)
                  fetchLocations()
                }}
                onCancel={() => {
                  setEditDialogOpen(false)
                  setSelectedLocation(null)
                }}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Staff Management Dialog */}
        <Dialog open={staffDialogOpen} onOpenChange={setStaffDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Manage Staff - {selectedLocation?.name}</DialogTitle>
            </DialogHeader>
            {selectedLocation && (
              <LocationStaffDialog
                location={selectedLocation}
                onClose={() => {
                  setStaffDialogOpen(false)
                  setSelectedLocation(null)
                  fetchLocations()
                }}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* System Tester (Development Only) */}
        {process.env.NODE_ENV === "development" && (
          <Card>
            <CardHeader>
              <CardTitle>System Tester</CardTitle>
              <CardDescription>Development tools for testing location functionality</CardDescription>
            </CardHeader>
            <CardContent>
              <LocationSystemTester />
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
