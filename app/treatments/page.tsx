"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Search, Edit, Trash2, Clock, DollarSign, X, AlertCircle, Tag } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  getTreatments,
  getTreatmentAddons,
  createTreatment,
  createTreatmentAddon,
  updateTreatment,
  updateTreatmentAddon,
  deleteTreatment,
  deleteTreatmentAddon,
  type Treatment,
  type TreatmentAddon,
  type CreateTreatmentData,
  type CreateAddonData,
} from "@/lib/treatments"
import { getCategories, type TreatmentCategory } from "@/lib/categories"
import { supabase } from "@/lib/supabase"

interface Location {
  id: string
  name: string
  slug: string
}

interface LoadingState {
  treatments: boolean
  addons: boolean
  categories: boolean
  locations: boolean
}

interface ErrorState {
  treatments: string | null
  addons: string | null
  categories: string | null
  locations: string | null
  general: string | null
}

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [locations, setLocations] = useState<Location[]>([])

  const [loading, setLoading] = useState<LoadingState>({
    treatments: true,
    addons: true,
    categories: true,
    locations: true,
  })

  const [errors, setErrors] = useState<ErrorState>({
    treatments: null,
    addons: null,
    categories: null,
    locations: null,
    general: null,
  })

  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
  const [isCreateTreatmentOpen, setIsCreateTreatmentOpen] = useState(false)
  const [isCreateAddonOpen, setIsCreateAddonOpen] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const { toast } = useToast()

  // Form states
  const [treatmentForm, setTreatmentForm] = useState({
    name: "",
    description: "",
    duration: "",
    price: "",
    treatment_categories: "",
    location_id: "",
  })

  const [addonForm, setAddonForm] = useState({
    name: "",
    description: "",
    duration: "",
    price: "",
    treatment_categories: "",
    location_id: "",
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    console.log("🔄 Starting data load...")

    // Reset errors
    setErrors({
      treatments: null,
      addons: null,
      categories: null,
      locations: null,
      general: null,
    })

    // Load categories first as they're needed for other components
    await loadCategories()
    await loadLocations()
    await loadTreatments()
    await loadAddons()
  }

  const loadCategories = async () => {
    try {
      console.log("📂 Loading categories...")
      setLoading((prev) => ({ ...prev, categories: true }))

      const categoriesData = await getCategories(true)
      console.log("📂 Categories loaded:", categoriesData.length, "items")

      setCategories(categoriesData)
      setErrors((prev) => ({ ...prev, categories: null }))
    } catch (error) {
      console.error("❌ Error loading categories:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to load categories"
      setErrors((prev) => ({ ...prev, categories: errorMessage }))
      toast({
        title: "Error Loading Categories",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading((prev) => ({ ...prev, categories: false }))
    }
  }

  const loadLocations = async () => {
    try {
      console.log("🏢 Loading locations...")
      setLoading((prev) => ({ ...prev, locations: true }))

      const { data: locationsData, error } = await supabase
        .from("locations")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("name")

      if (error) throw error

      console.log("🏢 Locations loaded:", locationsData?.length || 0, "items")
      setLocations(locationsData || [])
      setErrors((prev) => ({ ...prev, locations: null }))
    } catch (error) {
      console.error("❌ Error loading locations:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to load locations"
      setErrors((prev) => ({ ...prev, locations: errorMessage }))
      toast({
        title: "Error Loading Locations",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading((prev) => ({ ...prev, locations: false }))
    }
  }

  const loadTreatments = async () => {
    try {
      console.log("💊 Loading treatments...")
      setLoading((prev) => ({ ...prev, treatments: true }))

      const treatmentsData = await getTreatments({ isActive: true })
      console.log("💊 Treatments loaded:", treatmentsData.length, "items")

      setTreatments(treatmentsData)
      setErrors((prev) => ({ ...prev, treatments: null }))
    } catch (error) {
      console.error("❌ Error loading treatments:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to load treatments"
      setErrors((prev) => ({ ...prev, treatments: errorMessage }))
      toast({
        title: "Error Loading Treatments",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading((prev) => ({ ...prev, treatments: false }))
    }
  }

  const loadAddons = async () => {
    try {
      console.log("➕ Loading add-ons...")
      setLoading((prev) => ({ ...prev, addons: true }))

      const addonsData = await getTreatmentAddons({ isActive: true })
      console.log("➕ Add-ons loaded:", addonsData.length, "items")

      setAddons(addonsData)
      setErrors((prev) => ({ ...prev, addons: null }))
    } catch (error) {
      console.error("❌ Error loading add-ons:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to load add-ons"
      setErrors((prev) => ({ ...prev, addons: errorMessage }))
      toast({
        title: "Error Loading Add-ons",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading((prev) => ({ ...prev, addons: false }))
    }
  }

  const getCategoryById = (id: string | null) => {
    if (!id) return null
    return categories.find((cat) => cat.id === id)
  }

  const getLocationById = (id: string | null) => {
    if (!id) return null
    return locations.find((loc) => loc.id === id)
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const formatDuration = (minutes: number) => {
    if (minutes === 0) return "No time"
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (treatment.description && treatment.description.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesCategory = selectedCategory === "all" || treatment.treatment_categories === selectedCategory
    const matchesLocation =
      selectedLocation === "all" || treatment.location_id === selectedLocation || treatment.location_id === null
    return matchesSearch && matchesCategory && matchesLocation
  })

  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (addon.description && addon.description.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesCategory = selectedCategory === "all" || addon.treatment_categories === selectedCategory
    const matchesLocation =
      selectedLocation === "all" || addon.location_id === selectedLocation || addon.location_id === null
    return matchesSearch && matchesCategory && matchesLocation
  })

  const handleCreateTreatment = async () => {
    try {
      const treatmentData: CreateTreatmentData = {
        name: treatmentForm.name,
        description: treatmentForm.description || undefined,
        duration: Number.parseInt(treatmentForm.duration),
        price: Number.parseFloat(treatmentForm.price),
        treatment_categories: treatmentForm.treatment_categories || undefined,
        location_id: treatmentForm.location_id || undefined,
      }

      const newTreatment = await createTreatment(treatmentData)
      setTreatments([...treatments, newTreatment])

      setTreatmentForm({
        name: "",
        description: "",
        duration: "",
        price: "",
        treatment_categories: "",
        location_id: "",
      })
      setIsCreateTreatmentOpen(false)

      toast({
        title: "Success",
        description: "Treatment created successfully",
      })
    } catch (error) {
      console.error("Error creating treatment:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create treatment",
        variant: "destructive",
      })
    }
  }

  const handleUpdateTreatment = async () => {
    if (!editingTreatment) return

    try {
      const updatedTreatment = await updateTreatment(editingTreatment.id, {
        name: treatmentForm.name,
        description: treatmentForm.description || undefined,
        duration: Number.parseInt(treatmentForm.duration),
        price: Number.parseFloat(treatmentForm.price),
        treatment_categories: treatmentForm.treatment_categories || undefined,
        location_id: treatmentForm.location_id || undefined,
      })

      setTreatments(treatments.map((t) => (t.id === editingTreatment.id ? updatedTreatment : t)))
      setEditingTreatment(null)
      setTreatmentForm({
        name: "",
        description: "",
        duration: "",
        price: "",
        treatment_categories: "",
        location_id: "",
      })

      toast({
        title: "Success",
        description: "Treatment updated successfully",
      })
    } catch (error) {
      console.error("Error updating treatment:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update treatment",
        variant: "destructive",
      })
    }
  }

  const handleDeleteTreatment = async (id: string) => {
    try {
      await deleteTreatment(id)
      setTreatments(treatments.filter((t) => t.id !== id))

      toast({
        title: "Success",
        description: "Treatment deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const handleCreateAddon = async () => {
    try {
      const addonData: CreateAddonData = {
        name: addonForm.name,
        description: addonForm.description || undefined,
        duration: Number.parseInt(addonForm.duration),
        price: Number.parseFloat(addonForm.price),
        treatment_categories: addonForm.treatment_categories || undefined,
        location_id: addonForm.location_id || undefined,
      }

      const newAddon = await createTreatmentAddon(addonData)
      setAddons([...addons, newAddon])

      setAddonForm({
        name: "",
        description: "",
        duration: "",
        price: "",
        treatment_categories: "",
        location_id: "",
      })
      setIsCreateAddonOpen(false)

      toast({
        title: "Success",
        description: "Add-on created successfully",
      })
    } catch (error) {
      console.error("Error creating add-on:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create add-on",
        variant: "destructive",
      })
    }
  }

  const handleUpdateAddon = async () => {
    if (!editingAddon) return

    try {
      const updatedAddon = await updateTreatmentAddon(editingAddon.id, {
        name: addonForm.name,
        description: addonForm.description || undefined,
        duration: Number.parseInt(addonForm.duration),
        price: Number.parseFloat(addonForm.price),
        treatment_categories: addonForm.treatment_categories || undefined,
        location_id: addonForm.location_id || undefined,
      })

      setAddons(addons.map((a) => (a.id === editingAddon.id ? updatedAddon : a)))
      setEditingAddon(null)
      setAddonForm({
        name: "",
        description: "",
        duration: "",
        price: "",
        treatment_categories: "",
        location_id: "",
      })

      toast({
        title: "Success",
        description: "Add-on updated successfully",
      })
    } catch (error) {
      console.error("Error updating add-on:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update add-on",
        variant: "destructive",
      })
    }
  }

  const handleDeleteAddon = async (id: string) => {
    try {
      await deleteTreatmentAddon(id)
      setAddons(addons.filter((a) => a.id !== id))

      toast({
        title: "Success",
        description: "Add-on deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting add-on:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete add-on",
        variant: "destructive",
      })
    }
  }

  const startEditTreatment = (treatment: Treatment) => {
    setEditingTreatment(treatment)
    setTreatmentForm({
      name: treatment.name,
      description: treatment.description || "",
      duration: treatment.duration.toString(),
      price: treatment.price.toString(),
      treatment_categories: treatment.treatment_categories || "",
      location_id: treatment.location_id || "",
    })
  }

  const startEditAddon = (addon: TreatmentAddon) => {
    setEditingAddon(addon)
    setAddonForm({
      name: addon.name,
      description: addon.description || "",
      duration: addon.duration.toString(),
      price: addon.price.toString(),
      treatment_categories: addon.treatment_categories || "",
      location_id: addon.location_id || "",
    })
  }

  const clearFilters = () => {
    setSearchTerm("")
    setSelectedCategory("all")
    setSelectedLocation("all")
  }

  const isLoading = loading.treatments || loading.addons || loading.categories || loading.locations
  const hasErrors = Object.values(errors).some((error) => error !== null)

  // Debug information
  console.log("🔍 Debug Info:", {
    treatments: treatments.length,
    addons: addons.length,
    categories: categories.length,
    locations: locations.length,
    loading,
    errors,
    filteredTreatments: filteredTreatments.length,
    filteredAddons: filteredAddons.length,
  })

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <div className="text-lg">Loading treatments data...</div>
            <div className="text-sm text-muted-foreground">
              {loading.categories && "Loading categories..."}
              {loading.locations && "Loading locations..."}
              {loading.treatments && "Loading treatments..."}
              {loading.addons && "Loading add-ons..."}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Treatments & Add-ons</h1>
          <p className="text-muted-foreground">Manage your treatment services and add-on options</p>
        </div>
      </div>

      {/* Error Display */}
      {hasErrors && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              {errors.general && <div>General: {errors.general}</div>}
              {errors.categories && <div>Categories: {errors.categories}</div>}
              {errors.locations && <div>Locations: {errors.locations}</div>}
              {errors.treatments && <div>Treatments: {errors.treatments}</div>}
              {errors.addons && <div>Add-ons: {errors.addons}</div>}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Debug Information (remove in production) */}
      <Card className="bg-muted/50">
        <CardHeader>
          <CardTitle className="text-sm">Debug Information</CardTitle>
        </CardHeader>
        <CardContent className="text-xs space-y-2">
          <div>Categories: {categories.length} loaded</div>
          <div>Locations: {locations.length} loaded</div>
          <div>Treatments: {treatments.length} loaded</div>
          <div>Add-ons: {addons.length} loaded</div>
          <div>Filtered Treatments: {filteredTreatments.length}</div>
          <div>Filtered Add-ons: {filteredAddons.length}</div>
        </CardContent>
      </Card>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search treatments and add-ons..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[180px]">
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
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  <SelectItem value="global">Global</SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {(searchTerm || selectedCategory !== "all" || selectedLocation !== "all") && (
                <Button variant="outline" size="icon" onClick={clearFilters}>
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Treatments ({filteredTreatments.length})</TabsTrigger>
          <TabsTrigger value="addons">Add-ons ({filteredAddons.length})</TabsTrigger>
          <TabsTrigger value="categories">Categories ({categories.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Treatments</h2>
            <Dialog open={isCreateTreatmentOpen} onOpenChange={setIsCreateTreatmentOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Treatment
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Create New Treatment</DialogTitle>
                  <DialogDescription>Add a new treatment service to your offerings.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      value={treatmentForm.name}
                      onChange={(e) => setTreatmentForm({ ...treatmentForm, name: e.target.value })}
                      placeholder="Treatment name"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={treatmentForm.description}
                      onChange={(e) => setTreatmentForm({ ...treatmentForm, description: e.target.value })}
                      placeholder="Treatment description"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="duration">Duration (minutes)</Label>
                      <Input
                        id="duration"
                        type="number"
                        value={treatmentForm.duration}
                        onChange={(e) => setTreatmentForm({ ...treatmentForm, duration: e.target.value })}
                        placeholder="60"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="price">Price</Label>
                      <Input
                        id="price"
                        type="number"
                        step="0.01"
                        value={treatmentForm.price}
                        onChange={(e) => setTreatmentForm({ ...treatmentForm, price: e.target.value })}
                        placeholder="100.00"
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={treatmentForm.treatment_categories}
                      onValueChange={(value) => setTreatmentForm({ ...treatmentForm, treatment_categories: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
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
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="location">Location</Label>
                    <Select
                      value={treatmentForm.location_id}
                      onValueChange={(value) => setTreatmentForm({ ...treatmentForm, location_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select location (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="global">Global (All Locations)</SelectItem>
                        {locations.map((location) => (
                          <SelectItem key={location.id} value={location.id}>
                            {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" onClick={handleCreateTreatment}>
                    Create Treatment
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredTreatments.map((treatment) => {
              const category = getCategoryById(treatment.treatment_categories)
              const location = getLocationById(treatment.location_id)

              return (
                <Card key={treatment.id}>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{treatment.name}</CardTitle>
                        {treatment.description && (
                          <CardDescription className="text-sm">{treatment.description}</CardDescription>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => startEditTreatment(treatment)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteTreatment(treatment.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {formatDuration(treatment.duration)}
                      </div>
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-4 w-4" />
                        {formatPrice(treatment.price)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {category && (
                        <Badge
                          variant="secondary"
                          style={{
                            backgroundColor: `${category.color}20`,
                            color: category.color,
                            borderColor: category.color,
                          }}
                        >
                          {category.name}
                        </Badge>
                      )}
                      {location ? (
                        <Badge variant="outline">{location.name}</Badge>
                      ) : (
                        <Badge variant="outline">Global</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {filteredTreatments.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-muted-foreground text-center">
                  <p className="text-lg font-medium">No treatments found</p>
                  <p className="text-sm">
                    {searchTerm || selectedCategory !== "all" || selectedLocation !== "all"
                      ? "Try adjusting your search or filters"
                      : "Create your first treatment to get started"}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Add-ons</h2>
            <Dialog open={isCreateAddonOpen} onOpenChange={setIsCreateAddonOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Add-on
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Create New Add-on</DialogTitle>
                  <DialogDescription>Add a new add-on service to enhance your treatments.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="addon-name">Name</Label>
                    <Input
                      id="addon-name"
                      value={addonForm.name}
                      onChange={(e) => setAddonForm({ ...addonForm, name: e.target.value })}
                      placeholder="Add-on name"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="addon-description">Description</Label>
                    <Textarea
                      id="addon-description"
                      value={addonForm.description}
                      onChange={(e) => setAddonForm({ ...addonForm, description: e.target.value })}
                      placeholder="Add-on description"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="addon-duration">Duration (minutes)</Label>
                      <Input
                        id="addon-duration"
                        type="number"
                        value={addonForm.duration}
                        onChange={(e) => setAddonForm({ ...addonForm, duration: e.target.value })}
                        placeholder="0"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="addon-price">Price</Label>
                      <Input
                        id="addon-price"
                        type="number"
                        step="0.01"
                        value={addonForm.price}
                        onChange={(e) => setAddonForm({ ...addonForm, price: e.target.value })}
                        placeholder="25.00"
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="addon-category">Category</Label>
                    <Select
                      value={addonForm.treatment_categories}
                      onValueChange={(value) => setAddonForm({ ...addonForm, treatment_categories: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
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
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="addon-location">Location</Label>
                    <Select
                      value={addonForm.location_id}
                      onValueChange={(value) => setAddonForm({ ...addonForm, location_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select location (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="global">Global (All Locations)</SelectItem>
                        {locations.map((location) => (
                          <SelectItem key={location.id} value={location.id}>
                            {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" onClick={handleCreateAddon}>
                    Create Add-on
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredAddons.map((addon) => {
              const category = getCategoryById(addon.treatment_categories)
              const location = getLocationById(addon.location_id)

              return (
                <Card key={addon.id}>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{addon.name}</CardTitle>
                        {addon.description && (
                          <CardDescription className="text-sm">{addon.description}</CardDescription>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => startEditAddon(addon)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteAddon(addon.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {formatDuration(addon.duration)}
                      </div>
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-4 w-4" />
                        {formatPrice(addon.price)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {category && (
                        <Badge
                          variant="secondary"
                          style={{
                            backgroundColor: `${category.color}20`,
                            color: category.color,
                            borderColor: category.color,
                          }}
                        >
                          {category.name}
                        </Badge>
                      )}
                      {location ? (
                        <Badge variant="outline">{location.name}</Badge>
                      ) : (
                        <Badge variant="outline">Global</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {filteredAddons.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-muted-foreground text-center">
                  <p className="text-lg font-medium">No add-ons found</p>
                  <p className="text-sm">
                    {searchTerm || selectedCategory !== "all" || selectedLocation !== "all"
                      ? "Try adjusting your search or filters"
                      : "Create your first add-on to get started"}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Categories Overview</h2>
            <Button onClick={() => (window.location.href = "/admin/categories")}>
              <Tag className="h-4 w-4 mr-2" />
              Manage Categories
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
              const treatmentCount = treatments.filter((t) => t.treatment_categories === category.id).length
              const addonCount = addons.filter((a) => a.treatment_categories === category.id).length
              const totalCount = treatmentCount + addonCount

              return (
                <Card key={category.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full flex-shrink-0" style={{ backgroundColor: category.color }} />
                      <div className="flex-1">
                        <CardTitle className="text-lg">{category.name}</CardTitle>
                        {category.description && (
                          <CardDescription className="text-sm">{category.description}</CardDescription>
                        )}
                      </div>
                      {category.icon && <span className="text-lg">{category.icon}</span>}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div>{treatmentCount} treatments</div>
                      <div>{addonCount} add-ons</div>
                      <div className="font-medium">{totalCount} total</div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant={category.is_active ? "default" : "secondary"}>
                        {category.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {categories.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Tag className="h-12 w-12 text-muted-foreground mb-4" />
                <div className="text-muted-foreground text-center">
                  <p className="text-lg font-medium">No categories found</p>
                  <p className="text-sm mb-4">Create categories to organize your treatments and add-ons</p>
                  <Button onClick={() => (window.location.href = "/admin/categories")}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Categories
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Edit Treatment Dialog */}
      <Dialog open={!!editingTreatment} onOpenChange={() => setEditingTreatment(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Treatment</DialogTitle>
            <DialogDescription>Update the treatment details.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={treatmentForm.name}
                onChange={(e) => setTreatmentForm({ ...treatmentForm, name: e.target.value })}
                placeholder="Treatment name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={treatmentForm.description}
                onChange={(e) => setTreatmentForm({ ...treatmentForm, description: e.target.value })}
                placeholder="Treatment description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-duration">Duration (minutes)</Label>
                <Input
                  id="edit-duration"
                  type="number"
                  value={treatmentForm.duration}
                  onChange={(e) => setTreatmentForm({ ...treatmentForm, duration: e.target.value })}
                  placeholder="60"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-price">Price</Label>
                <Input
                  id="edit-price"
                  type="number"
                  step="0.01"
                  value={treatmentForm.price}
                  onChange={(e) => setTreatmentForm({ ...treatmentForm, price: e.target.value })}
                  placeholder="100.00"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-category">Category</Label>
              <Select
                value={treatmentForm.treatment_categories}
                onValueChange={(value) => setTreatmentForm({ ...treatmentForm, treatment_categories: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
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
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-location">Location</Label>
              <Select
                value={treatmentForm.location_id}
                onValueChange={(value) => setTreatmentForm({ ...treatmentForm, location_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select location (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="global">Global (All Locations)</SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" onClick={handleUpdateTreatment}>
              Update Treatment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Add-on Dialog */}
      <Dialog open={!!editingAddon} onOpenChange={() => setEditingAddon(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Add-on</DialogTitle>
            <DialogDescription>Update the add-on details.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-addon-name">Name</Label>
              <Input
                id="edit-addon-name"
                value={addonForm.name}
                onChange={(e) => setAddonForm({ ...addonForm, name: e.target.value })}
                placeholder="Add-on name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-addon-description">Description</Label>
              <Textarea
                id="edit-addon-description"
                value={addonForm.description}
                onChange={(e) => setAddonForm({ ...addonForm, description: e.target.value })}
                placeholder="Add-on description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-addon-duration">Duration (minutes)</Label>
                <Input
                  id="edit-addon-duration"
                  type="number"
                  value={addonForm.duration}
                  onChange={(e) => setAddonForm({ ...addonForm, duration: e.target.value })}
                  placeholder="0"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-addon-price">Price</Label>
                <Input
                  id="edit-addon-price"
                  type="number"
                  step="0.01"
                  value={addonForm.price}
                  onChange={(e) => setAddonForm({ ...addonForm, price: e.target.value })}
                  placeholder="25.00"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-addon-category">Category</Label>
              <Select
                value={addonForm.treatment_categories}
                onValueChange={(value) => setAddonForm({ ...addonForm, treatment_categories: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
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
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-addon-location">Location</Label>
              <Select
                value={addonForm.location_id}
                onValueChange={(value) => setAddonForm({ ...addonForm, location_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select location (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="global">Global (All Locations)</SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" onClick={handleUpdateAddon}>
              Update Add-on
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
