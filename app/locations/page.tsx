"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Plus,
  Search,
  Download,
  MoreHorizontal,
  Edit,
  Trash2,
  MapPin,
  Users,
  Stethoscope,
  Phone,
  Mail,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { toast } from "@/hooks/use-toast"
import { getAllLocationStats, type LocationWithStats } from "@/lib/locations"

export default function LocationsPage() {
  const [locations, setLocations] = useState<LocationWithStats[]>([])
  const [filteredLocations, setFilteredLocations] = useState<LocationWithStats[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingLocation, setEditingLocation] = useState<LocationWithStats | null>(null)
  const [managingStaff, setManagingStaff] = useState<LocationWithStats | null>(null)
  const [managingTreatments, setManagingTreatments] = useState<LocationWithStats | null>(null)

  // Mock user data for layout
  const currentUser = {
    id: "1",
    email: "admin@jsospa.com",
    full_name: "Admin User",
    role: "admin",
  }

  useEffect(() => {
    loadLocations()
  }, [])

  useEffect(() => {
    let filtered = locations

    if (searchTerm) {
      filtered = filtered.filter(
        (location) =>
          location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          location.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (location.address && location.address.toLowerCase().includes(searchTerm.toLowerCase())),
      )
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((location) => (statusFilter === "active" ? location.is_active : !location.is_active))
    }

    setFilteredLocations(filtered)
  }, [locations, searchTerm, statusFilter])

  const loadLocations = async () => {
    try {
      setLoading(true)
      const result = await getAllLocationStats()

      if (result.success && result.stats) {
        setLocations(result.stats.locations_with_stats || [])
      } else {
        console.error("Failed to load locations:", result.error)
        toast({
          title: "Error",
          description: result.error || "Failed to load locations",
          variant: "destructive",
        })
        // Set empty array as fallback
        setLocations([])
      }
    } catch (error) {
      console.error("Error loading locations:", error)
      toast({
        title: "Error",
        description: "Failed to load locations",
        variant: "destructive",
      })
      // Set empty array as fallback
      setLocations([])
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteLocation = (locationId: string) => {
    if (confirm("Are you sure you want to delete this location?")) {
      setLocations((prev) => prev.filter((location) => location.id !== locationId))
      toast({
        title: "Success",
        description: "Location deleted successfully",
      })
    }
  }

  const handleExport = () => {
    const csvContent = [
      ["Name", "Address", "City", "State", "ZIP", "Phone", "Email", "Status", "Staff", "Treatments"],
      ...filteredLocations.map((location) => [
        location.name,
        location.address || "",
        location.city,
        location.state,
        location.zip_code || "",
        location.phone || "",
        location.email || "",
        location.is_active ? "Active" : "Inactive",
        `${location.active_staff}/${location.total_staff}`,
        `${location.active_treatments}/${location.total_treatments}`,
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "locations.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const activeLocations = locations.filter((location) => location.is_active).length
  const totalLocations = locations.length
  const totalStaff = locations.reduce((sum, location) => sum + location.total_staff, 0)
  const totalTreatments = locations.reduce((sum, location) => sum + location.total_treatments, 0)

  if (loading) {
    return (
      <DashboardLayout user={currentUser}>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                <MapPin className="h-8 w-8" />
                Location Management
              </h1>
              <p className="text-muted-foreground">Loading locations...</p>
            </div>
          </div>
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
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
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <MapPin className="h-8 w-8" />
              Location Management
            </h1>
            <p className="text-muted-foreground">Manage spa locations, staff assignments, and services</p>
          </div>
          <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Location
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Location</DialogTitle>
                <DialogDescription>Add a new spa location to your system.</DialogDescription>
              </DialogHeader>
              <div className="p-4">
                <p className="text-sm text-muted-foreground">Location creation form would go here.</p>
                <div className="flex justify-end gap-2 mt-4">
                  <Button variant="outline" onClick={() => setShowCreateForm(false)}>
                    Cancel
                  </Button>
                  <Button onClick={() => setShowCreateForm(false)}>Create Location</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Locations</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalLocations}</div>
              <p className="text-xs text-muted-foreground">{activeLocations} active</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalStaff}</div>
              <p className="text-xs text-muted-foreground">Across all locations</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
              <Stethoscope className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalTreatments}</div>
              <p className="text-xs text-muted-foreground">Available services</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {totalLocations > 0 ? Math.round((activeLocations / totalLocations) * 100) : 0}%
              </div>
              <p className="text-xs text-muted-foreground">Locations active</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div className="flex flex-1 gap-4 items-center">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search locations by name, city, or address..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleExport}>
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Location</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Staff</TableHead>
                    <TableHead>Treatments</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLocations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        <div className="text-muted-foreground">
                          {searchTerm || statusFilter !== "all"
                            ? "No locations found matching your filters."
                            : "No locations found. Create your first location to get started."}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLocations.map((location) => (
                      <TableRow key={location.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{location.name}</div>
                            <div className="text-sm text-muted-foreground">
                              Created {formatDate(location.created_at)}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div>{location.address || "No address"}</div>
                            <div className="text-muted-foreground">
                              {location.city}, {location.state} {location.zip_code || ""}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm space-y-1">
                            {location.phone && (
                              <div className="flex items-center gap-1">
                                <Phone className="h-3 w-3 text-muted-foreground" />
                                {location.phone}
                              </div>
                            )}
                            {location.email && (
                              <div className="flex items-center gap-1">
                                <Mail className="h-3 w-3 text-muted-foreground" />
                                {location.email}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button variant="link" className="p-0 h-auto" onClick={() => setManagingStaff(location)}>
                            <div className="text-sm">
                              <div className="font-medium">{location.total_staff}</div>
                              <div className="text-muted-foreground">{location.active_staff} active</div>
                            </div>
                          </Button>
                        </TableCell>
                        <TableCell>
                          <Button variant="link" className="p-0 h-auto" onClick={() => setManagingTreatments(location)}>
                            <div className="text-sm">
                              <div className="font-medium">{location.total_treatments}</div>
                              <div className="text-muted-foreground">{location.active_treatments} active</div>
                            </div>
                          </Button>
                        </TableCell>
                        <TableCell>
                          <Badge variant={location.is_active ? "default" : "secondary"}>
                            {location.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => setManagingStaff(location)}>
                                <Users className="mr-2 h-4 w-4" />
                                Manage Staff
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setManagingTreatments(location)}>
                                <Stethoscope className="mr-2 h-4 w-4" />
                                Manage Treatments
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setEditingLocation(location)}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit Location
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleDeleteLocation(location.id)}
                                className="text-red-600"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Location
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Results Summary */}
        <div className="text-sm text-muted-foreground">
          Showing {filteredLocations.length} of {totalLocations} locations
        </div>
      </div>

      {/* Dialogs */}
      {editingLocation && (
        <Dialog open={!!editingLocation} onOpenChange={(open) => !open && setEditingLocation(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Location</DialogTitle>
              <DialogDescription>Update the details for {editingLocation.name}.</DialogDescription>
            </DialogHeader>
            <div className="p-4">
              <p className="text-sm text-muted-foreground">Location edit form would go here.</p>
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setEditingLocation(null)}>
                  Cancel
                </Button>
                <Button onClick={() => setEditingLocation(null)}>Update Location</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {managingStaff && (
        <Dialog open={!!managingStaff} onOpenChange={(open) => !open && setManagingStaff(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Manage Staff - {managingStaff.name}</DialogTitle>
              <DialogDescription>Assign and manage staff for this location.</DialogDescription>
            </DialogHeader>
            <div className="p-4">
              <p className="text-sm text-muted-foreground">Staff management interface would go here.</p>
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setManagingStaff(null)}>
                  Close
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {managingTreatments && (
        <Dialog open={!!managingTreatments} onOpenChange={(open) => !open && setManagingTreatments(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Manage Treatments - {managingTreatments.name}</DialogTitle>
              <DialogDescription>Configure available treatments for this location.</DialogDescription>
            </DialogHeader>
            <div className="p-4">
              <p className="text-sm text-muted-foreground">Treatment management interface would go here.</p>
              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setManagingTreatments(null)}>
                  Close
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </DashboardLayout>
  )
}
