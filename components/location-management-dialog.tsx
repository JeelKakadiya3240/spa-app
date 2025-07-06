"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/hooks/use-toast"
import { MapPin, Phone, Mail, Users, Activity, DollarSign, Clock, Plus, Minus, Save, Edit2, X } from "lucide-react"
import {
  type Location,
  type LocationTreatment,
  type Treatment,
  type UserProfile,
  updateLocation,
  getLocationTreatments,
  getAvailableTreatments,
  updateLocationTreatments,
  getLocationStats,
  getLocationStaff,
  getUnassignedUsers,
  assignUserToLocation,
  removeUserFromLocation,
} from "@/lib/locations"

interface LocationManagementDialogProps {
  location: Location | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onLocationUpdated?: () => void
}

export function LocationManagementDialog({
  location,
  open,
  onOpenChange,
  onLocationUpdated,
}: LocationManagementDialogProps) {
  const [loading, setLoading] = useState(false)
  const [editingOverview, setEditingOverview] = useState(false)
  const [locationData, setLocationData] = useState<Location | null>(null)
  const [locationTreatments, setLocationTreatments] = useState<LocationTreatment[]>([])
  const [availableTreatments, setAvailableTreatments] = useState<Treatment[]>([])
  const [locationStats, setLocationStats] = useState({
    totalTreatments: 0,
    activeTreatments: 0,
    inactiveTreatments: 0,
  })
  const [locationStaff, setLocationStaff] = useState<UserProfile[]>([])
  const [unassignedUsers, setUnassignedUsers] = useState<UserProfile[]>([])

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    zip_code: "",
    phone: "",
    email: "",
    timezone: "",
  })

  // Treatment states
  const [treatmentUpdates, setTreatmentUpdates] = useState<
    Record<
      string,
      {
        is_active: boolean
        price: number | null
        duration_minutes: number | null
      }
    >
  >({})

  useEffect(() => {
    if (location && open) {
      setLocationData(location)
      setFormData({
        name: location.name || "",
        address: location.address || "",
        city: location.city || "",
        state: location.state || "",
        zip_code: location.zip_code || "",
        phone: location.phone || "",
        email: location.email || "",
        timezone: location.timezone || "",
      })
      loadLocationData()
    }
  }, [location, open])

  const loadLocationData = async () => {
    if (!location) return

    setLoading(true)
    try {
      // Load all data in parallel
      const [treatments, available, stats, staff, unassigned] = await Promise.all([
        getLocationTreatments(location.id),
        getAvailableTreatments(),
        getLocationStats(location.id),
        getLocationStaff(location.id),
        getUnassignedUsers(),
      ])

      setLocationTreatments(treatments)
      setAvailableTreatments(available)
      setLocationStats(stats)
      setLocationStaff(staff)
      setUnassignedUsers(unassigned)

      // Initialize treatment updates
      const updates: Record<string, any> = {}
      treatments.forEach((lt) => {
        updates[lt.treatment_id] = {
          is_active: lt.is_active,
          price: lt.price,
          duration_minutes: lt.duration_minutes,
        }
      })
      setTreatmentUpdates(updates)
    } catch (error) {
      console.error("Error loading location data:", error)
      toast({
        title: "Error",
        description: "Failed to load location data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSaveOverview = async () => {
    if (!location) return

    setLoading(true)
    try {
      const result = await updateLocation(location.id, formData)
      if (result.success) {
        setLocationData(result.location)
        setEditingOverview(false)
        onLocationUpdated?.()
        toast({
          title: "Success",
          description: "Location updated successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error updating location:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update location",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleTreatmentToggle = (treatmentId: string, isActive: boolean) => {
    setTreatmentUpdates((prev) => ({
      ...prev,
      [treatmentId]: {
        ...prev[treatmentId],
        is_active: isActive,
      },
    }))
  }

  const handleTreatmentPriceChange = (treatmentId: string, price: string) => {
    const numPrice = price === "" ? null : Number.parseFloat(price)
    setTreatmentUpdates((prev) => ({
      ...prev,
      [treatmentId]: {
        ...prev[treatmentId],
        price: numPrice,
      },
    }))
  }

  const handleTreatmentDurationChange = (treatmentId: string, duration: string) => {
    const numDuration = duration === "" ? null : Number.parseInt(duration)
    setTreatmentUpdates((prev) => ({
      ...prev,
      [treatmentId]: {
        ...prev[treatmentId],
        duration_minutes: numDuration,
      },
    }))
  }

  const handleSaveTreatments = async () => {
    if (!location) return

    setLoading(true)
    try {
      const updates = Object.entries(treatmentUpdates).map(([treatmentId, data]) => ({
        treatment_id: treatmentId,
        is_active: data.is_active,
        price: data.price,
        duration_minutes: data.duration_minutes,
      }))

      const result = await updateLocationTreatments(location.id, updates)
      if (result.success) {
        await loadLocationData() // Reload data
        toast({
          title: "Success",
          description: "Treatments updated successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error updating treatments:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update treatments",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAssignUser = async (userId: string) => {
    if (!location) return

    setLoading(true)
    try {
      const result = await assignUserToLocation(userId, location.id)
      if (result.success) {
        await loadLocationData() // Reload data
        toast({
          title: "Success",
          description: "User assigned successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error assigning user:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to assign user",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveUser = async (userId: string) => {
    if (!location) return

    setLoading(true)
    try {
      const result = await removeUserFromLocation(userId, location.id)
      if (result.success) {
        await loadLocationData() // Reload data
        toast({
          title: "Success",
          description: "User removed successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error removing user:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to remove user",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  if (!location) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Manage {locationData?.name || location.name}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="overview" className="flex-1 overflow-hidden">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="staff">Staff ({locationStaff.length})</TabsTrigger>
            <TabsTrigger value="treatments">
              Treatments ({locationStats.activeTreatments}/{locationStats.totalTreatments})
            </TabsTrigger>
          </TabsList>

          <div className="mt-4 overflow-hidden flex-1">
            <TabsContent value="overview" className="mt-0 h-full">
              <ScrollArea className="h-[500px] pr-4">
                <div className="space-y-6">
                  {/* Stats Cards */}
                  <div className="grid grid-cols-3 gap-4">
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-blue-500" />
                          <div>
                            <p className="text-sm font-medium">Staff</p>
                            <p className="text-2xl font-bold">{locationStaff.length}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <Activity className="h-4 w-4 text-green-500" />
                          <div>
                            <p className="text-sm font-medium">Active Treatments</p>
                            <p className="text-2xl font-bold">{locationStats.activeTreatments}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-yellow-500" />
                          <div>
                            <p className="text-sm font-medium">Total Treatments</p>
                            <p className="text-2xl font-bold">{locationStats.totalTreatments}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Location Details */}
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle>Location Details</CardTitle>
                        <CardDescription>Basic information about this location</CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingOverview(!editingOverview)}
                        disabled={loading}
                      >
                        {editingOverview ? <X className="h-4 w-4" /> : <Edit2 className="h-4 w-4" />}
                        {editingOverview ? "Cancel" : "Edit"}
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {editingOverview ? (
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="name">Name</Label>
                            <Input
                              id="name"
                              value={formData.name}
                              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="phone">Phone</Label>
                            <Input
                              id="phone"
                              value={formData.phone}
                              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2 col-span-2">
                            <Label htmlFor="address">Address</Label>
                            <Input
                              id="address"
                              value={formData.address}
                              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="city">City</Label>
                            <Input
                              id="city"
                              value={formData.city}
                              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="state">State</Label>
                            <Input
                              id="state"
                              value={formData.state}
                              onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="zip">ZIP Code</Label>
                            <Input
                              id="zip"
                              value={formData.zip_code}
                              onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                              id="email"
                              type="email"
                              value={formData.email}
                              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                          </div>
                          <div className="col-span-2 flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setEditingOverview(false)}>
                              Cancel
                            </Button>
                            <Button onClick={handleSaveOverview} disabled={loading}>
                              <Save className="h-4 w-4 mr-2" />
                              Save Changes
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-4">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="font-medium">{locationData?.address}</p>
                              <p className="text-sm text-muted-foreground">
                                {locationData?.city}, {locationData?.state} {locationData?.zip_code}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <p>{locationData?.phone || "No phone"}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <p>{locationData?.email || "No email"}</p>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="staff" className="mt-0 h-full">
              <ScrollArea className="h-[500px] pr-4">
                <div className="space-y-4">
                  {/* Current Staff */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Current Staff ({locationStaff.length})</CardTitle>
                      <CardDescription>Staff members assigned to this location</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {locationStaff.length === 0 ? (
                        <p className="text-muted-foreground text-center py-4">No staff assigned to this location</p>
                      ) : (
                        <div className="space-y-2">
                          {locationStaff.map((staff) => (
                            <div key={staff.id} className="flex items-center justify-between p-3 border rounded-lg">
                              <div className="flex items-center gap-3">
                                <div>
                                  <p className="font-medium">{staff.full_name}</p>
                                  <p className="text-sm text-muted-foreground">{staff.email}</p>
                                </div>
                                <Badge variant="secondary">{staff.role}</Badge>
                                {!staff.is_active && <Badge variant="destructive">Inactive</Badge>}
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRemoveUser(staff.id)}
                                disabled={loading}
                              >
                                <Minus className="h-4 w-4" />
                                Remove
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Available Staff */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Available Staff ({unassignedUsers.length})</CardTitle>
                      <CardDescription>Staff members not assigned to any location</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {unassignedUsers.length === 0 ? (
                        <p className="text-muted-foreground text-center py-4">No unassigned staff available</p>
                      ) : (
                        <div className="space-y-2">
                          {unassignedUsers.map((user) => (
                            <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                              <div className="flex items-center gap-3">
                                <div>
                                  <p className="font-medium">{user.full_name}</p>
                                  <p className="text-sm text-muted-foreground">{user.email}</p>
                                </div>
                                <Badge variant="secondary">{user.role}</Badge>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleAssignUser(user.id)}
                                disabled={loading}
                              >
                                <Plus className="h-4 w-4" />
                                Assign
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="treatments" className="mt-0 h-full">
              <ScrollArea className="h-[500px] pr-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">Treatment Configuration</h3>
                      <p className="text-sm text-muted-foreground">
                        Enable/disable treatments and set custom pricing for this location
                      </p>
                    </div>
                    <Button onClick={handleSaveTreatments} disabled={loading}>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {availableTreatments.map((treatment) => {
                      const locationTreatment = locationTreatments.find((lt) => lt.treatment_id === treatment.id)
                      const updates = treatmentUpdates[treatment.id] || {
                        is_active: locationTreatment?.is_active || false,
                        price: locationTreatment?.price || treatment.base_price,
                        duration_minutes: locationTreatment?.duration_minutes || treatment.duration,
                      }

                      return (
                        <Card key={treatment.id}>
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <Switch
                                  checked={updates.is_active}
                                  onCheckedChange={(checked) => handleTreatmentToggle(treatment.id, checked)}
                                />
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-medium">{treatment.name}</p>
                                    {treatment.category && (
                                      <Badge
                                        variant="secondary"
                                        style={{ backgroundColor: treatment.category.color + "20" }}
                                      >
                                        {treatment.category.name}
                                      </Badge>
                                    )}
                                  </div>
                                  {treatment.description && (
                                    <p className="text-sm text-muted-foreground">{treatment.description}</p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                                  <Input
                                    type="number"
                                    placeholder={treatment.base_price.toString()}
                                    value={updates.price || ""}
                                    onChange={(e) => handleTreatmentPriceChange(treatment.id, e.target.value)}
                                    className="w-20"
                                    disabled={!updates.is_active}
                                  />
                                </div>
                                <div className="flex items-center gap-2">
                                  <Clock className="h-4 w-4 text-muted-foreground" />
                                  <Input
                                    type="number"
                                    placeholder={treatment.duration.toString()}
                                    value={updates.duration_minutes || ""}
                                    onChange={(e) => handleTreatmentDurationChange(treatment.id, e.target.value)}
                                    className="w-20"
                                    disabled={!updates.is_active}
                                  />
                                  <span className="text-sm text-muted-foreground">min</span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </div>
              </ScrollArea>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
