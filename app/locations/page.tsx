"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { DashboardLayout } from "@/components/dashboard-layout"
import { CreateLocationForm } from "@/components/create-location-form"
import { EditLocationForm } from "@/components/edit-location-form"
import { LocationStaffDialog } from "@/components/location-staff-dialog"
import { LocationTreatmentManager } from "@/components/location-treatment-manager"
import { LocationManagementDialog } from "@/components/location-management-dialog"
import {
  MapPin,
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Users,
  Stethoscope,
  Building2,
  Phone,
  Mail,
  Clock,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface Location {
  id: string
  name: string
  slug: string
  address?: string
  phone?: string
  email?: string
  is_active: boolean
  created_at: string
  staff_count?: number
  treatment_count?: number
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [currentUser, setCurrentUser] = useState<any>(null)

  useEffect(() => {
    fetchCurrentUser()
    fetchLocations()
  }, [])

  const fetchCurrentUser = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase.from("user_profiles").select("*").eq("id", user.id).single()

        setCurrentUser({ ...user, ...profile })
      }
    } catch (error) {
      console.error("Error fetching current user:", error)
    }
  }

  const fetchLocations = async () => {
    try {
      setLoading(true)

      // Fetch locations with staff and treatment counts
      const { data: locationsData, error: locationsError } = await supabase
        .from("locations")
        .select(`
          *,
          user_location_assignments!inner (
            id
          ),
          location_treatments!inner (
            id
          )
        `)
        .order("created_at", { ascending: false })

      if (locationsError) throw locationsError

      // Transform the data to include counts
      const transformedLocations =
        locationsData?.map((location) => ({
          ...location,
          staff_count: location.user_location_assignments?.length || 0,
          treatment_count: location.location_treatments?.length || 0,
        })) || []

      setLocations(transformedLocations)
    } catch (error) {
      console.error("Error fetching locations:", error)
      toast.error("Failed to fetch locations")
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteLocation = async (locationId: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this location? This will also remove all associated staff assignments and treatments.",
      )
    )
      return

    try {
      const { error } = await supabase.from("locations").update({ is_active: false }).eq("id", locationId)

      if (error) throw error

      toast.success("Location deactivated successfully")
      fetchLocations()
    } catch (error) {
      console.error("Error deactivating location:", error)
      toast.error("Failed to deactivate location")
    }
  }

  const handleToggleLocationStatus = async (locationId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase.from("locations").update({ is_active: !currentStatus }).eq("id", locationId)

      if (error) throw error

      toast.success(`Location ${!currentStatus ? "activated" : "deactivated"} successfully`)
      fetchLocations()
    } catch (error) {
      console.error("Error updating location status:", error)
      toast.error("Failed to update location status")
    }
  }

  const filteredLocations = locations.filter((location) => {
    const matchesSearch =
      location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.slug.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && location.is_active) ||
      (statusFilter === "inactive" && !location.is_active)

    return matchesSearch && matchesStatus
  })

  if (loading) {
    return (
      <DashboardLayout user={currentUser}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Locations</h1>
            <p className="text-muted-foreground">Manage spa locations, staff assignments, and available treatments</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Location
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Location</DialogTitle>
                <DialogDescription>Add a new spa location to the system.</DialogDescription>
              </DialogHeader>
              <CreateLocationForm
                onSuccess={() => {
                  fetchLocations()
                }}
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Label htmlFor="search">Search Locations</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Search by name, address, or slug..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="status-filter">Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Locations Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredLocations.map((location) => (
            <Card key={location.id} className={`${!location.is_active ? "opacity-60" : ""}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="h-5 w-5" />
                      {location.name}
                    </CardTitle>
                    <CardDescription>/{location.slug}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {!location.is_active && <Badge variant="secondary">Inactive</Badge>}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <Dialog>
                          <DialogTrigger asChild>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Location
                            </DropdownMenuItem>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Edit Location</DialogTitle>
                              <DialogDescription>Update location information and settings.</DialogDescription>
                            </DialogHeader>
                            <EditLocationForm
                              location={location}
                              onSuccess={() => {
                                fetchLocations()
                              }}
                            />
                          </DialogContent>
                        </Dialog>
                        <LocationStaffDialog locationId={location.id} />
                        <LocationManagementDialog locationId={location.id} />
                        <DropdownMenuItem onClick={() => handleToggleLocationStatus(location.id, location.is_active)}>
                          {location.is_active ? "Deactivate" : "Activate"}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDeleteLocation(location.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Location
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Location Details */}
                <div className="space-y-2">
                  {location.address && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span>{location.address}</span>
                    </div>
                  )}
                  {location.phone && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <span>{location.phone}</span>
                    </div>
                  )}
                  {location.email && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span>{location.email}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>Created {new Date(location.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{location.staff_count} Staff</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Stethoscope className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{location.treatment_count} Treatments</span>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex gap-2 pt-2">
                  <LocationTreatmentManager locationId={location.id} />
                  <Button variant="outline" size="sm" asChild>
                    <a href={`/locations/${location.slug}/treatments`}>View Treatments</a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Empty State */}
        {filteredLocations.length === 0 && (
          <Card>
            <CardContent className="text-center py-8">
              <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No locations found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm || statusFilter !== "all"
                  ? "Try adjusting your filters to see more results."
                  : "Get started by creating your first location."}
              </p>
              {!searchTerm && statusFilter === "all" && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Add First Location
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Create New Location</DialogTitle>
                      <DialogDescription>Add a new spa location to the system.</DialogDescription>
                    </DialogHeader>
                    <CreateLocationForm
                      onSuccess={() => {
                        fetchLocations()
                      }}
                    />
                  </DialogContent>
                </Dialog>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
