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
  type UserProfile,
  updateLocation,
  getLocationTreatments,
  getAvailableTreatments,
  updateLocationTreatments,
  getLocationStaff,
  getUnassignedUsers,
  assignUserToLocation,
  removeUserFromLocation,
} from "@/lib/locations"

interface Treatment {
  id: string
  name: string
  description: string | null
  duration: number
  base_price: number
  treatment_categories: string | null
  is_active: boolean
  category?: {
    id: string
    name: string
    color: string
    icon: string | null
  }
}

interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_available: boolean
  is_active: boolean
  price_adjustment: number
  price: number | null
  duration_minutes: number | null
  treatments?: Treatment
}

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
    availableTreatments: 0,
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

  // Treatment states - using your existing table structure
  const [treatmentUpdates, setTreatmentUpdates] = useState<
    Record<
      string,
      {
        is_available: boolean
        is_active: boolean
        price_adjustment: number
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
      const [treatments, available, staff, unassigned] = await Promise.all([
        getLocationTreatments(location.id),
        getAvailableTreatments(),
        getLocationStaff(location.id),
        getUnassignedUsers(),
      ])

      setLocationTreatments(treatments)
      setAvailableTreatments(available)
      setLocationStaff(staff)
      setUnassignedUsers(unassigned)

      // Calculate stats
      const stats = {
        totalTreatments: treatments.length,
        availableTreatments: treatments.filter((t) => t.is_available).length,
        activeTreatments: treatments.filter((t) => t.is_available && t.is_active).length,
        inactiveTreatments: treatments.filter((t) => !t.is_available || !t.is_active).length,
      }
      setLocationStats(stats)

      // Initialize treatment updates with existing data
      const updates: Record<string, any> = {}

      // First, add all existing location treatments
      treatments.forEach((lt) => {
        updates[lt.treatment_id] = {
          is_available: lt.is_available,
          is_active: lt.is_active,
          price_adjustment: lt.price_adjustment || 0,
          price: lt.price,
          duration_minutes: lt.duration_minutes,
        }
      })

      // Then add treatments that aren't configured yet with defaults
      available.forEach((treatment) => {
        if (!updates[treatment.id]) {
          updates[treatment.id] = {
            is_available: false,
            is_active: false,
            price_adjustment: 0,
            price: null, // Will use base price + adjustment
            duration_minutes: null, // Will use base duration
          }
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
      if (result.success && result.location) {
        setLocationData(result.location)
        setEditingOverview(false)
        onLocationUpdated?.()
        toast({
          title: "Success",
          description: "Location updated successfully",
        })
      } else {
        throw new Error(result.error || "Failed to update location")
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

  const handleTreatmentToggle = (treatmentId: string, field: "is_available" | "is_active", value: boolean) => {
    setTreatmentUpdates((prev) => {
      const current = prev[treatmentId] || {
        is_available: false,
        is_active: false,
        price_adjustment: 0,
        price: null,
        duration_minutes: null,
      }

      // If setting is_active to true, also set is_available to true
      if (field === "is_active" && value === true && !current.is_available) {
        return {
          ...prev,
          [treatmentId]: {
            ...current,
            is_available: true,
            is_active: true,
          },
        }
      }

      // If setting is_available to false, also set is_active to false
      if (field === "is_available" && value === false) {
        return {
          ...prev,
          [treatmentId]: {
            ...current,
            is_available: false,
            is_active: false,
          },
        }
      }

      return {
        ...prev,
        [treatmentId]: {
          ...current,
          [field]: value,
        },
      }
    })
  }

  const handlePriceChange = (treatmentId: string, price: string) => {
    const numericPrice = price === "" ? null : Number.parseFloat(price)
    setTreatmentUpdates((prev) => ({
      ...prev,
      [treatmentId]: {
        ...prev[treatmentId],
        price: numericPrice,
      },
    }))
  }

  const handlePriceAdjustmentChange = (treatmentId: string, adjustment: number) => {
    setTreatmentUpdates((prev) => ({
      ...prev,
      [treatmentId]: {
        ...prev[treatmentId],
        price_adjustment: adjustment,
      },
    }))
  }

  const handleDurationChange = (treatmentId: string, duration: string) => {
    const numericDuration = duration === "" ? null : Number.parseInt(duration)
    setTreatmentUpdates((prev) => ({
      ...prev,
      [treatmentId]: {
        ...prev[treatmentId],
        duration_minutes: numericDuration,
      },
    }))
  }

  const handleSaveTreatments = async () => {
    if (!location) return

    setLoading(true)
    try {
      const updates = Object.entries(treatmentUpdates).map(([treatmentId, data]) => ({
        treatment_id: treatmentId,
        is_available: data.is_available,
        is_active: data.is_active,
        price_adjustment: data.price_adjustment,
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
        throw new Error(result.error || "Failed to update treatments")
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
        throw new Error(result.error || "Failed to assign user")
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
        throw new Error(result.error || "Failed to remove user")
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

  const calculateFinalPrice = (treatment: Treatment, updates: any) => {
    // If custom price is set, use it
    if (updates.price !== null && updates.price !== undefined) {
      return updates.price
    }
    // Otherwise use base price + adjustment
    return treatment.base_price + (updates.price_adjustment || 0)
  }

  const getFinalDuration = (treatment: Treatment, updates: any) => {
    // If custom duration is set, use it
    if (updates.duration_minutes !== null && updates.duration_minutes !== undefined) {
      return updates.duration_minutes
    }
    // Otherwise use base duration
    return treatment.duration
  }

  if (!location) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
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
              Treatments ({locationStats.activeTreatments}/{locationStats.availableTreatments}/
              {locationStats.totalTreatments})
            </TabsTrigger>
          </TabsList>

          <div className="mt-4 overflow-hidden flex-1">
            <TabsContent value="overview" className="mt-0 h-full">
              <ScrollArea className="h-[500px] pr-4">
                <div className="space-y-6">
                  {/* Stats Cards */}
                  <div className="grid grid-cols-4 gap-4">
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
                            <p className="text-sm font-medium">Active</p>
                            <p className="text-2xl font-bold">{locationStats.activeTreatments}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-blue-500" />
                          <div>
                            <p className="text-sm font-medium">Available</p>
                            <p className="text-2xl font-bold">{locationStats.availableTreatments}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-gray-500" />
                          <div>
                            <p className="text-sm font-medium">Total</p>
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
                        Configure treatments for this location with custom pricing and duration
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 bg-green-100 border border-green-300 rounded"></div>
                          <span>Active & Available</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 bg-blue-100 border border-blue-300 rounded"></div>
                          <span>Available Only</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 bg-gray-100 border border-gray-300 rounded"></div>
                          <span>Not Available</span>
                        </div>
                      </div>
                    </div>
                    <Button onClick={handleSaveTreatments} disabled={loading}>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {availableTreatments.map((treatment) => {
                      const updates = treatmentUpdates[treatment.id] || {
                        is_available: false,
                        is_active: false,
                        price_adjustment: 0,
                        price: null,
                        duration_minutes: null,
                      }

                      const finalPrice = calculateFinalPrice(treatment, updates)
                      const finalDuration = getFinalDuration(treatment, updates)

                      // Determine card styling based on status
                      let cardClassName = "border"
                      if (updates.is_available && updates.is_active) {
                        cardClassName = "border-green-200 bg-green-50"
                      } else if (updates.is_available) {
                        cardClassName = "border-blue-200 bg-blue-50"
                      }

                      return (
                        <Card key={treatment.id} className={cardClassName}>
                          <CardContent className="p-4">
                            <div className="space-y-4">
                              {/* Header with treatment info and status */}
                              <div className="flex items-start justify-between">
                                <div className="flex items-start gap-3">
                                  <div className="flex flex-col gap-2">
                                    <div className="flex items-center gap-2">
                                      <Switch
                                        checked={updates.is_available}
                                        onCheckedChange={(checked) =>
                                          handleTreatmentToggle(treatment.id, "is_available", checked)
                                        }
                                      />
                                      <span className="text-sm font-medium">Available</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Switch
                                        checked={updates.is_active}
                                        onCheckedChange={(checked) =>
                                          handleTreatmentToggle(treatment.id, "is_active", checked)
                                        }
                                        disabled={!updates.is_available}
                                      />
                                      <span className="text-sm font-medium">Active</span>
                                    </div>
                                  </div>
                                  <div className="flex-1">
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
                                      {!updates.is_available && (
                                        <Badge variant="outline" className="text-gray-500">
                                          Not Available
                                        </Badge>
                                      )}
                                      {updates.is_available && !updates.is_active && (
                                        <Badge variant="outline" className="text-blue-600">
                                          Available Only
                                        </Badge>
                                      )}
                                      {updates.is_available && updates.is_active && (
                                        <Badge variant="default" className="bg-green-600">
                                          Active
                                        </Badge>
                                      )}
                                    </div>
                                    {treatment.description && (
                                      <p className="text-sm text-muted-foreground mt-1">{treatment.description}</p>
                                    )}
                                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
                                      <span className="flex items-center gap-1">
                                        <DollarSign className="h-3 w-3" />
                                        Base: ${treatment.base_price}
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        Base: {treatment.duration} min
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                {updates.is_available && (
                                  <div className="text-right">
                                    <div className="text-lg font-bold text-green-600">${finalPrice}</div>
                                    <div className="text-sm text-muted-foreground">{finalDuration} min</div>
                                    <div className="text-xs text-muted-foreground">Final Price & Duration</div>
                                  </div>
                                )}
                              </div>

                              {/* Configuration options when available */}
                              {updates.is_available && (
                                <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                                  <div className="space-y-2">
                                    <Label className="text-xs font-medium">Custom Price ($)</Label>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      value={updates.price || ""}
                                      onChange={(e) => handlePriceChange(treatment.id, e.target.value)}
                                      placeholder={`Base: $${treatment.base_price}`}
                                      className="h-8"
                                    />
                                    <p className="text-xs text-muted-foreground">
                                      Leave empty to use base price + adjustment
                                    </p>
                                  </div>
                                  <div className="space-y-2">
                                    <Label className="text-xs font-medium">Price Adjustment ($)</Label>
                                    <div className="flex items-center gap-1">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                          handlePriceAdjustmentChange(treatment.id, updates.price_adjustment - 5)
                                        }
                                        className="h-8 w-8 p-0"
                                      >
                                        <Minus className="h-3 w-3" />
                                      </Button>
                                      <Input
                                        type="number"
                                        step="0.01"
                                        value={updates.price_adjustment}
                                        onChange={(e) =>
                                          handlePriceAdjustmentChange(
                                            treatment.id,
                                            Number.parseFloat(e.target.value) || 0,
                                          )
                                        }
                                        className="h-8 text-center"
                                      />
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                          handlePriceAdjustmentChange(treatment.id, updates.price_adjustment + 5)
                                        }
                                        className="h-8 w-8 p-0"
                                      >
                                        <Plus className="h-3 w-3" />
                                      </Button>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                      {updates.price
                                        ? "Ignored when custom price is set"
                                        : `= $${treatment.base_price + updates.price_adjustment}`}
                                    </p>
                                  </div>
                                  <div className="space-y-2">
                                    <Label className="text-xs font-medium">Custom Duration (min)</Label>
                                    <Input
                                      type="number"
                                      value={updates.duration_minutes || ""}
                                      onChange={(e) => handleDurationChange(treatment.id, e.target.value)}
                                      placeholder={`Base: ${treatment.duration} min`}
                                      className="h-8"
                                    />
                                    <p className="text-xs text-muted-foreground">Leave empty to use base duration</p>
                                  </div>
                                </div>
                              )}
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
