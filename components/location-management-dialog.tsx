"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import {
  Clock,
  Users,
  Settings,
  Save,
  X,
  Edit,
  AlertCircle,
  CheckCircle,
  Building,
  Calendar,
  DollarSign,
  Activity,
  BarChart3,
  UserPlus,
  UserMinus,
  RefreshCw,
} from "lucide-react"
import {
  getLocationById,
  updateLocation,
  getLocationStaff,
  getLocationTreatments,
  getLocationAddons,
  assignUserToLocation,
  removeUserFromLocation,
  getUnassignedUsers,
  updateLocationTreatment,
  type Location,
  type StaffMember,
  type UserProfile,
  type LocationTreatment,
  type LocationAddon,
} from "@/lib/locations"

interface LocationManagementDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  locationId: string | null
  onLocationUpdated: () => void
}

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  treatment_categories: string
  is_active: boolean
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  treatment_categories: string
  is_active: boolean
}

export function LocationManagementDialog({
  open,
  onOpenChange,
  locationId,
  onLocationUpdated,
}: LocationManagementDialogProps) {
  const [location, setLocation] = useState<Location | null>(null)
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [allTreatments, setAllTreatments] = useState<Treatment[]>([])
  const [allAddons, setAllAddons] = useState<TreatmentAddon[]>([])
  const [locationTreatments, setLocationTreatments] = useState<LocationTreatment[]>([])
  const [locationAddons, setLocationAddons] = useState<LocationAddon[]>([])
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("details")

  // Form states
  const [locationForm, setLocationForm] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    zip_code: "",
    phone: "",
    email: "",
    website: "",
    description: "",
    is_active: true,
  })

  useEffect(() => {
    if (open && locationId) {
      loadLocationData()
    } else if (!open) {
      resetForm()
    }
  }, [open, locationId])

  const resetForm = () => {
    setLocation(null)
    setStaff([])
    setAllTreatments([])
    setAllAddons([])
    setLocationTreatments([])
    setLocationAddons([])
    setAvailableUsers([])
    setError(null)
    setSuccess(null)
    setActiveTab("details")
    setLocationForm({
      name: "",
      address: "",
      city: "",
      state: "",
      zip_code: "",
      phone: "",
      email: "",
      website: "",
      description: "",
      is_active: true,
    })
  }

  const loadLocationData = async () => {
    if (!locationId) return

    setLoading(true)
    setError(null)

    try {
      console.log("Loading location data for:", locationId)

      // Load location details first
      const locationResult = await getLocationById(locationId)
      if (locationResult.success && locationResult.location) {
        const loc = locationResult.location
        setLocation(loc)
        setLocationForm({
          name: loc.name,
          address: loc.address || "",
          city: loc.city || "",
          state: loc.state || "",
          zip_code: loc.zip_code || "",
          phone: loc.phone || "",
          email: loc.email || "",
          website: loc.website || "",
          description: loc.description || "",
          is_active: loc.is_active,
        })
        console.log("Location loaded:", loc.name)
      } else {
        console.error("Failed to load location:", locationResult.error)
        setError(locationResult.error || "Failed to load location")
        return
      }

      // Load staff data
      const staffResult = await getLocationStaff(locationId)
      if (staffResult.success) {
        setStaff(staffResult.staff || [])
        console.log("Staff loaded:", staffResult.staff?.length || 0)
      } else {
        console.error("Failed to load staff:", staffResult.error)
      }

      // Load location treatments
      const locationTreatmentsResult = await getLocationTreatments(locationId)
      if (locationTreatmentsResult.success) {
        setLocationTreatments(locationTreatmentsResult.treatments || [])
        console.log("Location treatments loaded:", locationTreatmentsResult.treatments?.length || 0)
      } else {
        console.error("Failed to load location treatments:", locationTreatmentsResult.error)
      }

      // Load location addons
      const locationAddonsResult = await getLocationAddons(locationId)
      if (locationAddonsResult.success) {
        setLocationAddons(locationAddonsResult.addons || [])
        console.log("Location addons loaded:", locationAddonsResult.addons?.length || 0)
      } else {
        console.error("Failed to load location addons:", locationAddonsResult.error)
      }

      // Load available users
      const availableUsersResult = await getUnassignedUsers()
      if (availableUsersResult.success) {
        setAvailableUsers(availableUsersResult.users || [])
        console.log("Available users loaded:", availableUsersResult.users?.length || 0)
      } else {
        console.error("Failed to load available users:", availableUsersResult.error)
      }

      // Create mock treatments data for now since we don't have getAllTreatments working
      const mockTreatments: Treatment[] = [
        {
          id: "1",
          name: "HydraFacial",
          description: "Deep cleansing and hydrating facial treatment",
          base_price: 150,
          duration: 60,
          treatment_categories: "facial",
          is_active: true,
        },
        {
          id: "2",
          name: "Chemical Peel",
          description: "Exfoliating treatment for skin renewal",
          base_price: 120,
          duration: 45,
          treatment_categories: "facial",
          is_active: true,
        },
        {
          id: "3",
          name: "Microneedling",
          description: "Collagen induction therapy",
          base_price: 200,
          duration: 90,
          treatment_categories: "advanced",
          is_active: true,
        },
        {
          id: "4",
          name: "LED Light Therapy",
          description: "Anti-aging light treatment",
          base_price: 80,
          duration: 30,
          treatment_categories: "therapy",
          is_active: true,
        },
        {
          id: "5",
          name: "Dermaplaning",
          description: "Exfoliation and hair removal",
          base_price: 100,
          duration: 45,
          treatment_categories: "facial",
          is_active: true,
        },
      ]

      setAllTreatments(mockTreatments)
      console.log("Mock treatments loaded:", mockTreatments.length)
    } catch (err) {
      console.error("Error loading location data:", err)
      setError("Failed to load location data")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveLocation = async () => {
    if (!locationId) return

    setSaving(true)
    setError(null)
    setSuccess(null)

    try {
      const result = await updateLocation(locationId, locationForm)
      if (result.success) {
        setSuccess("Location updated successfully!")
        onLocationUpdated()
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(result.error || "Failed to update location")
      }
    } catch (err) {
      setError("Failed to update location")
    } finally {
      setSaving(false)
    }
  }

  const handleAssignStaff = async (userId: string) => {
    if (!locationId) return

    try {
      const result = await assignUserToLocation(userId, locationId)
      if (result.success) {
        setSuccess("Staff assigned successfully!")
        loadLocationData() // Reload data
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(result.error || "Failed to assign staff")
      }
    } catch (err) {
      setError("Failed to assign staff")
    }
  }

  const handleRemoveStaff = async (userId: string, staffName: string) => {
    if (!locationId) return
    if (!confirm(`Remove ${staffName} from this location?`)) return

    try {
      const result = await removeUserFromLocation(userId, locationId)
      if (result.success) {
        setSuccess("Staff removed successfully!")
        loadLocationData() // Reload data
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(result.error || "Failed to remove staff")
      }
    } catch (err) {
      setError("Failed to remove staff")
    }
  }

  const handleTreatmentToggle = async (treatmentId: string, isActive: boolean) => {
    if (!locationId) return

    try {
      const result = await updateLocationTreatment(locationId, treatmentId, { is_active: isActive })
      if (result.success) {
        // Update local state immediately for better UX
        setLocationTreatments((prev) => {
          const existing = prev.find((lt) => lt.treatment_id === treatmentId)
          if (existing) {
            return prev.map((lt) => (lt.treatment_id === treatmentId ? { ...lt, is_active: isActive } : lt))
          } else {
            // Create new location treatment entry
            return [
              ...prev,
              {
                id: `temp-${treatmentId}`,
                location_id: locationId,
                treatment_id: treatmentId,
                is_active: isActive,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
            ]
          }
        })
        setSuccess(`Treatment ${isActive ? "enabled" : "disabled"} successfully!`)
        setTimeout(() => setSuccess(null), 2000)
      } else {
        setError(result.error || "Failed to update treatment")
      }
    } catch (err) {
      setError("Failed to update treatment")
    }
  }

  const getLocationTreatment = (treatmentId: string) => {
    return locationTreatments.find((lt) => lt.treatment_id === treatmentId)
  }

  const getLocationAddon = (addonId: string) => {
    return locationAddons.find((la) => la.addon_id === addonId)
  }

  if (!open || !locationId) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[100vw] max-h-[100vh] w-full h-full p-0 gap-0">
        <div className="flex flex-col h-full">
          {/* Header */}
          <DialogHeader className="flex-shrink-0 px-6 py-4 border-b bg-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Building className="h-6 w-6 text-blue-600" />
                <div>
                  <DialogTitle className="text-xl font-semibold">{location?.name || "Loading..."}</DialogTitle>
                  <p className="text-sm text-gray-600 mt-1">
                    {location ? `${location.city}, ${location.state}` : "Location Management"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {location?.is_active ? (
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    Active
                  </Badge>
                ) : (
                  <Badge variant="secondary">Inactive</Badge>
                )}
                <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} className="h-8 w-8 p-0">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </DialogHeader>

          {/* Content */}
          <div className="flex-1 overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
                  <p className="text-gray-600">Loading location data...</p>
                </div>
              </div>
            ) : (
              <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
                <TabsList className="flex-shrink-0 grid w-full grid-cols-4 mx-6 mt-4">
                  <TabsTrigger value="details" className="flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    Details
                  </TabsTrigger>
                  <TabsTrigger value="treatments" className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Treatments ({locationTreatments.filter((t) => t.is_active).length})
                  </TabsTrigger>
                  <TabsTrigger value="staff" className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Staff ({staff.length})
                  </TabsTrigger>
                  <TabsTrigger value="analytics" className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    Analytics
                  </TabsTrigger>
                </TabsList>

                <div className="flex-1 overflow-y-auto px-6 py-4">
                  {/* Messages */}
                  {error && (
                    <Alert variant="destructive" className="mb-4">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  {success && (
                    <Alert className="mb-4 border-green-200 bg-green-50">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">{success}</AlertDescription>
                    </Alert>
                  )}

                  {/* Location Details Tab */}
                  <TabsContent value="details" className="mt-0 space-y-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Edit className="h-5 w-5" />
                          Location Information
                        </CardTitle>
                        <CardDescription>Update basic location details and contact information</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="name">Location Name *</Label>
                            <Input
                              id="name"
                              value={locationForm.name}
                              onChange={(e) => setLocationForm({ ...locationForm, name: e.target.value })}
                              placeholder="Enter location name"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="phone">Phone Number</Label>
                            <Input
                              id="phone"
                              value={locationForm.phone}
                              onChange={(e) => setLocationForm({ ...locationForm, phone: e.target.value })}
                              placeholder="(555) 123-4567"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="address">Street Address</Label>
                          <Input
                            id="address"
                            value={locationForm.address}
                            onChange={(e) => setLocationForm({ ...locationForm, address: e.target.value })}
                            placeholder="123 Main Street"
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="city">City</Label>
                            <Input
                              id="city"
                              value={locationForm.city}
                              onChange={(e) => setLocationForm({ ...locationForm, city: e.target.value })}
                              placeholder="Jacksonville"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="state">State</Label>
                            <Input
                              id="state"
                              value={locationForm.state}
                              onChange={(e) => setLocationForm({ ...locationForm, state: e.target.value })}
                              placeholder="FL"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="zip_code">ZIP Code</Label>
                            <Input
                              id="zip_code"
                              value={locationForm.zip_code}
                              onChange={(e) => setLocationForm({ ...locationForm, zip_code: e.target.value })}
                              placeholder="32202"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="email">Email Address</Label>
                            <Input
                              id="email"
                              type="email"
                              value={locationForm.email}
                              onChange={(e) => setLocationForm({ ...locationForm, email: e.target.value })}
                              placeholder="location@jsospa.com"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="website">Website</Label>
                            <Input
                              id="website"
                              value={locationForm.website}
                              onChange={(e) => setLocationForm({ ...locationForm, website: e.target.value })}
                              placeholder="https://jsospa.com"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="description">Description</Label>
                          <Textarea
                            id="description"
                            value={locationForm.description}
                            onChange={(e) => setLocationForm({ ...locationForm, description: e.target.value })}
                            placeholder="Brief description of this location..."
                            rows={3}
                          />
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch
                            id="is_active"
                            checked={locationForm.is_active}
                            onCheckedChange={(checked) => setLocationForm({ ...locationForm, is_active: checked })}
                          />
                          <Label htmlFor="is_active">Location is active</Label>
                        </div>

                        <div className="flex justify-end pt-4">
                          <Button onClick={handleSaveLocation} disabled={saving}>
                            {saving ? (
                              <>
                                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                              </>
                            ) : (
                              <>
                                <Save className="mr-2 h-4 w-4" />
                                Save Changes
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Location Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-blue-600" />
                            <div>
                              <p className="text-sm font-medium">Staff Members</p>
                              <p className="text-2xl font-bold">{staff.length}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2">
                            <Settings className="h-5 w-5 text-green-600" />
                            <div>
                              <p className="text-sm font-medium">Active Treatments</p>
                              <p className="text-2xl font-bold">
                                {locationTreatments.filter((t) => t.is_active).length}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-5 w-5 text-purple-600" />
                            <div>
                              <p className="text-sm font-medium">Created</p>
                              <p className="text-sm font-semibold">
                                {location ? new Date(location.created_at).toLocaleDateString() : "N/A"}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  {/* Treatments Tab */}
                  <TabsContent value="treatments" className="mt-0 space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Settings className="h-5 w-5" />
                          Treatment Configuration
                        </CardTitle>
                        <CardDescription>
                          Manage which treatments are available at this location. Toggle treatments on/off to control
                          availability.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {allTreatments.length === 0 ? (
                          <div className="text-center py-8 text-gray-500">
                            <Settings className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                            <p className="font-medium">No treatments available</p>
                            <p className="text-sm">Add treatments to the system to configure them for this location</p>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {allTreatments.map((treatment) => {
                              const locationTreatment = getLocationTreatment(treatment.id)
                              const isActive = locationTreatment?.is_active ?? false

                              return (
                                <div
                                  key={treatment.id}
                                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                                >
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3">
                                      <div>
                                        <h4 className="font-medium text-gray-900">{treatment.name}</h4>
                                        <p className="text-sm text-gray-600 mt-1">{treatment.description}</p>
                                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                                          <span className="flex items-center gap-1">
                                            <DollarSign className="h-3 w-3" />${treatment.base_price}
                                          </span>
                                          <span className="flex items-center gap-1">
                                            <Clock className="h-3 w-3" />
                                            {treatment.duration} min
                                          </span>
                                          <Badge variant="secondary" className="text-xs">
                                            {treatment.treatment_categories}
                                          </Badge>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    {isActive && (
                                      <Badge variant="default" className="bg-green-100 text-green-800">
                                        Active
                                      </Badge>
                                    )}
                                    <Switch
                                      checked={isActive}
                                      onCheckedChange={(checked) => handleTreatmentToggle(treatment.id, checked)}
                                    />
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Staff Tab */}
                  <TabsContent value="staff" className="mt-0 space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Users className="h-5 w-5" />
                          Staff Management
                        </CardTitle>
                        <CardDescription>Manage staff assignments for this location</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        {/* Current Staff */}
                        <div>
                          <h4 className="font-medium mb-3">Current Staff ({staff.length})</h4>
                          {staff.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                              <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                              <p>No staff assigned to this location</p>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {staff.map((member) => (
                                <div
                                  key={member.user_id}
                                  className="flex items-center justify-between p-3 border rounded-lg"
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                      <span className="text-blue-600 font-medium text-sm">
                                        {member.first_name.charAt(0)}
                                        {member.last_name.charAt(0)}
                                      </span>
                                    </div>
                                    <div>
                                      <p className="font-medium">
                                        {member.first_name} {member.last_name}
                                      </p>
                                      <p className="text-sm text-gray-600">{member.email}</p>
                                      <div className="flex items-center gap-2 mt-1">
                                        <Badge variant="outline">{member.role}</Badge>
                                        {!member.is_active && (
                                          <Badge variant="secondary" className="text-xs">
                                            Inactive
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      handleRemoveStaff(member.user_id, `${member.first_name} ${member.last_name}`)
                                    }
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <UserMinus className="h-4 w-4" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <Separator />

                        {/* Assign New Staff */}
                        <div>
                          <h4 className="font-medium mb-3">Assign New Staff</h4>
                          {availableUsers.length === 0 ? (
                            <div className="text-center py-4 text-gray-500">
                              <UserPlus className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                              <p>No unassigned staff available</p>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {availableUsers.map((user) => (
                                <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                                      <span className="text-gray-600 font-medium text-sm">
                                        {user.first_name.charAt(0)}
                                        {user.last_name.charAt(0)}
                                      </span>
                                    </div>
                                    <div>
                                      <p className="font-medium">
                                        {user.first_name} {user.last_name}
                                      </p>
                                      <p className="text-sm text-gray-600">{user.email}</p>
                                      <Badge variant="outline">{user.role}</Badge>
                                    </div>
                                  </div>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleAssignStaff(user.id)}
                                    className="bg-transparent"
                                  >
                                    <UserPlus className="h-4 w-4 mr-2" />
                                    Assign
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Analytics Tab */}
                  <TabsContent value="analytics" className="mt-0 space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <BarChart3 className="h-5 w-5" />
                          Location Analytics
                        </CardTitle>
                        <CardDescription>Performance metrics and insights for this location</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="text-center py-12 text-gray-500">
                          <Activity className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                          <p className="font-medium">Analytics Coming Soon</p>
                          <p className="text-sm">Detailed performance metrics will be available here</p>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </div>
              </Tabs>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
