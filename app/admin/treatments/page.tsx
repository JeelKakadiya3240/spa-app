"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Plus,
  Search,
  Edit,
  Trash2,
  MapPin,
  Clock,
  DollarSign,
  Package,
  AlertCircle,
  CheckCircle,
  Globe,
} from "lucide-react"
import { TreatmentFormDialog } from "@/components/treatment-form-dialog"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { LocationSwitcher } from "@/components/location-switcher"

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  category: string
  is_active: boolean
  location_settings?: {
    location_id: string
    location_name: string
    custom_price?: number
    is_available: boolean
  }[]
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  price: number
  duration: number
  category: string
  is_active: boolean
}

interface Location {
  id: string
  name: string
  slug: string
  city?: string
  state?: string
}

interface Category {
  id: string
  name: string
  description: string
}

export default function AdminTreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)

  // Mock data for v0 viewer
  useEffect(() => {
    const loadMockData = async () => {
      setLoading(true)
      try {
        // Simulate API delay
        await new Promise((resolve) => setTimeout(resolve, 1000))

        // Mock locations
        const mockLocations: Location[] = [
          { id: "1", name: "Downtown Spa", slug: "downtown", city: "Downtown", state: "CA" },
          { id: "2", name: "Wellness Center", slug: "wellness", city: "Midtown", state: "CA" },
          { id: "3", name: "Resort Spa", slug: "resort", city: "Resort", state: "CA" },
          { id: "4", name: "Beach Club Spa", slug: "beach", city: "Coastal", state: "CA" },
        ]

        // Mock categories
        const mockCategories: Category[] = [
          { id: "1", name: "Facial Treatments", description: "Face care and rejuvenation" },
          { id: "2", name: "Body Treatments", description: "Full body wellness" },
          { id: "3", name: "Massage Therapy", description: "Therapeutic massage services" },
          { id: "4", name: "Wellness Packages", description: "Combined treatment packages" },
        ]

        // Mock treatments
        const mockTreatments: Treatment[] = [
          {
            id: "1",
            name: "Deep Cleansing Facial",
            description: "A thorough facial treatment that cleanses and purifies the skin",
            duration: 60,
            base_price: 120,
            category: "Facial Treatments",
            is_active: true,
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", custom_price: 130, is_available: true },
              { location_id: "2", location_name: "Wellness Center", is_available: true },
              { location_id: "3", location_name: "Resort Spa", custom_price: 150, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", custom_price: 140, is_available: true },
            ],
          },
          {
            id: "2",
            name: "Swedish Massage",
            description: "Relaxing full-body massage using traditional Swedish techniques",
            duration: 90,
            base_price: 180,
            category: "Massage Therapy",
            is_active: true,
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", is_available: true },
              { location_id: "2", location_name: "Wellness Center", custom_price: 170, is_available: true },
              { location_id: "3", location_name: "Resort Spa", custom_price: 200, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", is_available: false },
            ],
          },
          {
            id: "3",
            name: "Hot Stone Therapy",
            description: "Therapeutic massage using heated stones to relax muscles",
            duration: 75,
            base_price: 200,
            category: "Massage Therapy",
            is_active: true,
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", is_available: false },
              { location_id: "2", location_name: "Wellness Center", is_available: true },
              { location_id: "3", location_name: "Resort Spa", custom_price: 220, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", custom_price: 210, is_available: true },
            ],
          },
          {
            id: "4",
            name: "Body Wrap Treatment",
            description: "Detoxifying body wrap with natural ingredients",
            duration: 45,
            base_price: 95,
            category: "Body Treatments",
            is_active: true,
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", custom_price: 100, is_available: true },
              { location_id: "2", location_name: "Wellness Center", is_available: true },
              { location_id: "3", location_name: "Resort Spa", is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", custom_price: 105, is_available: true },
            ],
          },
          {
            id: "5",
            name: "Couples Massage Package",
            description: "Romantic massage experience for two people",
            duration: 120,
            base_price: 350,
            category: "Wellness Packages",
            is_active: true,
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", is_available: false },
              { location_id: "2", location_name: "Wellness Center", custom_price: 320, is_available: true },
              { location_id: "3", location_name: "Resort Spa", custom_price: 380, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", custom_price: 360, is_available: true },
            ],
          },
          {
            id: "6",
            name: "Aromatherapy Massage",
            description: "Relaxing massage with essential oils",
            duration: 60,
            base_price: 160,
            category: "Massage Therapy",
            is_active: true,
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", is_available: true },
              { location_id: "2", location_name: "Wellness Center", is_available: true },
              { location_id: "3", location_name: "Resort Spa", custom_price: 175, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", is_available: false },
            ],
          },
        ]

        // Mock addons
        const mockAddons: TreatmentAddon[] = [
          {
            id: "1",
            name: "Aromatherapy Enhancement",
            description: "Add essential oils to any treatment",
            price: 25,
            duration: 0,
            category: "Enhancement",
            is_active: true,
          },
          {
            id: "2",
            name: "Hot Towel Service",
            description: "Warm towel treatment for ultimate relaxation",
            price: 15,
            duration: 5,
            category: "Enhancement",
            is_active: true,
          },
          {
            id: "3",
            name: "Scalp Massage Add-on",
            description: "Relaxing scalp massage addition",
            price: 30,
            duration: 15,
            category: "Massage",
            is_active: true,
          },
          {
            id: "4",
            name: "Paraffin Hand Treatment",
            description: "Moisturizing paraffin treatment for hands",
            price: 20,
            duration: 10,
            category: "Enhancement",
            is_active: true,
          },
        ]

        setLocations(mockLocations)
        setCategories(mockCategories)
        setTreatments(mockTreatments)
        setAddons(mockAddons)
        setError(null)
      } catch (err) {
        console.error("Error loading data:", err)
        setError("Failed to load treatments data")
      } finally {
        setLoading(false)
      }
    }

    loadMockData()
  }, [])

  // Filter treatments based on search and filters
  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = selectedCategory === "all" || treatment.category === selectedCategory

    const matchesLocation =
      selectedLocation === "all" ||
      (treatment.location_settings || []).some((ls) => ls.location_id === selectedLocation && ls.is_available)

    return matchesSearch && matchesCategory && matchesLocation
  })

  const handleCreateTreatment = async (treatmentData: any) => {
    try {
      // Mock creation
      const newTreatment: Treatment = {
        id: Date.now().toString(),
        ...treatmentData,
        is_active: true,
      }

      setTreatments((prev) => [...prev, newTreatment])
      setIsCreateDialogOpen(false)
    } catch (error) {
      console.error("Error creating treatment:", error)
    }
  }

  const handleEditTreatment = async (treatmentData: any) => {
    try {
      // Mock update
      setTreatments((prev) => prev.map((t) => (t.id === editingTreatment?.id ? { ...t, ...treatmentData } : t)))
      setEditingTreatment(null)
    } catch (error) {
      console.error("Error updating treatment:", error)
    }
  }

  const handleDeleteTreatment = async (treatmentId: string) => {
    if (confirm("Are you sure you want to delete this treatment?")) {
      try {
        // Mock deletion (soft delete)
        setTreatments((prev) => prev.map((t) => (t.id === treatmentId ? { ...t, is_active: false } : t)))
      } catch (error) {
        console.error("Error deleting treatment:", error)
      }
    }
  }

  const getLocationPrice = (treatment: Treatment, locationId: string) => {
    const locationSetting = (treatment.location_settings || []).find((ls) => ls.location_id === locationId)
    return locationSetting?.custom_price || treatment.base_price
  }

  const isAvailableAtLocation = (treatment: Treatment, locationId: string) => {
    const locationSetting = (treatment.location_settings || []).find((ls) => ls.location_id === locationId)
    return locationSetting?.is_available ?? true
  }

  // Get statistics based on selected location
  const getLocationStats = () => {
    if (selectedLocation === "all") {
      return {
        totalTreatments: treatments.filter((t) => t.is_active).length,
        avgDuration:
          treatments.length > 0
            ? Math.round(treatments.reduce((acc, t) => acc + t.duration, 0) / treatments.length)
            : 0,
        avgPrice:
          treatments.length > 0
            ? Math.round(treatments.reduce((acc, t) => acc + t.base_price, 0) / treatments.length)
            : 0,
      }
    } else {
      const locationTreatments = treatments.filter(
        (t) =>
          t.is_active &&
          (t.location_settings || []).some((ls) => ls.location_id === selectedLocation && ls.is_available),
      )
      return {
        totalTreatments: locationTreatments.length,
        avgDuration:
          locationTreatments.length > 0
            ? Math.round(locationTreatments.reduce((acc, t) => acc + t.duration, 0) / locationTreatments.length)
            : 0,
        avgPrice:
          locationTreatments.length > 0
            ? Math.round(
                locationTreatments.reduce((acc, t) => {
                  const locationSetting = (t.location_settings || []).find((ls) => ls.location_id === selectedLocation)
                  const price = locationSetting?.custom_price || t.base_price
                  return acc + price
                }, 0) / locationTreatments.length,
              )
            : 0,
      }
    }
  }

  const stats = getLocationStats()
  const selectedLocationName =
    selectedLocation === "all"
      ? "All Locations"
      : locations.find((l) => l.id === selectedLocation)?.name || "Unknown Location"

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Treatment Management</h1>
          <p className="text-muted-foreground">Manage treatments, pricing, and availability across all locations</p>
          {selectedLocation !== "all" && (
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline" className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                Viewing: {selectedLocationName}
              </Badge>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <LocationSwitcher
            locations={locations}
            selectedLocation={selectedLocation}
            onLocationChange={setSelectedLocation}
            showAllOption={true}
          />
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Treatment
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {selectedLocation === "all" ? "Total Treatments" : "Available Treatments"}
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTreatments}</div>
            <p className="text-xs text-muted-foreground">
              {selectedLocation === "all"
                ? `${treatments.filter((t) => !t.is_active).length} inactive`
                : `at ${selectedLocationName}`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Treatment Add-ons</CardTitle>
            <Plus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{addons.filter((a) => a.is_active).length}</div>
            <p className="text-xs text-muted-foreground">Available add-ons</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgDuration} min</div>
            <p className="text-xs text-muted-foreground">
              {selectedLocation === "all" ? "All treatments" : selectedLocationName}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.avgPrice}</div>
            <p className="text-xs text-muted-foreground">
              {selectedLocation === "all" ? "Base pricing" : "Location pricing"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Treatments</TabsTrigger>
          <TabsTrigger value="addons">Add-ons</TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search treatments..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.name}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Treatments Table */}
          <Card>
            <CardHeader>
              <CardTitle>
                Treatments ({filteredTreatments.length})
                {selectedLocation !== "all" && (
                  <Badge variant="outline" className="ml-2">
                    <Globe className="h-3 w-3 mr-1" />
                    {selectedLocationName}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {selectedLocation === "all"
                  ? "Manage your treatment catalog and location-specific settings"
                  : `Manage treatments available at ${selectedLocationName}`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Treatment</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>{selectedLocation === "all" ? "Base Price" : "Price"}</TableHead>
                      {selectedLocation === "all" && <TableHead>Locations</TableHead>}
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTreatments.map((treatment) => (
                      <TableRow key={treatment.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{treatment.name}</div>
                            <div className="text-sm text-muted-foreground">{treatment.description}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{treatment.category}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 mr-1 text-muted-foreground" />
                            {treatment.duration} min
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <DollarSign className="h-4 w-4 mr-1 text-muted-foreground" />
                            {selectedLocation === "all"
                              ? treatment.base_price
                              : getLocationPrice(treatment, selectedLocation)}
                            {selectedLocation !== "all" &&
                              getLocationPrice(treatment, selectedLocation) !== treatment.base_price && (
                                <Badge variant="outline" className="ml-2 text-xs">
                                  Base: ${treatment.base_price}
                                </Badge>
                              )}
                          </div>
                        </TableCell>
                        {selectedLocation === "all" && (
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {(treatment.location_settings || []).map((ls) => (
                                <Badge
                                  key={ls.location_id}
                                  variant={ls.is_available ? "default" : "secondary"}
                                  className="text-xs"
                                >
                                  <MapPin className="h-3 w-3 mr-1" />
                                  {ls.location_name}
                                  {ls.custom_price && <span className="ml-1">${ls.custom_price}</span>}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                        )}
                        <TableCell>
                          <Badge variant={treatment.is_active ? "default" : "secondary"}>
                            {treatment.is_active ? (
                              <>
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Active
                              </>
                            ) : (
                              <>
                                <AlertCircle className="h-3 w-3 mr-1" />
                                Inactive
                              </>
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => setEditingTreatment(treatment)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteTreatment(treatment.id)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {filteredTreatments.length === 0 && (
                <div className="text-center py-8">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No treatments found</h3>
                  <p className="text-muted-foreground mb-4">
                    {searchTerm || selectedCategory !== "all" || selectedLocation !== "all"
                      ? "Try adjusting your filters"
                      : "Get started by creating your first treatment"}
                  </p>
                  <Button onClick={() => setIsCreateDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Treatment
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="addons">
          <TreatmentAddonManager addons={addons} onAddonsChange={setAddons} />
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <TreatmentFormDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSubmit={handleCreateTreatment}
        locations={locations}
        categories={categories}
      />

      {editingTreatment && (
        <TreatmentFormDialog
          open={!!editingTreatment}
          onOpenChange={(open) => !open && setEditingTreatment(null)}
          onSubmit={handleEditTreatment}
          treatment={editingTreatment}
          locations={locations}
          categories={categories}
        />
      )}
    </div>
  )
}
