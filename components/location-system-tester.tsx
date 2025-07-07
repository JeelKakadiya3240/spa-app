"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import {
  getLocations,
  getLocationById,
  getLocationBySlug,
  createLocation,
  updateLocation,
  deleteLocation,
  getLocationTreatments,
  updateLocationTreatments,
  getLocationStats,
  getAllLocationStats,
  addTreatmentToLocation,
  removeTreatmentFromLocation,
  getAvailableTreatmentsForLocation,
  type Location,
  type LocationTreatment,
  type LocationStats,
  type CreateLocationData,
  type UpdateLocationData,
  type LocationTreatmentUpdate,
} from "@/lib/locations"
import { getTreatments, type Treatment } from "@/lib/treatments"
import {
  MapPin,
  Phone,
  Mail,
  Users,
  Stethoscope,
  FileText,
  DollarSign,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Plus,
  Trash2,
  Edit,
  BarChart3,
} from "lucide-react"

export function LocationSystemTester() {
  const [locations, setLocations] = useState<Location[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [locationStats, setLocationStats] = useState<LocationStats[]>([])
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [locationTreatments, setLocationTreatments] = useState<LocationTreatment[]>([])
  const [availableTreatments, setAvailableTreatments] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [testResults, setTestResults] = useState<string[]>([])

  // Form states
  const [newLocationForm, setNewLocationForm] = useState<CreateLocationData>({
    name: "",
    slug: "",
    address: "",
    phone: "",
    email: "",
  })

  const [editLocationForm, setEditLocationForm] = useState<UpdateLocationData>({})
  const [editingLocation, setEditingLocation] = useState<Location | null>(null)

  const [testLocationId, setTestLocationId] = useState("")
  const [testLocationSlug, setTestLocationSlug] = useState("")

  // Load initial data
  useEffect(() => {
    loadInitialData()
  }, [])

  const addTestResult = (message: string, type: "success" | "error" | "info" = "info") => {
    const timestamp = new Date().toLocaleTimeString()
    const icon = type === "success" ? "✅" : type === "error" ? "❌" : "ℹ️"
    setTestResults((prev) => [`${icon} [${timestamp}] ${message}`, ...prev.slice(0, 49)])
  }

  const loadInitialData = async () => {
    setLoading(true)
    try {
      addTestResult("Loading initial data...")

      const [locationsData, treatmentsData] = await Promise.all([getLocations(), getTreatments({ isActive: true })])

      setLocations(locationsData)
      setTreatments(treatmentsData)

      addTestResult(`Loaded ${locationsData.length} locations and ${treatmentsData.length} treatments`, "success")

      // Load stats for all locations
      if (locationsData.length > 0) {
        const statsData = await getAllLocationStats()
        setLocationStats(statsData)
        addTestResult(`Loaded stats for ${statsData.length} locations`, "success")
      }
    } catch (error) {
      addTestResult(`Error loading initial data: ${error instanceof Error ? error.message : "Unknown error"}`, "error")
    } finally {
      setLoading(false)
    }
  }

  const testGetLocationById = async () => {
    if (!testLocationId.trim()) {
      addTestResult("Please enter a location ID to test", "error")
      return
    }

    setLoading(true)
    try {
      addTestResult(`Testing getLocationById with ID: ${testLocationId}`)
      const location = await getLocationById(testLocationId)

      if (location) {
        setSelectedLocation(location)
        addTestResult(`Successfully found location: ${location.name}`, "success")
      } else {
        addTestResult("Location not found", "error")
      }
    } catch (error) {
      addTestResult(
        `Error getting location by ID: ${error instanceof Error ? error.message : "Unknown error"}`,
        "error",
      )
    } finally {
      setLoading(false)
    }
  }

  const testGetLocationBySlug = async () => {
    if (!testLocationSlug.trim()) {
      addTestResult("Please enter a location slug to test", "error")
      return
    }

    setLoading(true)
    try {
      addTestResult(`Testing getLocationBySlug with slug: ${testLocationSlug}`)
      const location = await getLocationBySlug(testLocationSlug)

      if (location) {
        setSelectedLocation(location)
        addTestResult(`Successfully found location: ${location.name}`, "success")
      } else {
        addTestResult("Location not found", "error")
      }
    } catch (error) {
      addTestResult(
        `Error getting location by slug: ${error instanceof Error ? error.message : "Unknown error"}`,
        "error",
      )
    } finally {
      setLoading(false)
    }
  }

  const testCreateLocation = async () => {
    if (!newLocationForm.name || !newLocationForm.slug) {
      addTestResult("Please fill in name and slug to create a location", "error")
      return
    }

    setLoading(true)
    try {
      addTestResult(`Testing createLocation with name: ${newLocationForm.name}`)
      const newLocation = await createLocation(newLocationForm)

      setLocations((prev) => [...prev, newLocation])
      addTestResult(`Successfully created location: ${newLocation.name}`, "success")

      // Reset form
      setNewLocationForm({
        name: "",
        slug: "",
        address: "",
        phone: "",
        email: "",
      })
    } catch (error) {
      addTestResult(`Error creating location: ${error instanceof Error ? error.message : "Unknown error"}`, "error")
    } finally {
      setLoading(false)
    }
  }

  const testUpdateLocation = async () => {
    if (!editingLocation) {
      addTestResult("Please select a location to edit", "error")
      return
    }

    setLoading(true)
    try {
      addTestResult(`Testing updateLocation for: ${editingLocation.name}`)
      const updatedLocation = await updateLocation(editingLocation.id, editLocationForm)

      setLocations((prev) => prev.map((loc) => (loc.id === updatedLocation.id ? updatedLocation : loc)))
      addTestResult(`Successfully updated location: ${updatedLocation.name}`, "success")

      setEditingLocation(null)
      setEditLocationForm({})
    } catch (error) {
      addTestResult(`Error updating location: ${error instanceof Error ? error.message : "Unknown error"}`, "error")
    } finally {
      setLoading(false)
    }
  }

  const testDeleteLocation = async (location: Location) => {
    if (!confirm(`Are you sure you want to delete ${location.name}?`)) {
      return
    }

    setLoading(true)
    try {
      addTestResult(`Testing deleteLocation for: ${location.name}`)
      await deleteLocation(location.id)

      setLocations((prev) => prev.filter((loc) => loc.id !== location.id))
      addTestResult(`Successfully deleted location: ${location.name}`, "success")
    } catch (error) {
      addTestResult(`Error deleting location: ${error instanceof Error ? error.message : "Unknown error"}`, "error")
    } finally {
      setLoading(false)
    }
  }

  const testGetLocationTreatments = async (location: Location) => {
    setLoading(true)
    try {
      addTestResult(`Testing getLocationTreatments for: ${location.name}`)
      const treatments = await getLocationTreatments(location.id)

      setLocationTreatments(treatments)
      setSelectedLocation(location)
      addTestResult(`Successfully loaded ${treatments.length} treatments for ${location.name}`, "success")
    } catch (error) {
      addTestResult(
        `Error getting location treatments: ${error instanceof Error ? error.message : "Unknown error"}`,
        "error",
      )
    } finally {
      setLoading(false)
    }
  }

  const testGetAvailableTreatments = async (location: Location) => {
    setLoading(true)
    try {
      addTestResult(`Testing getAvailableTreatmentsForLocation for: ${location.name}`)
      const treatments = await getAvailableTreatmentsForLocation(location.id)

      setAvailableTreatments(treatments)
      addTestResult(`Successfully loaded ${treatments.length} available treatments for ${location.name}`, "success")
    } catch (error) {
      addTestResult(
        `Error getting available treatments: ${error instanceof Error ? error.message : "Unknown error"}`,
        "error",
      )
    } finally {
      setLoading(false)
    }
  }

  const testAddTreatmentToLocation = async (location: Location, treatment: Treatment) => {
    setLoading(true)
    try {
      addTestResult(`Testing addTreatmentToLocation: ${treatment.name} to ${location.name}`)
      await addTreatmentToLocation(location.id, treatment.id)

      // Refresh location treatments
      await testGetLocationTreatments(location)
      addTestResult(`Successfully added ${treatment.name} to ${location.name}`, "success")
    } catch (error) {
      addTestResult(
        `Error adding treatment to location: ${error instanceof Error ? error.message : "Unknown error"}`,
        "error",
      )
    } finally {
      setLoading(false)
    }
  }

  const testRemoveTreatmentFromLocation = async (location: Location, treatment: LocationTreatment) => {
    setLoading(true)
    try {
      addTestResult(`Testing removeTreatmentFromLocation: ${treatment.treatment?.name} from ${location.name}`)
      await removeTreatmentFromLocation(location.id, treatment.treatment_id)

      // Refresh location treatments
      await testGetLocationTreatments(location)
      addTestResult(`Successfully removed ${treatment.treatment?.name} from ${location.name}`, "success")
    } catch (error) {
      addTestResult(
        `Error removing treatment from location: ${error instanceof Error ? error.message : "Unknown error"}`,
        "error",
      )
    } finally {
      setLoading(false)
    }
  }

  const testUpdateLocationTreatments = async () => {
    if (!selectedLocation || locationTreatments.length === 0) {
      addTestResult("Please select a location with treatments to test bulk update", "error")
      return
    }

    setLoading(true)
    try {
      addTestResult(`Testing updateLocationTreatments for: ${selectedLocation.name}`)

      // Create sample updates (toggle availability for first few treatments)
      const updates: LocationTreatmentUpdate[] = locationTreatments.slice(0, 3).map((lt) => ({
        location_id: lt.location_id,
        treatment_id: lt.treatment_id,
        is_available: !lt.is_available,
        custom_price: lt.custom_price,
        custom_duration: lt.custom_duration,
        notes: lt.notes,
      }))

      await updateLocationTreatments(updates)

      // Refresh location treatments
      await testGetLocationTreatments(selectedLocation)
      addTestResult(`Successfully bulk updated ${updates.length} location treatments`, "success")
    } catch (error) {
      addTestResult(
        `Error bulk updating location treatments: ${error instanceof Error ? error.message : "Unknown error"}`,
        "error",
      )
    } finally {
      setLoading(false)
    }
  }

  const testGetLocationStats = async (location: Location) => {
    setLoading(true)
    try {
      addTestResult(`Testing getLocationStats for: ${location.name}`)
      const stats = await getLocationStats(location.id)

      addTestResult(
        `Successfully loaded stats for ${location.name}: ${stats.totalTreatments} treatments, ${stats.totalStaff} staff, ${stats.totalForms} forms`,
        "success",
      )
    } catch (error) {
      addTestResult(
        `Error getting location stats: ${error instanceof Error ? error.message : "Unknown error"}`,
        "error",
      )
    } finally {
      setLoading(false)
    }
  }

  const testGetAllLocationStats = async () => {
    setLoading(true)
    try {
      addTestResult("Testing getAllLocationStats")
      const stats = await getAllLocationStats()

      setLocationStats(stats)
      addTestResult(`Successfully loaded stats for ${stats.length} locations`, "success")
    } catch (error) {
      addTestResult(
        `Error getting all location stats: ${error instanceof Error ? error.message : "Unknown error"}`,
        "error",
      )
    } finally {
      setLoading(false)
    }
  }

  const runAllTests = async () => {
    setLoading(true)
    addTestResult("🚀 Running comprehensive location system tests...")

    try {
      // Test basic CRUD operations
      await loadInitialData()

      if (locations.length > 0) {
        const firstLocation = locations[0]

        // Test get by ID
        setTestLocationId(firstLocation.id)
        await testGetLocationById()

        // Test get by slug
        setTestLocationSlug(firstLocation.slug)
        await testGetLocationBySlug()

        // Test location treatments
        await testGetLocationTreatments(firstLocation)
        await testGetAvailableTreatments(firstLocation)

        // Test stats
        await testGetLocationStats(firstLocation)
      }

      // Test get all stats
      await testGetAllLocationStats()

      addTestResult("🎉 All location system tests completed!", "success")
    } catch (error) {
      addTestResult(`❌ Test suite failed: ${error instanceof Error ? error.message : "Unknown error"}`, "error")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Location System Tester
          </CardTitle>
          <CardDescription>Comprehensive testing tool for all location management functions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <Button onClick={runAllTests} disabled={loading} className="flex items-center gap-2">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Run All Tests
            </Button>
            <Button onClick={loadInitialData} variant="outline" disabled={loading}>
              Refresh Data
            </Button>
            <Badge variant="outline">
              {locations.length} Locations • {treatments.length} Treatments
            </Badge>
          </div>

          <Tabs defaultValue="locations" className="space-y-6">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="locations">Locations</TabsTrigger>
              <TabsTrigger value="crud">CRUD Tests</TabsTrigger>
              <TabsTrigger value="treatments">Treatments</TabsTrigger>
              <TabsTrigger value="stats">Statistics</TabsTrigger>
              <TabsTrigger value="bulk">Bulk Ops</TabsTrigger>
              <TabsTrigger value="results">Results</TabsTrigger>
            </TabsList>

            <TabsContent value="locations" className="space-y-4">
              <div className="grid gap-4">
                <h3 className="text-lg font-semibold">Current Locations</h3>
                {locations.length === 0 ? (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>No locations found. Create one to get started.</AlertDescription>
                  </Alert>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {locations.map((location) => (
                      <Card key={location.id} className="relative">
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="text-base">{location.name}</CardTitle>
                              <CardDescription className="text-sm">/{location.slug}</CardDescription>
                            </div>
                            <Badge variant={location.is_active ? "default" : "secondary"}>
                              {location.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            <span className="truncate">{location.address}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            <span>{location.phone}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Mail className="h-3 w-3" />
                            <span className="truncate">{location.email}</span>
                          </div>

                          <Separator className="my-3" />

                          <div className="flex flex-wrap gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => testGetLocationTreatments(location)}
                              disabled={loading}
                            >
                              <Stethoscope className="h-3 w-3 mr-1" />
                              Treatments
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => testGetLocationStats(location)}
                              disabled={loading}
                            >
                              <BarChart3 className="h-3 w-3 mr-1" />
                              Stats
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingLocation(location)
                                setEditLocationForm({
                                  name: location.name,
                                  slug: location.slug,
                                  address: location.address,
                                  phone: location.phone,
                                  email: location.email,
                                  is_active: location.is_active,
                                })
                              }}
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => testDeleteLocation(location)}
                              disabled={loading}
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="crud" className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                {/* Create Location */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Create New Location</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-2">
                      <Label htmlFor="new-name">Name</Label>
                      <Input
                        id="new-name"
                        value={newLocationForm.name}
                        onChange={(e) => setNewLocationForm((prev) => ({ ...prev, name: e.target.value }))}
                        placeholder="Location name"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="new-slug">Slug</Label>
                      <Input
                        id="new-slug"
                        value={newLocationForm.slug}
                        onChange={(e) => setNewLocationForm((prev) => ({ ...prev, slug: e.target.value }))}
                        placeholder="location-slug"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="new-address">Address</Label>
                      <Textarea
                        id="new-address"
                        value={newLocationForm.address}
                        onChange={(e) => setNewLocationForm((prev) => ({ ...prev, address: e.target.value }))}
                        placeholder="Full address"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="new-phone">Phone</Label>
                      <Input
                        id="new-phone"
                        value={newLocationForm.phone}
                        onChange={(e) => setNewLocationForm((prev) => ({ ...prev, phone: e.target.value }))}
                        placeholder="Phone number"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="new-email">Email</Label>
                      <Input
                        id="new-email"
                        type="email"
                        value={newLocationForm.email}
                        onChange={(e) => setNewLocationForm((prev) => ({ ...prev, email: e.target.value }))}
                        placeholder="Email address"
                      />
                    </div>
                    <Button onClick={testCreateLocation} disabled={loading} className="w-full">
                      <Plus className="h-4 w-4 mr-2" />
                      Create Location
                    </Button>
                  </CardContent>
                </Card>

                {/* Update Location */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Update Location</CardTitle>
                    <CardDescription>
                      {editingLocation ? `Editing: ${editingLocation.name}` : "Select a location to edit"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {editingLocation ? (
                      <>
                        <div className="grid gap-2">
                          <Label htmlFor="edit-name">Name</Label>
                          <Input
                            id="edit-name"
                            value={editLocationForm.name || ""}
                            onChange={(e) => setEditLocationForm((prev) => ({ ...prev, name: e.target.value }))}
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="edit-slug">Slug</Label>
                          <Input
                            id="edit-slug"
                            value={editLocationForm.slug || ""}
                            onChange={(e) => setEditLocationForm((prev) => ({ ...prev, slug: e.target.value }))}
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="edit-address">Address</Label>
                          <Textarea
                            id="edit-address"
                            value={editLocationForm.address || ""}
                            onChange={(e) => setEditLocationForm((prev) => ({ ...prev, address: e.target.value }))}
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="edit-phone">Phone</Label>
                          <Input
                            id="edit-phone"
                            value={editLocationForm.phone || ""}
                            onChange={(e) => setEditLocationForm((prev) => ({ ...prev, phone: e.target.value }))}
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="edit-email">Email</Label>
                          <Input
                            id="edit-email"
                            type="email"
                            value={editLocationForm.email || ""}
                            onChange={(e) => setEditLocationForm((prev) => ({ ...prev, email: e.target.value }))}
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="edit-active"
                            checked={editLocationForm.is_active ?? true}
                            onCheckedChange={(checked) =>
                              setEditLocationForm((prev) => ({ ...prev, is_active: checked }))
                            }
                          />
                          <Label htmlFor="edit-active">Active</Label>
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={testUpdateLocation} disabled={loading} className="flex-1">
                            Update Location
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setEditingLocation(null)
                              setEditLocationForm({})
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </>
                    ) : (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>Click "Edit" on a location card to start editing.</AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>

                {/* Get by ID/Slug Tests */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Get Location Tests</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-2">
                      <Label htmlFor="test-id">Test Get by ID</Label>
                      <div className="flex gap-2">
                        <Input
                          id="test-id"
                          value={testLocationId}
                          onChange={(e) => setTestLocationId(e.target.value)}
                          placeholder="Location ID"
                        />
                        <Button onClick={testGetLocationById} disabled={loading}>
                          Test
                        </Button>
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="test-slug">Test Get by Slug</Label>
                      <div className="flex gap-2">
                        <Input
                          id="test-slug"
                          value={testLocationSlug}
                          onChange={(e) => setTestLocationSlug(e.target.value)}
                          placeholder="location-slug"
                        />
                        <Button onClick={testGetLocationBySlug} disabled={loading}>
                          Test
                        </Button>
                      </div>
                    </div>
                    {selectedLocation && (
                      <Alert>
                        <CheckCircle className="h-4 w-4" />
                        <AlertDescription>
                          Found: {selectedLocation.name} (/{selectedLocation.slug})
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="treatments" className="space-y-4">
              <div className="grid gap-6">
                {selectedLocation && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Location Treatments: {selectedLocation.name}</CardTitle>
                      <CardDescription>Manage treatments available at this location</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex gap-2">
                        <Button
                          onClick={() => testGetLocationTreatments(selectedLocation)}
                          disabled={loading}
                          variant="outline"
                        >
                          Refresh Treatments
                        </Button>
                        <Button
                          onClick={() => testGetAvailableTreatments(selectedLocation)}
                          disabled={loading}
                          variant="outline"
                        >
                          Get Available
                        </Button>
                      </div>

                      {locationTreatments.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-medium">Current Location Treatments ({locationTreatments.length})</h4>
                          <div className="grid gap-2">
                            {locationTreatments.map((lt) => (
                              <div key={lt.id} className="flex items-center justify-between p-3 border rounded-lg">
                                <div className="flex-1">
                                  <div className="font-medium">{lt.treatment?.name}</div>
                                  <div className="text-sm text-muted-foreground">
                                    ${lt.custom_price || lt.treatment?.base_price || 0} •{" "}
                                    {lt.custom_duration || lt.treatment?.duration || 0} min
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant={lt.is_available ? "default" : "secondary"}>
                                    {lt.is_available ? "Available" : "Unavailable"}
                                  </Badge>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => testRemoveTreatmentFromLocation(selectedLocation, lt)}
                                    disabled={loading}
                                  >
                                    Remove
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {treatments.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="font-medium">Add Treatments</h4>
                          <div className="grid gap-2 max-h-60 overflow-y-auto">
                            {treatments
                              .filter((t) => !locationTreatments.some((lt) => lt.treatment_id === t.id))
                              .map((treatment) => (
                                <div
                                  key={treatment.id}
                                  className="flex items-center justify-between p-2 border rounded"
                                >
                                  <div>
                                    <div className="font-medium text-sm">{treatment.name}</div>
                                    <div className="text-xs text-muted-foreground">
                                      ${treatment.base_price} • {treatment.duration} min
                                    </div>
                                  </div>
                                  <Button
                                    size="sm"
                                    onClick={() => testAddTreatmentToLocation(selectedLocation, treatment)}
                                    disabled={loading}
                                  >
                                    Add
                                  </Button>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {availableTreatments.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Available Treatments for Forms</CardTitle>
                      <CardDescription>Treatments that would appear on first visit forms</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-2">
                        {availableTreatments.map((treatment) => (
                          <div key={treatment.id} className="flex items-center justify-between p-3 border rounded-lg">
                            <div>
                              <div className="font-medium">{treatment.name}</div>
                              <div className="text-sm text-muted-foreground">
                                ${treatment.effectivePrice} • {treatment.effectiveDuration} min
                              </div>
                            </div>
                            <Badge variant="default">Available</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="stats" className="space-y-4">
              <div className="flex gap-2 mb-4">
                <Button onClick={testGetAllLocationStats} disabled={loading}>
                  Refresh All Stats
                </Button>
              </div>

              {locationStats.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {locationStats.map((stats) => (
                    <Card key={stats.id}>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">{stats.name}</CardTitle>
                        <CardDescription>/{stats.slug}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div className="flex items-center gap-2">
                            <Stethoscope className="h-4 w-4 text-blue-500" />
                            <div>
                              <div className="font-medium">
                                {stats.activeTreatments}/{stats.totalTreatments}
                              </div>
                              <div className="text-xs text-muted-foreground">Treatments</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-green-500" />
                            <div>
                              <div className="font-medium">
                                {stats.activeStaff}/{stats.totalStaff}
                              </div>
                              <div className="text-xs text-muted-foreground">Staff</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-purple-500" />
                            <div>
                              <div className="font-medium">
                                {stats.recentForms}/{stats.totalForms}
                              </div>
                              <div className="text-xs text-muted-foreground">Forms (30d/total)</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-yellow-500" />
                            <div>
                              <div className="font-medium">${stats.totalRevenue.toFixed(0)}</div>
                              <div className="text-xs text-muted-foreground">Revenue</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-orange-500" />
                            <div>
                              <div className="font-medium">{Math.round(stats.averageFormTime)}s</div>
                              <div className="text-xs text-muted-foreground">Avg Form Time</div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="bulk" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Bulk Operations</CardTitle>
                  <CardDescription>Test bulk update operations for location treatments</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedLocation && locationTreatments.length > 0 ? (
                    <div className="space-y-4">
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          This will toggle availability for the first 3 treatments in {selectedLocation.name}
                        </AlertDescription>
                      </Alert>
                      <Button onClick={testUpdateLocationTreatments} disabled={loading}>
                        Test Bulk Update
                      </Button>
                    </div>
                  ) : (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>Select a location with treatments to test bulk operations</AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="results" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Test Results</CardTitle>
                  <CardDescription>Real-time log of all test operations</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {testResults.length === 0 ? (
                      <div className="text-center text-muted-foreground py-8">
                        No test results yet. Run some tests to see results here.
                      </div>
                    ) : (
                      testResults.map((result, index) => (
                        <div
                          key={index}
                          className={`p-2 rounded text-sm font-mono ${
                            result.startsWith("✅")
                              ? "bg-green-50 text-green-800 border border-green-200"
                              : result.startsWith("❌")
                                ? "bg-red-50 text-red-800 border border-red-200"
                                : "bg-blue-50 text-blue-800 border border-blue-200"
                          }`}
                        >
                          {result}
                        </div>
                      ))
                    )}
                  </div>
                  {testResults.length > 0 && (
                    <div className="mt-4 pt-4 border-t">
                      <Button variant="outline" onClick={() => setTestResults([])} className="w-full">
                        Clear Results
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
