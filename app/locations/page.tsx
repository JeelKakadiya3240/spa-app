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
  ChevronDown,
  X,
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
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [showFilters, setShowFilters] = useState(false)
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
    const filtered = locations.filter((location) => {
      const matchesSearch =
        location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (location.city && location.city.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (location.address && location.address.toLowerCase().includes(searchTerm.toLowerCase()))

      const matchesStatus =
        !statusFilter ||
        (statusFilter === "active" && location.is_active) ||
        (statusFilter === "inactive" && !location.is_active)

      return matchesSearch && matchesStatus
    })
    setFilteredLocations(filtered)
  }, [locations, searchTerm, statusFilter])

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

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("")
  }

  const hasActiveFilters = searchTerm || statusFilter

  return (
    <DashboardLayout currentPath="/locations">
      <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Location Management</h1>
            <p className="text-sm sm:text-base text-gray-600">Manage JSO Spa locations and their details</p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" />
                <span className="sm:inline">Add Location</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[95vw] max-w-lg mx-auto">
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
            className="mx-1"
          >
            {message.type === "warning" && <AlertTriangle className="h-4 w-4" />}
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        {/* Search and Stats */}
        <div className="space-y-4">
          {/* Search and Filters */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <CardTitle className="text-base sm:text-lg">Search & Filters</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="sm:hidden w-full justify-between"
                >
                  <span>Filters</span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${showFilters ? "rotate-180" : ""}`} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search locations..."
                  className="pl-10 h-11"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {/* Filters */}
              <div
                className={`grid gap-3 transition-all duration-200 ${showFilters || "hidden sm:grid"} sm:grid-cols-2`}
              >
                <select
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm h-11"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  disabled={!hasActiveFilters}
                  className="h-11 bg-transparent"
                >
                  {hasActiveFilters && <X className="h-4 w-4 mr-2" />}
                  Clear Filters
                </Button>
              </div>

              {/* Active Filters Display */}
              {hasActiveFilters && (
                <div className="flex flex-wrap gap-2">
                  {searchTerm && (
                    <Badge variant="secondary" className="text-xs">
                      Search: {searchTerm}
                    </Badge>
                  )}
                  {statusFilter && (
                    <Badge variant="secondary" className="text-xs">
                      Status: {statusFilter}
                    </Badge>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <Card>
              <CardContent className="p-3 sm:p-4">
                <div className="text-center">
                  <p className="text-xl sm:text-2xl font-bold text-gray-900">{locations.length}</p>
                  <p className="text-xs sm:text-sm text-gray-600">Total Locations</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 sm:p-4">
                <div className="text-center">
                  <p className="text-xl sm:text-2xl font-bold text-green-600">
                    {locations.filter((l) => l.is_active).length}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-600">Active Locations</p>
                </div>
              </CardContent>
            </Card>
            <Card className="col-span-2 lg:col-span-1">
              <CardContent className="p-3 sm:p-4">
                <div className="text-center">
                  <p className="text-xl sm:text-2xl font-bold text-blue-600">
                    {locations.reduce((sum, l) => sum + l.staff_count, 0)}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-600">Total Staff</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Locations Grid */}
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-8">
              <p className="text-gray-500">Loading locations...</p>
            </div>
          ) : filteredLocations.length === 0 ? (
            <div className="text-center py-8">
              <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No locations found</p>
              {searchTerm && <p className="text-sm text-gray-400 mt-2">Try adjusting your search criteria</p>}
            </div>
          ) : (
            <>
              {/* Desktop Grid View */}
              <div className="hidden lg:grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredLocations.map((location) => (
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
                ))}
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden space-y-3">
                {filteredLocations.map((location) => (
                  <Card key={location.id} className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-blue-600" />
                        <h3 className="font-medium text-sm">{location.name}</h3>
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
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {location.address && (
                        <div className="flex items-start space-x-2 text-xs text-gray-600">
                          <MapPin className="h-3 w-3 mt-0.5" />
                          <span>
                            {location.address}
                            {location.city && `, ${location.city}`}
                            {location.state && `, ${location.state}`}
                            {location.zip_code && ` ${location.zip_code}`}
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                        {location.phone && (
                          <div className="flex items-center space-x-1">
                            <Phone className="h-3 w-3" />
                            <span className="truncate">{location.phone}</span>
                          </div>
                        )}
                        {location.email && (
                          <div className="flex items-center space-x-1">
                            <Mail className="h-3 w-3" />
                            <span className="truncate">{location.email}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center space-x-2 text-xs text-gray-600">
                        <Clock className="h-3 w-3" />
                        <span>{location.timezone}</span>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t">
                        <div className="text-xs">
                          <span className="text-gray-600">Staff: </span>
                          <span className="font-medium">{location.staff_count}</span>
                          {location.staff_count > 0 && !location.is_active && (
                            <Badge variant="destructive" className="ml-1 text-xs">
                              Needs Reassignment
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-gray-600">
                          {new Date(location.created_at).toLocaleDateString()}
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedLocation(location)
                            setShowEditDialog(true)
                          }}
                          className="flex-1 text-xs"
                        >
                          <Edit className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedLocation(location)
                            setShowStaffDialog(true)
                          }}
                          className="flex-1 text-xs"
                        >
                          <Users className="h-3 w-3 mr-1" />
                          Staff
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Edit Location Dialog */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="w-[95vw] max-w-lg mx-auto">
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
