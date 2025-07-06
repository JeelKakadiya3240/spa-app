"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { MapPin, Phone, Mail, Clock, DollarSign, Search, AlertCircle, CheckCircle, Loader2, Tag } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import {
  type Location,
  type LocationTreatment,
  type Treatment,
  type LocationTreatmentUpdate,
  getLocationTreatments,
  getAvailableTreatments,
  updateLocationTreatments,
  getLocationStats,
} from "@/lib/locations"

interface LocationManagementDialogProps {
  location: Location | null
  isOpen: boolean
  onClose: () => void
  onLocationUpdated?: () => void
}

interface TreatmentState {
  treatment: Treatment
  isActive: boolean
  price: number | null
  duration: number | null
  hasChanges: boolean
}

export function LocationManagementDialog({
  location,
  isOpen,
  onClose,
  onLocationUpdated,
}: LocationManagementDialogProps) {
  const [activeTab, setActiveTab] = useState("overview")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  // Treatment management state
  const [availableTreatments, setAvailableTreatments] = useState<Treatment[]>([])
  const [locationTreatments, setLocationTreatments] = useState<LocationTreatment[]>([])
  const [treatmentStates, setTreatmentStates] = useState<Map<string, TreatmentState>>(new Map())
  const [stats, setStats] = useState({
    totalTreatments: 0,
    activeTreatments: 0,
    inactiveTreatments: 0,
  })

  // Load data when dialog opens
  useEffect(() => {
    if (isOpen && location) {
      loadLocationData()
    }
  }, [isOpen, location])

  const loadLocationData = async () => {
    if (!location) return

    try {
      setLoading(true)
      console.log("🔄 Loading location data for:", location.name)

      // Load all data concurrently
      const [availableTreatmentsData, locationTreatmentsData, statsData] = await Promise.all([
        getAvailableTreatments(),
        getLocationTreatments(location.id),
        getLocationStats(location.id),
      ])

      console.log("📊 Data loaded:", {
        availableTreatments: availableTreatmentsData.length,
        locationTreatments: locationTreatmentsData.length,
        stats: statsData,
      })

      setAvailableTreatments(availableTreatmentsData)
      setLocationTreatments(locationTreatmentsData)
      setStats(statsData)

      // Initialize treatment states
      const states = new Map<string, TreatmentState>()
      const locationTreatmentMap = new Map(locationTreatmentsData.map((lt) => [lt.treatment_id, lt]))

      availableTreatmentsData.forEach((treatment) => {
        const locationTreatment = locationTreatmentMap.get(treatment.id)
        states.set(treatment.id, {
          treatment,
          isActive: locationTreatment?.is_active || false,
          price: locationTreatment?.price || treatment.base_price,
          duration: locationTreatment?.duration_minutes || treatment.duration,
          hasChanges: false,
        })
      })

      setTreatmentStates(states)
    } catch (error) {
      console.error("❌ Error loading location data:", error)
      toast({
        title: "Error Loading Data",
        description: error instanceof Error ? error.message : "Failed to load location data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const updateTreatmentState = (treatmentId: string, updates: Partial<TreatmentState>) => {
    setTreatmentStates((prev) => {
      const newStates = new Map(prev)
      const currentState = newStates.get(treatmentId)
      if (currentState) {
        newStates.set(treatmentId, {
          ...currentState,
          ...updates,
          hasChanges: true,
        })
      }
      return newStates
    })
  }

  const saveTreatmentChanges = async () => {
    if (!location) return

    try {
      setSaving(true)
      console.log("💾 Saving treatment changes...")

      // Collect all changes
      const updates: LocationTreatmentUpdate[] = []
      treatmentStates.forEach((state, treatmentId) => {
        if (state.hasChanges) {
          updates.push({
            treatment_id: treatmentId,
            is_active: state.isActive,
            price: state.price,
            duration_minutes: state.duration,
          })
        }
      })

      if (updates.length === 0) {
        toast({
          title: "No Changes",
          description: "No changes to save",
        })
        return
      }

      console.log("📝 Saving updates:", updates)
      await updateLocationTreatments(location.id, updates)

      // Reset change flags
      setTreatmentStates((prev) => {
        const newStates = new Map(prev)
        newStates.forEach((state, treatmentId) => {
          if (state.hasChanges) {
            newStates.set(treatmentId, { ...state, hasChanges: false })
          }
        })
        return newStates
      })

      // Reload data to get fresh stats
      await loadLocationData()

      toast({
        title: "Changes Saved",
        description: `Updated ${updates.length} treatment(s) successfully`,
      })

      onLocationUpdated?.()
    } catch (error) {
      console.error("❌ Error saving changes:", error)
      toast({
        title: "Error Saving Changes",
        description: error instanceof Error ? error.message : "Failed to save changes",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const filteredTreatments = Array.from(treatmentStates.values()).filter((state) => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      state.treatment.name.toLowerCase().includes(query) ||
      state.treatment.description?.toLowerCase().includes(query) ||
      state.treatment.category?.name.toLowerCase().includes(query)
    )
  })

  const hasChanges = Array.from(treatmentStates.values()).some((state) => state.hasChanges)

  if (!location) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            {location.name}
          </DialogTitle>
          <DialogDescription>Manage location details and treatment assignments</DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="grid w-full grid-cols-2 flex-shrink-0">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="treatments">
              Treatments ({stats.activeTreatments}/{stats.totalTreatments})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="flex-1 overflow-y-auto p-1">
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Location Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{location.address}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{location.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{location.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={location.is_active ? "default" : "secondary"}>
                        {location.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Treatment Statistics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Total Treatments</span>
                      <Badge variant="outline">{stats.totalTreatments}</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Active</span>
                      <Badge variant="default">{stats.activeTreatments}</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Inactive</span>
                      <Badge variant="secondary">{stats.inactiveTreatments}</Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="treatments" className="flex-1 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between flex-shrink-0 pb-4">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search treatments..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64"
                />
              </div>
              {hasChanges && (
                <Alert className="w-auto">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>You have unsaved changes</AlertDescription>
                </Alert>
              )}
            </div>

            {loading ? (
              <div className="flex items-center justify-center flex-1">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="ml-2">Loading treatments...</span>
              </div>
            ) : (
              <ScrollArea className="flex-1">
                <div className="space-y-3">
                  {filteredTreatments.map((state) => (
                    <Card key={state.treatment.id} className={state.hasChanges ? "border-orange-200" : ""}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{state.treatment.name}</h4>
                              {state.treatment.category && (
                                <Badge
                                  variant="secondary"
                                  style={{
                                    backgroundColor: `${state.treatment.category.color}20`,
                                    color: state.treatment.category.color,
                                    borderColor: state.treatment.category.color,
                                  }}
                                >
                                  <Tag className="h-3 w-3 mr-1" />
                                  {state.treatment.category.name}
                                </Badge>
                              )}
                              {state.hasChanges && (
                                <Badge variant="outline" className="text-orange-600 border-orange-200">
                                  Modified
                                </Badge>
                              )}
                            </div>
                            {state.treatment.description && (
                              <p className="text-sm text-muted-foreground">{state.treatment.description}</p>
                            )}
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                Base: {state.treatment.duration} min
                              </div>
                              <div className="flex items-center gap-1">
                                <DollarSign className="h-3 w-3" />
                                Base: ${state.treatment.base_price.toFixed(2)}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Switch
                              checked={state.isActive}
                              onCheckedChange={(checked) =>
                                updateTreatmentState(state.treatment.id, { isActive: checked })
                              }
                            />
                            <span className="text-sm text-muted-foreground">
                              {state.isActive ? "Active" : "Inactive"}
                            </span>
                          </div>
                        </div>

                        {state.isActive && (
                          <>
                            <Separator className="my-3" />
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor={`price-${state.treatment.id}`}>Custom Price (optional)</Label>
                                <Input
                                  id={`price-${state.treatment.id}`}
                                  type="number"
                                  step="0.01"
                                  placeholder={`Default: $${state.treatment.base_price.toFixed(2)}`}
                                  value={state.price || ""}
                                  onChange={(e) =>
                                    updateTreatmentState(state.treatment.id, {
                                      price: e.target.value ? Number.parseFloat(e.target.value) : null,
                                    })
                                  }
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor={`duration-${state.treatment.id}`}>Custom Duration (optional)</Label>
                                <Input
                                  id={`duration-${state.treatment.id}`}
                                  type="number"
                                  placeholder={`Default: ${state.treatment.duration} min`}
                                  value={state.duration || ""}
                                  onChange={(e) =>
                                    updateTreatmentState(state.treatment.id, {
                                      duration: e.target.value ? Number.parseInt(e.target.value) : null,
                                    })
                                  }
                                />
                              </div>
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  ))}

                  {filteredTreatments.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      {searchQuery ? "No treatments match your search" : "No treatments available"}
                    </div>
                  )}
                </div>
              </ScrollArea>
            )}
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex-shrink-0 border-t pt-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {activeTab === "treatments" && hasChanges && (
            <Button onClick={saveTreatmentChanges} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
