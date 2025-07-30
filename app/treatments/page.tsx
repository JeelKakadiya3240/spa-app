"use client"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Search,
  Clock,
  DollarSign,
  Sparkles,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  Package,
  MapPin,
  Info,
  CheckCircle,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { getTreatments, getTreatmentAddons, type Treatment, type TreatmentAddon } from "@/lib/treatments"
import { getCategories, type Category } from "@/lib/categories"
import { getLocations, type Location } from "@/lib/locations"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"

export default function TreatmentsViewPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [addonSearchTerm, setAddonSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
  const [showInactive, setShowInactive] = useState(false)
  const [showInactiveAddons, setShowInactiveAddons] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAllData()
  }, [])

  const fetchAllData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [treatmentsData, addonsData, categoriesData, locationsData] = await Promise.allSettled([
        getTreatments(),
        getTreatmentAddons(),
        getCategories(),
        getLocations().then((res) => res.locations || []),
      ])

      setTreatments(treatmentsData.status === "fulfilled" ? treatmentsData.value : [])
      setAddons(addonsData.status === "fulfilled" ? addonsData.value : [])
      setCategories(categoriesData.status === "fulfilled" ? categoriesData.value || [] : [])
      setLocations(locationsData.status === "fulfilled" ? locationsData.value : [])

      // Log any failures
      if (treatmentsData.status === "rejected") {
        console.error("Failed to fetch treatments:", treatmentsData.reason)
      }
      if (addonsData.status === "rejected") {
        console.error("Failed to fetch addons:", addonsData.reason)
      }
      if (categoriesData.status === "rejected") {
        console.error("Failed to fetch categories:", categoriesData.reason)
      }
      if (locationsData.status === "rejected") {
        console.error("Failed to fetch locations:", locationsData.reason)
      }
    } catch (err) {
      console.error("Error fetching data:", err)
      setError("Failed to load data")
    } finally {
      setIsLoading(false)
    }
  }

  const formatPrice = (price: number) => {
    if (!price) return "$0.00"
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const formatDuration = (minutes: number) => {
    if (!minutes) return "—"
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
    }
    return `${mins}m`
  }

  const getLocationName = (locationId: string) => {
    const location = locations.find((loc) => loc.id === locationId)
    return location?.name || "Unknown Location"
  }

  const getAvailableLocations = (treatment: Treatment) => {
    if (!treatment.location_settings || treatment.location_settings.length === 0) {
      return []
    }

    return treatment.location_settings
      .filter((ls) => ls.is_available)
      .map((ls) => {
        const location = locations.find((loc) => loc.id === ls.location_id)
        return {
          ...ls,
          location: location,
        }
      })
      .filter((ls) => ls.location) // Only include settings where we found the location
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || treatment.treatment_categories === selectedCategory
    const matchesLocation =
      selectedLocation === "all" ||
      treatment.location_settings?.some((ls) => ls.location_id === selectedLocation && ls.is_available)
    const matchesStatus = showInactive || treatment.is_active
    return matchesSearch && matchesCategory && matchesLocation && matchesStatus
  })

  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(addonSearchTerm.toLowerCase()) ||
      addon.description?.toLowerCase().includes(addonSearchTerm.toLowerCase())
    const matchesStatus = showInactiveAddons || addon.is_active
    return matchesSearch && matchesStatus
  })

  // Calculate stats based on filtered treatments (but always show active count)
  const activeTreatments = treatments.filter((t) => t.is_active)
  const inactiveTreatments = treatments.filter((t) => !t.is_active)
  const activeAddons = addons.filter((a) => a.is_active)
  const inactiveAddons = addons.filter((a) => !a.is_active)

  // Calculate location assignment stats
  const treatmentsWithLocations = treatments.filter(
    (t) => t.location_settings && t.location_settings.some((ls) => ls.is_available),
  )
  const treatmentsWithoutLocations = treatments.filter(
    (t) => !t.location_settings || !t.location_settings.some((ls) => ls.is_available),
  )

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    )
  }

  if (error) {
    return (
      <DashboardLayout>
        <Card>
          <CardContent className="p-8 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <p className="text-destructive mb-4">{error}</p>
          </CardContent>
        </Card>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Treatments & Add-ons</h1>
            <p className="text-muted-foreground">View available spa treatments, services, and add-ons</p>
          </div>
        </div>

        {/* Info Alert */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            This is a view-only page for location staff. Contact your administrator to make changes to treatments and
            add-ons.
          </AlertDescription>
        </Alert>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
              <Sparkles className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{treatments.length}</div>
              <p className="text-xs text-muted-foreground">
                {activeTreatments.length} active, {inactiveTreatments.length} inactive
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Add-ons</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{addons.length}</div>
              <p className="text-xs text-muted-foreground">
                {activeAddons.length} active, {inactiveAddons.length} inactive
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">With Locations</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{treatmentsWithLocations.length}</div>
              <p className="text-xs text-muted-foreground">Treatments assigned to locations</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {activeTreatments.length > 0
                  ? Math.round(activeTreatments.reduce((sum, t) => sum + t.duration, 0) / activeTreatments.length)
                  : 0}
                m
              </div>
              <p className="text-xs text-muted-foreground">Average treatment time</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Price</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {activeTreatments.length > 0
                  ? formatPrice(activeTreatments.reduce((sum, t) => sum + t.base_price, 0) / activeTreatments.length)
                  : "$0.00"}
              </div>
              <p className="text-xs text-muted-foreground">Average treatment price</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for Treatments and Add-ons */}
        <Tabs defaultValue="treatments" className="space-y-6">
          <TabsList>
            <TabsTrigger value="treatments">Treatments</TabsTrigger>
            <TabsTrigger value="addons">Add-ons</TabsTrigger>
          </TabsList>

          {/* Treatments Tab */}
          <TabsContent value="treatments" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">Available Treatments</h2>
                <p className="text-sm text-muted-foreground">Browse spa treatments and services</p>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search treatments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Show Inactive Checkbox */}
            <div className="flex items-center space-x-2">
              <Checkbox id="show-inactive" checked={showInactive} onCheckedChange={setShowInactive} />
              <Label htmlFor="show-inactive" className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                {showInactive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                Show inactive treatments
              </Label>
              {showInactive && inactiveTreatments.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {inactiveTreatments.length} inactive
                </Badge>
              )}
            </div>

            {/* Treatments Grid */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredTreatments.length === 0 ? (
                <div className="col-span-full text-center py-12">
                  <Sparkles className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No treatments found</h3>
                  <p className="text-muted-foreground mb-4">
                    {treatments.length === 0
                      ? "No treatments have been set up yet"
                      : "Try adjusting your search or filters"}
                  </p>
                </div>
              ) : (
                filteredTreatments.map((treatment) => {
                  const availableLocations = getAvailableLocations(treatment)

                  return (
                    <Card
                      key={treatment.id}
                      className={`hover:shadow-md transition-shadow ${!treatment.is_active ? "opacity-75 border-dashed" : ""}`}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className={`text-lg ${!treatment.is_active ? "text-muted-foreground" : ""}`}>
                              {treatment.name}
                            </CardTitle>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              {treatment.category && (
                                <Badge
                                  variant="secondary"
                                  className="text-xs"
                                  style={{
                                    backgroundColor: `${treatment.category.color}20`,
                                    color: treatment.category.color,
                                    borderColor: `${treatment.category.color}40`,
                                  }}
                                >
                                  {treatment.category.name}
                                </Badge>
                              )}
                              {!treatment.is_active && (
                                <Badge variant="outline" className="text-xs text-muted-foreground">
                                  Inactive
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {treatment.description && (
                          <p
                            className={`text-sm line-clamp-3 ${!treatment.is_active ? "text-muted-foreground" : "text-muted-foreground"}`}
                          >
                            {treatment.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className={!treatment.is_active ? "text-muted-foreground" : ""}>
                              {formatDuration(treatment.duration)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <span className={`font-medium ${!treatment.is_active ? "text-muted-foreground" : ""}`}>
                              {formatPrice(treatment.base_price)}
                            </span>
                          </div>
                        </div>

                        {/* Location Availability - Enhanced Display */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-1 text-sm font-medium">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span>Available Locations:</span>
                          </div>

                          {availableLocations.length > 0 ? (
                            <div className="space-y-1">
                              {availableLocations.map((locationSetting) => (
                                <div key={locationSetting.location_id} className="flex items-center justify-between">
                                  <Badge variant="outline" className="text-xs">
                                    <CheckCircle className="h-3 w-3 mr-1 text-green-600" />
                                    {locationSetting.location?.name}
                                  </Badge>
                                  {locationSetting.price && locationSetting.price !== treatment.base_price && (
                                    <span className="text-xs text-muted-foreground">
                                      {formatPrice(locationSetting.price)}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <Badge variant="secondary" className="text-xs">
                                <AlertCircle className="h-3 w-3 mr-1 text-amber-600" />
                                No locations assigned
                              </Badge>
                            </div>
                          )}
                        </div>

                        {/* Consent Required */}
                        {treatment.consent_required && (
                          <div className="flex items-center gap-2 text-sm text-amber-600">
                            <AlertCircle className="h-4 w-4" />
                            <span>Consent form required</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <Badge variant={treatment.is_active ? "default" : "secondary"}>
                            {treatment.is_active ? "Active" : "Inactive"}
                          </Badge>
                          {availableLocations.length > 0 && (
                            <Badge variant="outline" className="text-xs">
                              {availableLocations.length} location{availableLocations.length !== 1 ? "s" : ""}
                            </Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })
              )}
            </div>
          </TabsContent>

          {/* Add-ons Tab */}
          <TabsContent value="addons" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">Available Add-ons</h2>
                <p className="text-sm text-muted-foreground">Browse additional services and enhancements</p>
              </div>
            </div>

            {/* Addon Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search add-ons..."
                  value={addonSearchTerm}
                  onChange={(e) => setAddonSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Show Inactive Addons Checkbox */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="show-inactive-addons"
                checked={showInactiveAddons}
                onCheckedChange={setShowInactiveAddons}
              />
              <Label
                htmlFor="show-inactive-addons"
                className="flex items-center gap-2 text-sm font-medium cursor-pointer"
              >
                {showInactiveAddons ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                Show inactive add-ons
              </Label>
              {showInactiveAddons && inactiveAddons.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {inactiveAddons.length} inactive
                </Badge>
              )}
            </div>

            {/* Add-ons Grid */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredAddons.length === 0 ? (
                <div className="col-span-full text-center py-12">
                  <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No add-ons found</h3>
                  <p className="text-muted-foreground mb-4">
                    {addons.length === 0 ? "No add-ons have been set up yet" : "Try adjusting your search or filters"}
                  </p>
                </div>
              ) : (
                filteredAddons.map((addon) => {
                  // Get associated treatment names for display
                  const associatedTreatment = addon.treatment_id
                    ? treatments.find((t) => t.id === addon.treatment_id)
                    : null

                  return (
                    <Card
                      key={addon.id}
                      className={`hover:shadow-md transition-shadow ${!addon.is_active ? "opacity-75 border-dashed" : ""}`}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <CardTitle className={`text-lg ${!addon.is_active ? "text-muted-foreground" : ""}`}>
                              {addon.name}
                            </CardTitle>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              {associatedTreatment && (
                                <Badge variant="outline" className="text-xs">
                                  For: {associatedTreatment.name}
                                </Badge>
                              )}
                              {!addon.is_active && (
                                <Badge variant="outline" className="text-xs text-muted-foreground">
                                  Inactive
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {addon.description && (
                          <p
                            className={`text-sm line-clamp-3 ${!addon.is_active ? "text-muted-foreground" : "text-muted-foreground"}`}
                          >
                            {addon.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className={!addon.is_active ? "text-muted-foreground" : ""}>
                              {formatDuration(addon.duration)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <span className={`font-medium ${!addon.is_active ? "text-muted-foreground" : ""}`}>
                              {formatPrice(addon.base_price)}
                            </span>
                          </div>
                        </div>

                        {/* Consent Required */}
                        {addon.consent_required && (
                          <div className="flex items-center gap-2 text-sm text-amber-600">
                            <AlertCircle className="h-4 w-4" />
                            <span>Consent form required</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <Badge variant={addon.is_active ? "default" : "secondary"}>
                            {addon.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
