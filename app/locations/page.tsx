"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  MapPin,
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Users,
  Phone,
  Mail,
  Clock,
  Building,
  UserX,
  AlertTriangle,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { CreateLocationForm } from "@/components/create-location-form"
import { EditLocationForm } from "@/components/edit-location-form"
import { LocationStaffDialog } from "@/components/location-staff-dialog"
import { getAllLocations, deactivateLocation, updateLocation, type Location } from "@/lib/locations"

interface ExtendedLocation extends Location {
  staff_count: number
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<ExtendedLocation[]>([])
  const [filteredLocations, setFilteredLocations] = useState<ExtendedLocation[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedLocation, setSelectedLocation] = useState<ExtendedLocation | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showStaffDialog, setShowStaffDialog] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: "success" | "error" | "warning"; text: string } | null>(null)

  useEffect(() => {
    loadLocations()
  }, [])

  useEffect(() => {
    const filtered = locations.filter(
      (location) =>
        location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (location.city && location.city.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (location.address && location.address.toLowerCase().includes(searchTerm.toLowerCase())),
    )
    setFilteredLocations(filtered)
  }, [locations, searchTerm])

  const loadLocations = async () => {
    setLoading(true)
    try {
      const result = await getAllLocations()
      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        setLocations(result.locations || [])
      }
    } catch (error) {
      setMessage({ type: "error", text: "Failed to load locations" })
    } finally {
      setLoading(false)
    }
  }

  const handleLocationCreated = () => {
    setShowCreateDialog(false)
    loadLocations()
    setMessage({ type: "success", text: "Location created successfully" })
  }

  const handleLocationUpdated = () => {
    setShowEditDialog(false)
    setSelectedLocation(null)
    loadLocations()
    setMessage({ type: "success", text: "Location updated successfully" })
  }

  const handleToggleLocationStatus = async (location: ExtendedLocation) => {
    setActionLoading(location.id)
    try {
      const result = await updateLocation({
        id: location.id,
        isActive: !location.is_active,
      })

      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        loadLocations()
        setMessage({
          type: "success",
          text: `Location ${location.is_active ? "deactivated" : "activated"} successfully`,
        })
      }
    } catch (error) {
      setMessage({ type: "error", text: "Failed to update location status" })
    } finally {
      setActionLoading(null)
    }
  }

  const handleDeactivateLocation = async (location: ExtendedLocation) => {
    if (
      !confirm(
        `Are you sure you want to deactivate ${location.name}? This will remove it from active use and affected users will need to select a different location.`,
      )
    ) {
      return
    }

    setActionLoading(location.id)
    try {
      const result = await deactivateLocation(location.id)

      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        loadLocations()
        setMessage({ type: "success", text: result.message || "Location deactivated successfully" })
      }
    } catch (error) {
      setMessage({ type: "error", text: "Failed to deactivate location" })
    } finally {
      setActionLoading(null)
    }
  }

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? <Badge variant="default">Active</Badge> : <Badge variant="secondary">Inactive</Badge>
  }

  return (
    <DashboardLayout currentPath="/locations">
      <div className="p-6">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Location Management</h1>
            <p className="text-gray-600">Manage JSO Spa locations and their details</p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add New Location
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create New Location</DialogTitle>
                <DialogDescription>Add a new JSO Spa location to the system</DialogDescription>
              </DialogHeader>
              <CreateLocationForm onSuccess={handleLocationCreated} />
            </DialogContent>
          </Dialog>
        </div>

        {message && (
          <Alert
            variant={message.type === "error" ? "destructive" : message.type === "warning" ? "default" : "default"}
            className="mb-6"
          >
            {message.type === "warning" && <AlertTriangle className="h-4 w-4" />}
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        {/* Search and Stats */}
        <div className="grid gap-6 md:grid-cols-4 mb-6">
          <div className="md:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search locations..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">{locations.length}</p>
                <p className="text-sm text-gray-600">Total Locations</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{locations.filter((l) => l.is_active).length}</p>
                <p className="text-sm text-gray-600">Active Locations</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Locations Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <div className="col-span-full text-center py-8">
              <p className="text-gray-500">Loading locations...</p>
            </div>
          ) : filteredLocations.length === 0 ? (
            <div className="col-span-full text-center py-8">
              <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No locations found</p>
              {searchTerm && <p className="text-sm text-gray-400 mt-2">Try adjusting your search criteria</p>}
            </div>
          ) : (
            filteredLocations.map((location) => (
              <Card key={location.id} className="relative">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-5 w-5 text-blue-600" />
                      <CardTitle className="text-lg">{location.name}</CardTitle>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusBadge(location.is_active)}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={actionLoading === location.id}
                            className="h-8 w-8 p-0"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedLocation(location)
                              setShowEditDialog(true)
                            }}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Location
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedLocation(location)
                              setShowStaffDialog(true)
                            }}
                          >
                            <Users className="h-4 w-4 mr-2" />
                            Manage Staff
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {location.is_active && (
                            <DropdownMenuItem onClick={() => handleDeactivateLocation(location)}>
                              <UserX className="h-4 w-4 mr-2" />
                              Deactivate Location
                            </DropdownMenuItem>
                          )}
                          {location.staff_count > 0 ? (
                            <DropdownMenuItem onClick={() => handleDeactivateLocation(location)}>
                              <UserX className="h-4 w-4 mr-2" />
                              Deactivate & Clear Users
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    {location.address && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <MapPin className="h-4 w-4" />
                        <span>
                          {location.address}
                          {location.city && `, ${location.city}`}
                          {location.state && `, ${location.state}`}
                          {location.zip_code && ` ${location.zip_code}`}
                        </span>
                      </div>
                    )}
                    {location.phone && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <Phone className="h-4 w-4" />
                        <span>{location.phone}</span>
                      </div>
                    )}
                    {location.email && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <Mail className="h-4 w-4" />
                        <span>{location.email}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <Clock className="h-4 w-4" />
                      <span>Timezone: {location.timezone}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="text-sm">
                      <span className="text-gray-600">Staff: </span>
                      <span className="font-medium">{location.staff_count}</span>
                      {location.staff_count > 0 && !location.is_active && (
                        <Badge variant="destructive" className="ml-2 text-xs">
                          Needs Reassignment
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-gray-600">
                      Created: {new Date(location.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Edit Location Dialog */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Edit Location</DialogTitle>
              <DialogDescription>Update location information and settings</DialogDescription>
            </DialogHeader>
            {selectedLocation && <EditLocationForm location={selectedLocation} onSuccess={handleLocationUpdated} />}
          </DialogContent>
        </Dialog>

        {/* Staff Management Dialog */}
        {selectedLocation && (
          <LocationStaffDialog
            open={showStaffDialog}
            onOpenChange={setShowStaffDialog}
            location={selectedLocation}
            onUpdate={loadLocations}
          />
        )}
      </div>
    </DashboardLayout>
  )
}
