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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/hooks/use-toast"
import {
  MapPin,
  Phone,
  Mail,
  Users,
  Activity,
  DollarSign,
  Clock,
  Plus,
  Minus,
  Save,
  Edit2,
  X,
  History,
  Copy,
  Trash2,
  AlertCircle,
  TrendingUp,
  Calendar,
} from "lucide-react"
import {
  type Location,
  type UserProfile,
  type Treatment,
  type LocationTreatment,
  type LocationTreatmentPriceHistory,
  updateLocation,
  getLocationTreatments,
  getAvailableTreatments,
  updateLocationTreatments,
  addTreatmentToLocation,
  removeTreatmentFromLocation,
  getLocationStaff,
  getUnassignedUsers,
  assignUserToLocation,
  removeUserFromLocation,
  getLocationTreatmentPriceHistory,
  copyTreatmentsBetweenLocations,
  getAllLocations,
  calculateFinalPrice,
  calculateFinalDuration,
} from "@/lib/locations"
import { supabase } from "@/supabase"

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
  const [locationStaff, setLocationStaff] = useState<UserProfile[]>([])
  const [unassignedUsers, setUnassignedUsers] = useState<UserProfile[]>([])
  const [priceHistory, setPriceHistory] = useState<LocationTreatmentPriceHistory[]>([])
  const [allLocations, setAllLocations] = useState<Location[]>([])
  const [copyFromLocationId, setCopyFromLocationId] = useState<string>("")

  const [editingHours, setEditingHours] = useState(false)
  const [locationHours, setLocationHours] = useState<any[]>([])
  const [hoursUpdates, setHoursUpdates] = useState<Record<number, any>>({})

  // Stats
  const [locationStats, setLocationStats] = useState({
    totalTreatments: 0,
    activeTreatments: 0,
    inactiveTreatments: 0,
    totalStaff: 0,
    activeStaff: 0,
  })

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

  // Treatment updates - simplified to only track is_active
  const [treatmentUpdates, setTreatmentUpdates] = useState<
    Record<
      string,
      {
        is_active: boolean
        price_adjustment: number
        price: number | null
        duration_minutes: number | null
      }
    >
  >({})

  const DAYS_OF_WEEK = [
    { value: 1, label: "Monday" },
    { value: 2, label: "Tuesday" },
    { value: 3, label: "Wednesday" },
    { value: 4, label: "Thursday" },
    { value: 5, label: "Friday" },
    { value: 6, label: "Saturday" },
    { value: 0, label: "Sunday" },
  ]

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
      const [treatments, available, staff, unassigned, history, locations, hours] = await Promise.all([
        getLocationTreatments(location.id),
        getAvailableTreatments(location.id),
        getLocationStaff(location.id),
        getUnassignedUsers(),
        getLocationTreatmentPriceHistory(location.id),
        getAllLocations(),
        // Load operating hours
        supabase
          .from("location_operating_hours")
          .select("*")
          .eq("location_id", location.id)
          .order("day_of_week"),
      ])

      setLocationTreatments(treatments)
      setAvailableTreatments(available)
      setLocationStaff(staff)
      setUnassignedUsers(unassigned)
      setPriceHistory(history)
      setLocationHours(hours.data || [])

      // Filter out current location from copy options
      if (locations.success && locations.locations) {
        setAllLocations(locations.locations.filter((l) => l.id !== location.id && l.is_active))
      }

      // Calculate stats
      const stats = {
        totalTreatments: treatments.length,
        activeTreatments: treatments.filter((t) => t.is_active).length,
        inactiveTreatments: treatments.filter((t) => !t.is_active).length,
        totalStaff: staff.length,
        activeStaff: staff.filter((s) => s.is_active).length,
      }
      setLocationStats(stats)

      // Initialize treatment updates with existing data
      const updates: Record<string, any> = {}
      treatments.forEach((lt) => {
        updates[lt.treatment_id] = {
          is_active: lt.is_active,
          price_adjustment: lt.price_adjustment || 0,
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

  const handleHoursChange = (dayOfWeek: number, field: string, value: any) => {
    setHoursUpdates((prev) => ({
      ...prev,
      [dayOfWeek]: {
        ...prev[dayOfWeek],
        day_of_week: dayOfWeek,
        location_id: location.id,
        [field]: value,
      },
    }))
  }

  const handleSaveHours = async () => {
    if (!location) return

    setLoading(true)
    try {
      for (const [dayOfWeek, hours] of Object.entries(hoursUpdates)) {
        const { error } = await supabase.from("location_operating_hours").upsert({
          location_id: location.id,
          day_of_week: Number.parseInt(dayOfWeek),
          is_closed: hours.is_closed || false,
          open_time: hours.open_time || "09:00:00",
          close_time: hours.close_time || "18:00:00",
          updated_at: new Date().toISOString(),
        })

        if (error) throw error
      }

      await loadLocationData()
      setEditingHours(false)
      setHoursUpdates({})
      toast({
        title: "Success",
        description: "Operating hours updated successfully",
      })
    } catch (error) {
      console.error("Error updating hours:", error)
      toast({
        title: "Error",
        description: "Failed to update operating hours",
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

  const handleTreatmentToggle = (treatmentId: string, field: "is_active", value: boolean) => {
    setTreatmentUpdates((prev) => {
      const current = prev[treatmentId] || {
        is_active: false,
        price_adjustment: 0,
        price: null,
        duration_minutes: null,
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

  const handleAddTreatment = async (treatmentId: string) => {
    if (!location) return

    setLoading(true)
    try {
      const result = await addTreatmentToLocation(location.id, treatmentId, {
        is_active: false,
        price_adjustment: 0,
        price: null,
        duration_minutes: null,
      })

      if (result.success) {
        await loadLocationData()
        toast({
          title: "Success",
          description: "Treatment added to location",
        })
      } else {
        throw new Error(result.error || "Failed to add treatment")
      }
    } catch (error) {
      console.error("Error adding treatment:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add treatment",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveTreatment = async (treatmentId: string) => {
    if (!location) return

    setLoading(true)
    try {
      const result = await removeTreatmentFromLocation(location.id, treatmentId)
      if (result.success) {
        await loadLocationData()
        toast({
          title: "Success",
          description: "Treatment removed from location",
        })
      } else {
        throw new Error(result.error || "Failed to remove treatment")
      }
    } catch (error) {
      console.error("Error removing treatment:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to remove treatment",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSaveTreatments = async () => {
    if (!location) return

    setLoading(true)
    try {
      const updates = Object.entries(treatmentUpdates).map(([treatmentId, data]) => ({
        treatment_id: treatmentId,
        is_active: data.is_active,
        price_adjustment: data.price_adjustment,
        price: data.price,
        duration_minutes: data.duration_minutes,
      }))

      const result = await updateLocationTreatments(location.id, updates)
      if (result.success) {
        await loadLocationData()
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

  const handleCopyTreatments = async () => {
    if (!location || !copyFromLocationId) return

    setLoading(true)
    try {
      const result = await copyTreatmentsBetweenLocations({
        from_location_id: copyFromLocationId,
        to_location_id: location.id,
        copy_settings: {
          copy_pricing: true,
          copy_duration: true,
          copy_status: false, // Don't copy active status
          overwrite_existing: false,
        },
      })

      if (result.success) {
        await loadLocationData()
        toast({
          title: "Success",
          description: `Copied ${result.copied_count || 0} treatments successfully`,
        })
        setCopyFromLocationId("")
      } else {
        throw new Error(result.error || "Failed to copy treatments")
      }
    } catch (error) {
      console.error("Error copying treatments:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to copy treatments",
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
        await loadLocationData()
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
        await loadLocationData()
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

  const formatTime = (timeString: string | undefined) => {
    if (!timeString) return "Not set"
    const [hours, minutes] = timeString.slice(0, 5).split(":")
    const period = Number.parseInt(hours) < 12 ? "AM" : "PM"
    const formattedHours = Number.parseInt(hours) % 12 || 12
    return `${formattedHours}:${minutes} ${period}`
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
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="staff">Staff ({locationStats.totalStaff})</TabsTrigger>
            <TabsTrigger value="treatments">
              Treatments ({locationStats.activeTreatments}/{locationStats.totalTreatments})
            </TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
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
                            <p className="text-2xl font-bold">{locationStats.totalStaff}</p>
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
                            <p className="text-sm font-medium">Inactive</p>
                            <p className="text-2xl font-bold">{locationStats.inactiveTreatments}</p>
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

                  {/* Location Operating Hours */}
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle>Operating Hours</CardTitle>
                        <CardDescription>Set the operating hours for each day of the week</CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingHours(!editingHours)}
                        disabled={loading}
                      >
                        {editingHours ? <X className="h-4 w-4" /> : <Edit2 className="h-4 w-4" />}
                        {editingHours ? "Cancel" : "Edit Hours"}
                      </Button>
                    </CardHeader>
                    <CardContent>
                      {editingHours ? (
                        <div className="space-y-4">
                          {DAYS_OF_WEEK.map((day) => {
                            const dayHours = locationHours.find((h) => h.day_of_week === day.value)
                            return (
                              <div key={day.value} className="flex items-center gap-4 p-3 border rounded-lg">
                                <div className="w-24 font-medium">{day.label}</div>
                                <div className="flex items-center gap-2">
                                  <Switch
                                    checked={!dayHours?.is_closed}
                                    onCheckedChange={(checked) => handleHoursChange(day.value, "is_closed", !checked)}
                                  />
                                  <span className="text-sm">Open</span>
                                </div>
                                {!dayHours?.is_closed && (
                                  <>
                                    <div className="flex items-center gap-2">
                                      <Label className="text-sm">Open:</Label>
                                      <Input
                                        type="time"
                                        value={dayHours?.open_time?.slice(0, 5) || "09:00"}
                                        onChange={(e) =>
                                          handleHoursChange(day.value, "open_time", e.target.value + ":00")
                                        }
                                        className="w-24"
                                      />
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Label className="text-sm">Close:</Label>
                                      <Input
                                        type="time"
                                        value={dayHours?.close_time?.slice(0, 5) || "18:00"}
                                        onChange={(e) =>
                                          handleHoursChange(day.value, "close_time", e.target.value + ":00")
                                        }
                                        className="w-24"
                                      />
                                    </div>
                                  </>
                                )}
                              </div>
                            )
                          })}
                          <div className="flex justify-end">
                            <Button onClick={handleSaveHours} disabled={loading}>
                              <Save className="h-4 w-4 mr-2" />
                              Save Hours
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {DAYS_OF_WEEK.map((day) => {
                            const dayHours = locationHours.find((h) => h.day_of_week === day.value)
                            return (
                              <div key={day.value} className="flex items-center justify-between p-2 border rounded">
                                <span className="font-medium">{day.label}</span>
                                <div>
                                  {dayHours?.is_closed ? (
                                    <Badge variant="secondary">Closed</Badge>
                                  ) : dayHours ? (
                                    <span className="text-sm">
                                      {formatTime(dayHours.open_time)} - {formatTime(dayHours.close_time)}
                                    </span>
                                  ) : (
                                    <Badge variant="outline">Not set</Badge>
                                  )}
                                </div>
                              </div>
                            )
                          })}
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
                  {/* Header with Copy and Save */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">Treatment Configuration</h3>
                      <p className="text-sm text-muted-foreground">
                        Configure treatments for this location with custom pricing and duration
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select value={copyFromLocationId} onValueChange={setCopyFromLocationId}>
                        <SelectTrigger className="w-48">
                          <SelectValue placeholder="Copy from location..." />
                        </SelectTrigger>
                        <SelectContent>
                          {allLocations.map((loc) => (
                            <SelectItem key={loc.id} value={loc.id}>
                              {loc.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {copyFromLocationId && (
                        <Button variant="outline" onClick={handleCopyTreatments} disabled={loading}>
                          <Copy className="h-4 w-4 mr-2" />
                          Copy
                        </Button>
                      )}
                      <Button onClick={handleSaveTreatments} disabled={loading}>
                        <Save className="h-4 w-4 mr-2" />
                        Save Changes
                      </Button>
                    </div>
                  </div>

                  {/* Available Treatments to Add */}
                  {availableTreatments.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Available Treatments</CardTitle>
                        <CardDescription>Treatments not yet configured for this location</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {availableTreatments.map((treatment) => (
                            <div key={treatment.id} className="flex items-center justify-between p-3 border rounded-lg">
                              <div className="flex items-center gap-3">
                                <div>
                                  <p className="font-medium">{treatment.name}</p>
                                  <p className="text-sm text-muted-foreground">
                                    ${treatment.base_price} • {treatment.duration} min
                                  </p>
                                </div>
                                {treatment.category && (
                                  <Badge
                                    variant="secondary"
                                    style={{ backgroundColor: treatment.category.color + "20" }}
                                  >
                                    {treatment.category.name}
                                  </Badge>
                                )}
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleAddTreatment(treatment.id)}
                                disabled={loading}
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add
                              </Button>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Configured Treatments */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Configured Treatments</CardTitle>
                      <CardDescription>Treatments configured for this location</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {locationTreatments.length === 0 ? (
                        <p className="text-muted-foreground text-center py-4">No treatments configured yet</p>
                      ) : (
                        <div className="space-y-3">
                          {locationTreatments.map((locationTreatment) => {
                            const treatment = locationTreatment.treatments
                            if (!treatment) return null

                            const updates = treatmentUpdates[treatment.id] || {
                              is_active: locationTreatment.is_active,
                              price_adjustment: locationTreatment.price_adjustment || 0,
                              price: locationTreatment.price,
                              duration_minutes: locationTreatment.duration_minutes,
                            }

                            const finalPrice = calculateFinalPrice(treatment, {
                              ...locationTreatment,
                              price: updates.price,
                              price_adjustment: updates.price_adjustment,
                            } as any)

                            const finalDuration = calculateFinalDuration(treatment, {
                              ...locationTreatment,
                              duration_minutes: updates.duration_minutes,
                            } as any)

                            return (
                              <Card
                                key={treatment.id}
                                className={`${updates.is_active ? "border-green-200 bg-green-50" : "border-gray-200"}`}
                              >
                                <CardContent className="p-4">
                                  <div className="space-y-4">
                                    {/* Header */}
                                    <div className="flex items-start justify-between">
                                      <div className="flex items-start gap-3">
                                        <div className="flex flex-col gap-2">
                                          <div className="flex items-center gap-2">
                                            <Switch
                                              checked={updates.is_active}
                                              onCheckedChange={(checked) =>
                                                handleTreatmentToggle(treatment.id, "is_active", checked)
                                              }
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
                                            {updates.is_active ? (
                                              <Badge variant="default" className="bg-green-600">
                                                Active
                                              </Badge>
                                            ) : (
                                              <Badge variant="outline" className="text-gray-500">
                                                Inactive
                                              </Badge>
                                            )}
                                          </div>
                                          {treatment.description && (
                                            <p className="text-sm text-muted-foreground mt-1">
                                              {treatment.description}
                                            </p>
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
                                      <div className="flex items-center gap-2">
                                        <div className="text-right">
                                          <div className="text-lg font-bold text-green-600">${finalPrice}</div>
                                          <div className="text-sm text-muted-foreground">{finalDuration} min</div>
                                          <div className="text-xs text-muted-foreground">Final Price & Duration</div>
                                        </div>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => handleRemoveTreatment(treatment.id)}
                                          disabled={loading}
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </div>

                                    {/* Configuration options */}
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
                                        <p className="text-xs text-muted-foreground">
                                          Leave empty to use base duration
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            )
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="history" className="mt-0 h-full">
              <ScrollArea className="h-[500px] pr-4">
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <History className="h-4 w-4" />
                        Pricing History
                      </CardTitle>
                      <CardDescription>Recent changes to treatment pricing and configuration</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {priceHistory.length === 0 ? (
                        <p className="text-muted-foreground text-center py-4">No pricing history available</p>
                      ) : (
                        <div className="space-y-3">
                          {priceHistory.map((entry) => (
                            <div key={entry.id} className="flex items-start gap-3 p-3 border rounded-lg">
                              <div className="flex-shrink-0">
                                {entry.change_type === "price_update" && (
                                  <DollarSign className="h-4 w-4 text-blue-500" />
                                )}
                                {entry.change_type === "adjustment_update" && (
                                  <TrendingUp className="h-4 w-4 text-green-500" />
                                )}
                                {entry.change_type === "duration_update" && (
                                  <Clock className="h-4 w-4 text-purple-500" />
                                )}
                                {entry.change_type === "activation" && <Activity className="h-4 w-4 text-green-500" />}
                                {entry.change_type === "deactivation" && (
                                  <AlertCircle className="h-4 w-4 text-red-500" />
                                )}
                                {entry.change_type === "initial_setup" && <Plus className="h-4 w-4 text-blue-500" />}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <p className="font-medium text-sm">
                                    {entry.change_type.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                                  </p>
                                  <Badge variant="outline" className="text-xs">
                                    {entry.change_type}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground mt-1">
                                  {entry.reason || "No reason provided"}
                                </p>
                                <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    {new Date(entry.changed_at).toLocaleDateString()}{" "}
                                    {new Date(entry.changed_at).toLocaleTimeString()}
                                  </span>
                                  {entry.user_profile && <span>by {entry.user_profile.full_name}</span>}
                                </div>
                                {/* Show change details */}
                                {entry.change_type === "price_update" && (
                                  <div className="text-xs text-muted-foreground mt-1">
                                    ${entry.old_price || "N/A"} → ${entry.new_price || "N/A"}
                                  </div>
                                )}
                                {entry.change_type === "adjustment_update" && (
                                  <div className="text-xs text-muted-foreground mt-1">
                                    ${entry.old_price_adjustment} → ${entry.new_price_adjustment}
                                  </div>
                                )}
                                {entry.change_type === "duration_update" && (
                                  <div className="text-xs text-muted-foreground mt-1">
                                    {entry.old_duration_minutes || "Base"} min → {entry.new_duration_minutes || "Base"}{" "}
                                    min
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </ScrollArea>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
