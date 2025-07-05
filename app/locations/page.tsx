"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  MapPin,
  Phone,
  Mail,
  ExternalLink,
  Copy,
  Settings,
  Activity,
  TrendingUp,
  Building,
  Globe,
} from "lucide-react"
import {
  createLocation,
  getAllLocations,
  updateLocation,
  deactivateLocation,
  generateSlugFromName,
} from "@/lib/locations"
import { toast } from "@/hooks/use-toast"

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  slug: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingLocation, setEditingLocation] = useState<Location | null>(null)

  const [newLocation, setNewLocation] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    phone: "",
    email: "",
    slug: "",
  })

  useEffect(() => {
    loadLocations()
  }, [])

  const loadLocations = async () => {
    setLoading(true)
    try {
      const result = await getAllLocations()
      if (result.success) {
        setLocations(result.locations || [])
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to load locations",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error loading locations:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const generateSlug = async (name: string) => {
    if (name) {
      const slug = await generateSlugFromName(name)
      setNewLocation((prev) => ({ ...prev, slug }))
    }
  }

  const handleCreateLocation = async () => {
    if (!newLocation.name || !newLocation.city || !newLocation.state) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      const result = await createLocation(newLocation)
      if (result.success) {
        setNewLocation({
          name: "",
          address: "",
          city: "",
          state: "",
          zipCode: "",
          phone: "",
          email: "",
          slug: "",
        })
        setShowCreateDialog(false)
        await loadLocations()
        toast({
          title: "Success",
          description: "Location created successfully",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to create location",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error creating location:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateLocation = async () => {
    if (!editingLocation) return

    setSaving(true)
    try {
      const result = await updateLocation({
        id: editingLocation.id,
        name: editingLocation.name,
        address: editingLocation.address,
        city: editingLocation.city,
        state: editingLocation.state,
        zipCode: editingLocation.zip_code,
        phone: editingLocation.phone,
        email: editingLocation.email,
        slug: editingLocation.slug,
      })
      if (result.success) {
        setEditingLocation(null)
        setShowEditDialog(false)
        await loadLocations()
        toast({
          title: "Success",
          description: "Location updated successfully",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update location",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error updating location:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivateLocation = async (locationId: string) => {
    if (!confirm("Are you sure you want to deactivate this location?")) {
      return
    }

    setSaving(true)
    try {
      const result = await deactivateLocation(locationId)
      if (result.success) {
        await loadLocations()
        toast({
          title: "Success",
          description: "Location deactivated successfully",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to deactivate location",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error deactivating location:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const copyFormUrl = (slug: string) => {
    const url = `${window.location.origin}/first-visit/${slug}`
    navigator.clipboard.writeText(url)
    toast({
      title: "Copied!",
      description: "Form URL copied to clipboard",
    })
  }

  const filteredLocations = locations.filter(
    (location) =>
      location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.state.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const activeLocations = locations.filter((l) => l.is_active)
  const inactiveLocations = locations.filter((l) => !l.is_active)

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <Activity className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p>Loading locations...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">Location Management</h1>
          <p className="text-sm text-gray-600 md:text-base">Manage your spa locations and settings</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Location
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Location</DialogTitle>
              <DialogDescription>Add a new spa location to your network</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Location Name *</Label>
                  <Input
                    id="name"
                    value={newLocation.name}
                    onChange={(e) => {
                      setNewLocation({ ...newLocation, name: e.target.value })
                      generateSlug(e.target.value)
                    }}
                    placeholder="Downtown Spa"
                  />
                </div>
                <div>
                  <Label htmlFor="address">Address *</Label>
                  <Input
                    id="address"
                    value={newLocation.address}
                    onChange={(e) => setNewLocation({ ...newLocation, address: e.target.value })}
                    placeholder="123 Main Street"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      value={newLocation.city}
                      onChange={(e) => setNewLocation({ ...newLocation, city: e.target.value })}
                      placeholder="New York"
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State *</Label>
                    <Input
                      id="state"
                      value={newLocation.state}
                      onChange={(e) => setNewLocation({ ...newLocation, state: e.target.value })}
                      placeholder="NY"
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="zipCode">ZIP Code</Label>
                  <Input
                    id="zipCode"
                    value={newLocation.zipCode}
                    onChange={(e) => setNewLocation({ ...newLocation, zipCode: e.target.value })}
                    placeholder="10001"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={newLocation.phone}
                    onChange={(e) => setNewLocation({ ...newLocation, phone: e.target.value })}
                    placeholder="(555) 123-4567"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newLocation.email}
                    onChange={(e) => setNewLocation({ ...newLocation, email: e.target.value })}
                    placeholder="info@spa.com"
                  />
                </div>
                <div>
                  <Label htmlFor="slug">URL Slug</Label>
                  <Input
                    id="slug"
                    value={newLocation.slug}
                    onChange={(e) => setNewLocation({ ...newLocation, slug: e.target.value })}
                    placeholder="downtown-spa"
                  />
                  <p className="text-xs text-gray-500 mt-1">Used in form URLs (auto-generated from name)</p>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateLocation} disabled={saving}>
                {saving ? "Creating..." : "Create Location"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search locations..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs text-gray-600 md:text-sm">Total Locations</p>
                <p className="text-lg font-bold text-gray-900 md:text-2xl">{locations.length}</p>
              </div>
              <div className="p-2 bg-blue-100 rounded-lg">
                <Building className="h-4 w-4 text-blue-600 md:h-5 md:w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs text-gray-600 md:text-sm">Active</p>
                <p className="text-lg font-bold text-gray-900 md:text-2xl">{activeLocations.length}</p>
              </div>
              <div className="p-2 bg-green-100 rounded-lg">
                <Activity className="h-4 w-4 text-green-600 md:h-5 md:w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs text-gray-600 md:text-sm">Inactive</p>
                <p className="text-lg font-bold text-gray-900 md:text-2xl">{inactiveLocations.length}</p>
              </div>
              <div className="p-2 bg-gray-100 rounded-lg">
                <Globe className="h-4 w-4 text-gray-600 md:h-5 md:w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs text-gray-600 md:text-sm">This Month</p>
                <p className="text-lg font-bold text-gray-900 md:text-2xl">+2</p>
              </div>
              <div className="p-2 bg-purple-100 rounded-lg">
                <TrendingUp className="h-4 w-4 text-purple-600 md:h-5 md:w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Locations Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredLocations.map((location) => (
          <Card key={location.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg leading-tight">{location.name}</CardTitle>
                  <CardDescription className="text-sm mt-1">
                    {location.city}, {location.state}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={location.is_active ? "default" : "secondary"}>
                    {location.is_active ? "Active" : "Inactive"}
                  </Badge>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingLocation(location)
                          setShowEditDialog(true)
                        }}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Location
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => copyFormUrl(location.slug)}>
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Form URL
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <a href={`/admin/locations/${location.id}/treatments`} className="flex items-center">
                          <Settings className="h-4 w-4 mr-2" />
                          Manage Treatments
                        </a>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <a
                          href={`/first-visit/${location.slug}`}
                          target="_blank"
                          className="flex items-center"
                          rel="noreferrer"
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Open Form
                        </a>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-red-600" onClick={() => handleDeactivateLocation(location.id)}>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Deactivate
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-600">{location.address}</span>
                </div>
                {location.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">{location.phone}</span>
                  </div>
                )}
                {location.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">{location.email}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between pt-2 border-t">
                <div className="text-xs text-gray-500">Form: /first-visit/{location.slug}</div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyFormUrl(location.slug)}
                    className="h-7 px-2 text-xs bg-transparent"
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                  <Button size="sm" variant="outline" asChild className="h-7 px-2 text-xs bg-transparent">
                    <a href={`/admin/locations/${location.id}/treatments`}>
                      <Settings className="h-3 w-3" />
                    </a>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredLocations.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg mb-2">No locations found</p>
            <p className="text-sm text-gray-400 mb-6">
              {searchTerm ? "Try adjusting your search" : "Get started by adding your first location"}
            </p>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Location
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Edit Location Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Location</DialogTitle>
            <DialogDescription>Update location information</DialogDescription>
          </DialogHeader>
          {editingLocation && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-name">Location Name *</Label>
                  <Input
                    id="edit-name"
                    value={editingLocation.name}
                    onChange={(e) => setEditingLocation({ ...editingLocation, name: e.target.value })}
                    placeholder="Downtown Spa"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-address">Address *</Label>
                  <Input
                    id="edit-address"
                    value={editingLocation.address}
                    onChange={(e) => setEditingLocation({ ...editingLocation, address: e.target.value })}
                    placeholder="123 Main Street"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="edit-city">City *</Label>
                    <Input
                      id="edit-city"
                      value={editingLocation.city}
                      onChange={(e) => setEditingLocation({ ...editingLocation, city: e.target.value })}
                      placeholder="New York"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-state">State *</Label>
                    <Input
                      id="edit-state"
                      value={editingLocation.state}
                      onChange={(e) => setEditingLocation({ ...editingLocation, state: e.target.value })}
                      placeholder="NY"
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-zipCode">ZIP Code</Label>
                  <Input
                    id="edit-zipCode"
                    value={editingLocation.zip_code}
                    onChange={(e) => setEditingLocation({ ...editingLocation, zip_code: e.target.value })}
                    placeholder="10001"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-phone">Phone</Label>
                  <Input
                    id="edit-phone"
                    value={editingLocation.phone}
                    onChange={(e) => setEditingLocation({ ...editingLocation, phone: e.target.value })}
                    placeholder="(555) 123-4567"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-email">Email</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={editingLocation.email}
                    onChange={(e) => setEditingLocation({ ...editingLocation, email: e.target.value })}
                    placeholder="info@spa.com"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-slug">URL Slug</Label>
                  <Input
                    id="edit-slug"
                    value={editingLocation.slug}
                    onChange={(e) => setEditingLocation({ ...editingLocation, slug: e.target.value })}
                    placeholder="downtown-spa"
                  />
                  <p className="text-xs text-gray-500 mt-1">Used in form URLs</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateLocation} disabled={saving}>
              {saving ? "Updating..." : "Update Location"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
