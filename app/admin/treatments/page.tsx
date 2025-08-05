"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  MapPin,
  Clock,
  DollarSign,
  Loader2,
  AlertCircle,
} from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { LocationSwitcher } from "@/components/location-switcher"
import { TreatmentFormDialog } from "@/components/treatment-form-dialog"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { useToast } from "@/hooks/use-toast"
import { getTreatments, getTreatmentAddons, deleteTreatment } from "@/lib/treatments"
import { getCategories } from "@/lib/categories"
import { getAllLocations } from "@/lib/locations"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  treatment_categories?: string
  consent_required: boolean
  consent_text?: string
  is_active: boolean
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
  }
  location_settings?: Array<{
    id: string
    location_id: string
    treatment_id: string
    is_available: boolean
    price?: number
    duration?: number
  }>
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  price: number
  base_price: number
  duration: number
  treatment_id?: string
  is_active: boolean
  consent_required?: boolean
  consent_text?: string
  created_at: string
}

interface Location {
  id: string
  name: string
  slug: string
  city: string
  state: string
  is_active: boolean
}

interface Category {
  id: string
  name: string
  color: string
  description?: string
}

export default function AdminTreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
  const [currentLocationId, setCurrentLocationId] = useState<string>("")
  const [showTreatmentDialog, setShowTreatmentDialog] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [deletingTreatment, setDeletingTreatment] = useState<Treatment | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      console.log("🔄 Loading treatments data...")

      // Load all data in parallel
      const [treatmentsData, addonsData, locationsResult, categoriesData] = await Promise.allSettled([
        getTreatments(),
        getTreatmentAddons(),
        getAllLocations(),
        getCategories(),
      ])

      // Handle treatments
      if (treatmentsData.status === "fulfilled") {
        console.log("✅ Treatments loaded:", treatmentsData.value.length)
        setTreatments(treatmentsData.value)
      } else {
        console.error("❌ Failed to load treatments:", treatmentsData.reason)
      }

      // Handle addons
      if (addonsData.status === "fulfilled") {
        console.log("✅ Addons loaded:", addonsData.value.length)
        setAddons(addonsData.value)
      } else {
        console.error("❌ Failed to load addons:", addonsData.reason)
      }

      // Handle locations
      if (locationsResult.status === "fulfilled" && locationsResult.value.success) {
        console.log("✅ Locations loaded:", locationsResult.value.locations?.length)
        setLocations(locationsResult.value.locations || [])

        // Set first location as default if none selected
        if (!currentLocationId && locationsResult.value.locations && locationsResult.value.locations.length > 0) {
          setCurrentLocationId(locationsResult.value.locations[0].id)
        }
      } else {
        console.error(
          "❌ Failed to load locations:",
          locationsResult.status === "rejected" ? locationsResult.reason : "No locations",
        )
      }

      // Handle categories
      if (categoriesData.status === "fulfilled") {
        console.log("✅ Categories loaded:", categoriesData.value?.length)
        setCategories(categoriesData.value || [])
      } else {
        console.error("❌ Failed to load categories:", categoriesData.reason)
      }
    } catch (err) {
      console.error("❌ Error loading data:", err)
      setError(err instanceof Error ? err.message : "Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTreatment = () => {
    setEditingTreatment(null)
    setShowTreatmentDialog(true)
  }

  const handleEditTreatment = (treatment: Treatment) => {
    setEditingTreatment(treatment)
    setShowTreatmentDialog(true)
  }

  const handleDeleteTreatment = async (treatment: Treatment) => {
    try {
      const success = await deleteTreatment(treatment.id)
      if (success) {
        await loadData()
        setDeletingTreatment(null)
        toast({
          title: "Success",
          description: "Treatment deleted successfully",
        })
      }
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const handleTreatmentSaved = () => {
    loadData()
    setShowTreatmentDialog(false)
    setEditingTreatment(null)
  }

  const handleLocationChange = (locationId: string) => {
    setCurrentLocationId(locationId)
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = selectedCategory === "all" || treatment.treatment_categories === selectedCategory

    const matchesLocation =
      selectedLocation === "all" ||
      treatment.location_settings?.some((ls) => ls.location_id === selectedLocation && ls.is_available)

    return matchesSearch && matchesCategory && matchesLocation
  })

  const stats = {
    totalTreatments: treatments.length,
    activeTreatments: treatments.filter((t) => t.is_active).length,
    totalAddons: addons.length,
    activeAddons: addons.filter((a) => a.is_active).length,
    withLocations: treatments.filter((t) => t.location_settings && t.location_settings.length > 0).length,
    avgDuration:
      treatments.length > 0
        ? Math.round(treatments.reduce((sum, t) => sum + (t.duration || 0), 0) / treatments.length)
        : 0,
    avgPrice:
      treatments.length > 0
        ? Math.round(treatments.reduce((sum, t) => sum + (t.base_price || 0), 0) / treatments.length)
        : 0,
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price || 0)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading treatments...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Header with Location Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Treatment Management</h1>
          <p className="text-muted-foreground">Manage treatments, add-ons, and location settings</p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {/* Location Switcher for Admin */}
          <div className="w-full sm:w-auto">
            <LocationSwitcher
              currentLocationId={currentLocationId}
              onLocationChange={handleLocationChange}
              variant="compact"
            />
          </div>

          <Button onClick={handleCreateTreatment}>
            <Plus className="h-4 w-4 mr-2" />
            Add Treatment
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTreatments}</div>
            <p className="text-xs text-muted-foreground">{stats.activeTreatments} active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Add-ons</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAddons}</div>
            <p className="text-xs text-muted-foreground">{stats.activeAddons} active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">With Locations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.withLocations}</div>
            <p className="text-xs text-muted-foreground">assigned to locations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgDuration}</div>
            <p className="text-xs text-muted-foreground">minutes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Price</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPrice(stats.avgPrice)}</div>
            <p className="text-xs text-muted-foreground">base price</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories.length}</div>
            <p className="text-xs text-muted-foreground">available</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Locations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{locations.length}</div>
            <p className="text-xs text-muted-foreground">available</p>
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
                      <SelectItem key={category.id} value={category.id}>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                          {category.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger className="w-full sm:w-48">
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
            </CardContent>
          </Card>

          {/* Treatments Table */}
          <Card>
            <CardHeader>
              <CardTitle>Treatments ({filteredTreatments.length})</CardTitle>
              <CardDescription>Manage your spa treatments and their settings</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Locations</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTreatments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <div className="text-muted-foreground">
                            {treatments.length === 0
                              ? "No treatments found. Click 'Add Treatment' to create your first treatment."
                              : "No treatments found matching your criteria"}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredTreatments.map((treatment) => (
                        <TableRow key={treatment.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{treatment.name}</div>
                              {treatment.description && (
                                <div className="text-sm text-muted-foreground line-clamp-1">
                                  {treatment.description}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {treatment.category ? (
                              <Badge
                                variant="secondary"
                                style={{
                                  backgroundColor: treatment.category.color + "20",
                                  color: treatment.category.color,
                                  borderColor: treatment.category.color + "40",
                                }}
                              >
                                {treatment.category.name}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground text-sm">No category</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-3 w-3" />
                              {treatment.base_price || 0}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {treatment.duration || 0}m
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {treatment.location_settings?.filter((ls) => ls.is_available).length || 0}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={treatment.is_active ? "default" : "secondary"}>
                              {treatment.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleEditTreatment(treatment)}>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setDeletingTreatment(treatment)}
                                  className="text-destructive"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="addons">
          <TreatmentAddonManager addons={addons} treatments={treatments} onAddonsChange={loadData} />
        </TabsContent>
      </Tabs>

      {/* Treatment Form Dialog */}
      <TreatmentFormDialog
        open={showTreatmentDialog}
        onOpenChange={setShowTreatmentDialog}
        treatment={editingTreatment}
        locations={locations}
        categories={categories}
        onSaved={handleTreatmentSaved}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingTreatment} onOpenChange={() => setDeletingTreatment(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Treatment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingTreatment?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingTreatment && handleDeleteTreatment(deletingTreatment)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
