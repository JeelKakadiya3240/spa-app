"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  ArrowLeft,
  Plus,
  Minus,
  Save,
  Copy,
  Trash2,
  DollarSign,
  Clock,
  Activity,
  AlertCircle,
  History,
  MapPin,
  Settings,
  TrendingUp,
  Loader2,
} from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { DashboardLayout } from "@/components/dashboard-layout"
import {
  getLocationBySlug,
  getLocationTreatments,
  getAvailableTreatments,
  updateLocationTreatments,
  addTreatmentToLocation,
  removeTreatmentFromLocation,
  getLocationTreatmentPriceHistory,
  copyTreatmentsBetweenLocations,
  getAllLocations,
  calculateFinalPrice,
  calculateFinalDuration,
  type Location,
  type LocationTreatment,
  type Treatment,
  type LocationTreatmentUpdate,
  type LocationTreatmentPriceHistory,
} from "@/lib/locations"

function LocationTreatmentPageContent() {
  const params = useParams()
  const router = useRouter()
  const locationSlug = params.locationSlug as string

  const [location, setLocation] = useState<Location | null>(null)
  const [locationTreatments, setLocationTreatments] = useState<LocationTreatment[]>([])
  const [availableTreatments, setAvailableTreatments] = useState<Treatment[]>([])
  const [allLocations, setAllLocations] = useState<Location[]>([])
  const [priceHistory, setPriceHistory] = useState<LocationTreatmentPriceHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [copyFromLocationId, setCopyFromLocationId] = useState<string>("")
  const [error, setError] = useState<string | null>(null)

  // Treatment updates - track changes before saving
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

  // Stats
  const [stats, setStats] = useState({
    totalTreatments: 0,
    activeTreatments: 0,
    inactiveTreatments: 0,
    avgPrice: 0,
  })

  // Debug state
  const [debugInfo, setDebugInfo] = useState<any>(null)

  // Helper function to update stats
  const updateStats = (treatments: LocationTreatment[]) => {
    const totalTreatments = treatments.length
    const activeTreatments = treatments.filter(t => t.is_active).length
    const inactiveTreatments = totalTreatments - activeTreatments
    const avgPrice = treatments.length > 0
      ? treatments.reduce((sum, t) => sum + (t.price || t.treatment?.base_price || 0), 0) / treatments.length
      : 0

    setStats({
      totalTreatments,
      activeTreatments,
      inactiveTreatments,
      avgPrice
    })
  }

  useEffect(() => {
    if (locationSlug) {
      console.log("🔍 [DEBUG] LocationSlug changed:", locationSlug)
      loadLocationData()
    }
  }, [locationSlug])

  // Set up real-time subscriptions for location treatments
  useEffect(() => {
    if (!location?.id) return

    const { createClient } = require("@/lib/supabase")
    const supabase = createClient()

    const subscription = supabase
      .channel(`location-treatments-${location.id}`)
      .on('postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'location_treatments',
          filter: `location_id=eq.${location.id}`
        },
        (payload) => {
          console.log('🔄 Real-time location treatment change:', payload)
          // Reload location treatments when changes occur
          loadLocationTreatments()
        }
      )
      .on('postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'location_treatment_price_history',
          filter: `location_id=eq.${location.id}`
        },
        (payload) => {
          console.log('🔄 Real-time price history change:', payload)
          // Reload price history when changes occur
          loadPriceHistory()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
    }
  }, [location?.id])

  const loadLocationTreatments = async () => {
    if (!location?.id) return

    try {
      const treatments = await getLocationTreatments(location.id)
      setLocationTreatments(treatments)
      updateStats(treatments)
    } catch (err) {
      console.error("Error loading location treatments:", err)
    }
  }

  const loadPriceHistory = async () => {
    if (!location?.id) return

    try {
      const history = await getLocationTreatmentPriceHistory(location.id)
      setPriceHistory(history)
    } catch (err) {
      console.error("Error loading price history:", err)
    }
  }

  const loadLocationData = async () => {
    if (!locationSlug) {
      console.log("❌ [DEBUG] No locationSlug provided")
      return
    }

    console.log("🚀 [DEBUG] Starting loadLocationData for slug:", locationSlug)
    setLoading(true)
    setError(null)

    try {
      // Step 1: Load location details by slug
      console.log("📍 [DEBUG] Step 1: Loading location by slug...")
      const locationResult = await getLocationBySlug(locationSlug)
      console.log("📍 [DEBUG] Location result:", locationResult)

      if (!locationResult.success || !locationResult.location) {
        const errorMsg = locationResult.error || "Location not found"
        console.error("❌ [DEBUG] Location lookup failed:", errorMsg)
        setError(errorMsg)
        return
      }

      const foundLocation = locationResult.location
      console.log("✅ [DEBUG] Location found:", {
        id: foundLocation.id,
        name: foundLocation.name,
        slug: foundLocation.slug,
      })
      setLocation(foundLocation)

      // Step 2: Load all data in parallel using the location ID
      console.log("📊 [DEBUG] Step 2: Loading location data...")
      const locationId = foundLocation.id

      console.log("🔄 [DEBUG] Making parallel requests for locationId:", locationId)
      const [treatments, available, history, locations] = await Promise.all([
        getLocationTreatments(locationId).catch((err) => {
          console.error("❌ [DEBUG] Error loading location treatments:", err)
          return []
        }),
        getAvailableTreatments(locationId).catch((err) => {
          console.error("❌ [DEBUG] Error loading available treatments:", err)
          return []
        }),
        getLocationTreatmentPriceHistory(locationId).catch((err) => {
          console.error("❌ [DEBUG] Error loading price history:", err)
          return []
        }),
        getAllLocations().catch((err) => {
          console.error("❌ [DEBUG] Error loading all locations:", err)
          return { success: false, locations: [] }
        }),
      ])

      console.log("📊 [DEBUG] Data loaded:", {
        treatments: treatments.length,
        available: available.length,
        history: history.length,
        locations: locations.success ? locations.locations?.length : 0,
      })

      // Set debug info
      setDebugInfo({
        locationSlug,
        locationId,
        foundLocation,
        treatmentsCount: treatments.length,
        availableCount: available.length,
        historyCount: history.length,
        treatments: treatments.slice(0, 3), // First 3 for debugging
        available: available.slice(0, 3), // First 3 for debugging
      })

      setLocationTreatments(treatments)
      setAvailableTreatments(available)
      setPriceHistory(history)

      // Filter out current location from copy options
      if (locations.success && locations.locations) {
        setAllLocations(locations.locations.filter((l) => l.id !== locationId && l.is_active))
      }

      // Calculate stats
      const totalTreatments = treatments.length
      const activeTreatments = treatments.filter((t) => t.is_active).length
      const inactiveTreatments = totalTreatments - activeTreatments
      const avgPrice =
        totalTreatments > 0
          ? treatments.reduce((sum, lt) => {
              const treatment = lt.treatment
              if (!treatment) return sum
              return sum + calculateFinalPrice(treatment, lt)
            }, 0) / totalTreatments
          : 0

      console.log("📈 [DEBUG] Calculated stats:", {
        totalTreatments,
        activeTreatments,
        inactiveTreatments,
        avgPrice,
      })

      setStats({
        totalTreatments,
        activeTreatments,
        inactiveTreatments,
        avgPrice,
      })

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
      console.log("🔧 [DEBUG] Treatment updates initialized:", Object.keys(updates).length)
    } catch (error) {
      console.error("❌ [DEBUG] Error in loadLocationData:", error)
      const errorMsg = error instanceof Error ? error.message : "Failed to load location data"
      setError(errorMsg)
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
      console.log("✅ [DEBUG] loadLocationData completed")
    }
  }

  const handleTreatmentToggle = (treatmentId: string, field: "is_active", value: boolean) => {
    console.log("🔄 [DEBUG] Treatment toggle:", { treatmentId, field, value })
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
    console.log("💰 [DEBUG] Price change:", { treatmentId, price, numericPrice })
    setTreatmentUpdates((prev) => ({
      ...prev,
      [treatmentId]: {
        ...prev[treatmentId],
        price: numericPrice,
      },
    }))
  }

  const handlePriceAdjustmentChange = (treatmentId: string, adjustment: number) => {
    console.log("📊 [DEBUG] Price adjustment change:", { treatmentId, adjustment })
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
    console.log("⏱️ [DEBUG] Duration change:", { treatmentId, duration, numericDuration })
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

    console.log("➕ [DEBUG] Adding treatment:", { locationId: location.id, treatmentId })
    setSaving(true)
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
      console.error("❌ [DEBUG] Error adding treatment:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add treatment",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleRemoveTreatment = async (treatmentId: string) => {
    if (!location) return

    console.log("🗑️ [DEBUG] Removing treatment:", { locationId: location.id, treatmentId })
    setSaving(true)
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
      console.error("❌ [DEBUG] Error removing treatment:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to remove treatment",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSaveTreatments = async () => {
    if (!location) return

    console.log("💾 [DEBUG] Saving treatments:", { locationId: location.id, updates: treatmentUpdates })
    setSaving(true)
    try {
      const updates: LocationTreatmentUpdate[] = Object.entries(treatmentUpdates).map(([treatmentId, data]) => ({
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
      console.error("❌ [DEBUG] Error updating treatments:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update treatments",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleCopyTreatments = async () => {
    if (!location || !copyFromLocationId) return

    console.log("📋 [DEBUG] Copying treatments:", { from: copyFromLocationId, to: location.id })
    setSaving(true)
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
      console.error("❌ [DEBUG] Error copying treatments:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to copy treatments",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading location treatments...</p>
          <p className="text-xs text-muted-foreground mt-2">Slug: {locationSlug}</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-500" />
        <h2 className="text-xl font-semibold mb-2">Error Loading Location</h2>
        <p className="text-muted-foreground mb-4">{error}</p>
        <p className="text-xs text-muted-foreground mb-4">Slug: {locationSlug}</p>
        <div className="flex gap-2 justify-center">
          <Button onClick={() => loadLocationData()}>Try Again</Button>
          <Button variant="outline" onClick={() => router.push("/locations")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Locations
          </Button>
        </div>
      </div>
    )
  }

  if (!location) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-500" />
        <h2 className="text-xl font-semibold mb-2">Location Not Found</h2>
        <p className="text-muted-foreground mb-4">The requested location could not be found.</p>
        <p className="text-xs text-muted-foreground mb-4">Slug: {locationSlug}</p>
        <Button onClick={() => router.push("/locations")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Locations
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Debug Info (only in development) */}
      {process.env.NODE_ENV === "development" && debugInfo && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-sm text-yellow-800">Debug Information</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-yellow-700">
            <pre className="whitespace-pre-wrap">{JSON.stringify(debugInfo, null, 2)}</pre>
          </CardContent>
        </Card>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.push("/locations")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Locations
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <MapPin className="h-6 w-6" />
              {location.name} - Treatments
            </h1>
            <p className="text-muted-foreground">
              {location.city}, {location.state} • Configure treatments for this location
            </p>
            <p className="text-xs text-blue-600 font-mono">/{location.slug}/treatments</p>
          </div>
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
            <Button variant="outline" onClick={handleCopyTreatments} disabled={saving}>
              <Copy className="h-4 w-4 mr-2" />
              Copy
            </Button>
          )}
          <Button onClick={handleSaveTreatments} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Total Treatments</p>
                <p className="text-2xl font-bold">{stats.totalTreatments}</p>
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
                <p className="text-2xl font-bold">{stats.activeTreatments}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-sm font-medium">Inactive</p>
                <p className="text-2xl font-bold">{stats.inactiveTreatments}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm font-medium">Avg Price</p>
                <p className="text-2xl font-bold">${stats.avgPrice.toFixed(0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Configured Treatments ({locationTreatments.length})</TabsTrigger>
          <TabsTrigger value="available">Available Treatments ({availableTreatments.length})</TabsTrigger>
          <TabsTrigger value="history">Price History ({priceHistory.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          {locationTreatments.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Settings className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">No treatments configured</h3>
                <p className="text-muted-foreground mb-4">
                  Add treatments from the "Available Treatments" tab to get started.
                </p>
                <p className="text-xs text-muted-foreground">Location ID: {location.id}</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {locationTreatments.map((locationTreatment) => {
                const treatment = locationTreatment.treatment
                if (!treatment) {
                  console.warn("⚠️ [DEBUG] LocationTreatment missing treatment data:", locationTreatment)
                  return null
                }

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
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        {/* Header */}
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-4">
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
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="font-semibold text-lg">{treatment.name}</h3>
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
                                <p className="text-muted-foreground mb-3">{treatment.description}</p>
                              )}
                              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <DollarSign className="h-4 w-4" />
                                  Base: ${treatment.base_price}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-4 w-4" />
                                  Base: {treatment.duration} min
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <div className="text-2xl font-bold text-green-600">${finalPrice}</div>
                              <div className="text-sm text-muted-foreground">{finalDuration} min</div>
                              <div className="text-xs text-muted-foreground">Final Price & Duration</div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRemoveTreatment(treatment.id)}
                              disabled={saving}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        {/* Configuration options */}
                        <div className="grid grid-cols-3 gap-6 pt-4 border-t">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Custom Price ($)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={updates.price || ""}
                              onChange={(e) => handlePriceChange(treatment.id, e.target.value)}
                              placeholder={`Base: $${treatment.base_price}`}
                            />
                            <p className="text-xs text-muted-foreground">Leave empty to use base price + adjustment</p>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Price Adjustment ($)</Label>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePriceAdjustmentChange(treatment.id, updates.price_adjustment - 5)}
                              >
                                <Minus className="h-4 w-4" />
                              </Button>
                              <Input
                                type="number"
                                step="0.01"
                                value={updates.price_adjustment}
                                onChange={(e) =>
                                  handlePriceAdjustmentChange(treatment.id, Number.parseFloat(e.target.value) || 0)
                                }
                                className="text-center"
                              />
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePriceAdjustmentChange(treatment.id, updates.price_adjustment + 5)}
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {updates.price
                                ? "Ignored when custom price is set"
                                : `= $${treatment.base_price + updates.price_adjustment}`}
                            </p>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Custom Duration (min)</Label>
                            <Input
                              type="number"
                              value={updates.duration_minutes || ""}
                              onChange={(e) => handleDurationChange(treatment.id, e.target.value)}
                              placeholder={`Base: ${treatment.duration} min`}
                            />
                            <p className="text-xs text-muted-foreground">Leave empty to use base duration</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="available" className="space-y-4">
          {availableTreatments.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Activity className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">All treatments configured</h3>
                <p className="text-muted-foreground">All available treatments have been added to this location.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {availableTreatments.map((treatment) => (
                <Card key={treatment.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-medium">{treatment.name}</h3>
                          {treatment.category && (
                            <Badge variant="secondary" style={{ backgroundColor: treatment.category.color + "20" }}>
                              {treatment.category.name}
                            </Badge>
                          )}
                        </div>
                        {treatment.description && (
                          <p className="text-sm text-muted-foreground mb-2">{treatment.description}</p>
                        )}
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />${treatment.base_price}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {treatment.duration} min
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddTreatment(treatment.id)}
                        disabled={saving}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add to Location
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Pricing History
              </CardTitle>
              <CardDescription>Recent changes to treatment pricing and configuration</CardDescription>
            </CardHeader>
            <CardContent>
              {priceHistory.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No pricing history available</p>
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-3">
                    {priceHistory.map((entry) => (
                      <div key={entry.id} className="flex items-start gap-3 p-3 border rounded-lg">
                        <div className="flex-shrink-0">
                          {entry.change_type === "price_update" && <DollarSign className="h-4 w-4 text-blue-500" />}
                          {entry.change_type === "adjustment_update" && (
                            <TrendingUp className="h-4 w-4 text-green-500" />
                          )}
                          {entry.change_type === "duration_update" && <Clock className="h-4 w-4 text-purple-500" />}
                          {entry.change_type === "activation" && <Activity className="h-4 w-4 text-green-500" />}
                          {entry.change_type === "deactivation" && <AlertCircle className="h-4 w-4 text-red-500" />}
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
                          <p className="text-sm text-muted-foreground mt-1">{entry.reason || "No reason provided"}</p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                            <span>{new Date(entry.changed_at).toLocaleDateString()}</span>
                            <span>{new Date(entry.changed_at).toLocaleTimeString()}</span>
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
                              {entry.old_duration_minutes || "Base"} min → {entry.new_duration_minutes || "Base"} min
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function LocationTreatmentPage() {
  return (
    <DashboardLayout currentPath="/locations">
      <LocationTreatmentPageContent />
    </DashboardLayout>
  )
}
