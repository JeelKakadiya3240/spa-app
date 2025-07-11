"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { toast } from "@/hooks/use-toast"
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Package,
  DollarSign,
  Clock,
  MapPin,
  AlertCircle,
  Settings,
  Building,
  Tags,
  Loader2,
  Activity,
  TestTube,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { CategoryManagement } from "@/components/category-management"
import { TreatmentSystemTester } from "@/components/treatment-system-tester"
import { LocationSystemTester } from "@/components/location-system-tester"
import { PackageManagement } from "@/components/package-management"
import { InventoryDashboard } from "@/components/products/inventory-dashboard"
import { ProductListManagement } from "@/components/products/product-list-management"
import { ProductCategoriesManagement } from "@/components/products/product-categories-management"
import { ProductCreationForm } from "@/components/products/product-creation-form"
import { supabase } from "@/lib/supabase"
import { getTreatments, createTreatment, updateTreatment, deleteTreatment, getTreatmentAddons } from "@/lib/treatments"

interface Treatment {
  id: string
  name: string
  description: string | null
  duration: number
  base_price: number
  treatment_categories: string | null
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
    icon: string | null
  }
}

interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number
  treatment_id: string | null
  treatment_categories: string | null
  consent_required: boolean
  consent_text: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

interface TreatmentCategory {
  id: string
  name: string
  color: string
  description: string | null
  is_active: boolean
}

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  is_active: boolean
  slug: string
}

function TreatmentsPageContent() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [createTreatmentOpen, setCreateTreatmentOpen] = useState(false)
  const [editTreatmentOpen, setEditTreatmentOpen] = useState(false)
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [creating, setCreating] = useState(false)
  const [isCreateProductDialogOpen, setIsCreateProductDialogOpen] = useState(false)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  // Treatment form state
  const [treatmentForm, setTreatmentForm] = useState({
    name: "",
    description: "",
    duration: 60,
    base_price: 0,
    treatment_categories: "",
    consent_required: false,
    consent_text: "",
    is_active: true,
  })

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    avgPrice: 0,
  })

  useEffect(() => {
    loadData()
    loadCurrentLocation()
  }, [])

  const loadCurrentLocation = () => {
    // Get current location from localStorage
    const locationId = localStorage.getItem("currentLocationId")
    if (locationId) {
      // Find the location from the loaded locations
      const location = locations.find((l) => l.id === locationId)
      if (location) {
        setCurrentLocation(location)
      } else {
        // Set first location as default
        if (locations.length > 0) {
          setCurrentLocation(locations[0])
        }
      }
    } else if (locations.length > 0) {
      setCurrentLocation(locations[0])
    }
  }

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Load treatments
      const treatmentsData = await getTreatments({ isActive: undefined })
      setTreatments(treatmentsData || [])

      // Calculate stats
      const total = treatmentsData?.length || 0
      const active = treatmentsData?.filter((t) => t.is_active).length || 0
      const inactive = total - active
      const avgPrice = total > 0 ? treatmentsData.reduce((sum, t) => sum + t.base_price, 0) / total : 0

      setStats({ total, active, inactive, avgPrice })

      // Load addons
      const addonsData = await getTreatmentAddons({ isActive: undefined })
      setAddons(addonsData || [])

      // Load categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from("treatment_categories")
        .select("*")
        .eq("is_active", true)
        .order("name")

      if (categoriesError) {
        console.error("Error loading categories:", categoriesError)
      } else {
        setCategories(categoriesData || [])
      }

      // Load locations
      const { data: locationsData, error: locationsError } = await supabase
        .from("locations")
        .select("*")
        .eq("is_active", true)
        .order("name")

      if (locationsError) {
        console.error("Error loading locations:", locationsError)
      } else {
        setLocations(locationsData || [])
      }
    } catch (error) {
      console.error("Error loading data:", error)
      setError("Failed to load data. Please try again.")
      toast({
        title: "Error Loading Data",
        description: "Failed to load treatments and addons",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const resetTreatmentForm = () => {
    setTreatmentForm({
      name: "",
      description: "",
      duration: 60,
      base_price: 0,
      treatment_categories: "",
      consent_required: false,
      consent_text: "",
      is_active: true,
    })
    setSelectedTreatment(null)
  }

  const handleCreateTreatment = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!treatmentForm.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Treatment name is required",
        variant: "destructive",
      })
      return
    }

    try {
      setCreating(true)

      const treatmentData = {
        name: treatmentForm.name.trim(),
        description: treatmentForm.description.trim() || undefined,
        duration: treatmentForm.duration,
        base_price: treatmentForm.base_price,
        treatment_categories: treatmentForm.treatment_categories || undefined,
      }

      await createTreatment(treatmentData)

      toast({
        title: "Treatment Created",
        description: `${treatmentForm.name} has been created successfully`,
      })

      resetTreatmentForm()
      setCreateTreatmentOpen(false)
      loadData()
    } catch (error) {
      console.error("Error creating treatment:", error)
      toast({
        title: "Error Creating Treatment",
        description: error instanceof Error ? error.message : "Failed to create treatment",
        variant: "destructive",
      })
    } finally {
      setCreating(false)
    }
  }

  const handleUpdateTreatment = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedTreatment || !treatmentForm.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Treatment name is required",
        variant: "destructive",
      })
      return
    }

    try {
      setCreating(true)

      const treatmentData = {
        name: treatmentForm.name.trim(),
        description: treatmentForm.description.trim() || undefined,
        duration: treatmentForm.duration,
        base_price: treatmentForm.base_price,
        treatment_categories: treatmentForm.treatment_categories || undefined,
        is_active: treatmentForm.is_active,
      }

      await updateTreatment(selectedTreatment.id, treatmentData)

      toast({
        title: "Treatment Updated",
        description: `${treatmentForm.name} has been updated successfully`,
      })

      resetTreatmentForm()
      setEditTreatmentOpen(false)
      loadData()
    } catch (error) {
      console.error("Error updating treatment:", error)
      toast({
        title: "Error Updating Treatment",
        description: error instanceof Error ? error.message : "Failed to update treatment",
        variant: "destructive",
      })
    } finally {
      setCreating(false)
    }
  }

  const handleEditTreatment = (treatment: Treatment) => {
    setSelectedTreatment(treatment)
    setTreatmentForm({
      name: treatment.name,
      description: treatment.description || "",
      duration: treatment.duration,
      base_price: treatment.base_price,
      treatment_categories: treatment.treatment_categories || "",
      consent_required: treatment.consent_required || false,
      consent_text: treatment.consent_text || "",
      is_active: treatment.is_active,
    })
    setEditTreatmentOpen(true)
  }

  const handleDeleteTreatment = async (id: string) => {
    try {
      await deleteTreatment(id)

      toast({
        title: "Treatment Deleted",
        description: "Treatment has been deleted successfully",
      })

      loadData()
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const handleEditAddon = (addon: TreatmentAddon) => {
    // This will be handled by the TreatmentAddonManager component
    console.log("Edit addon:", addon)
  }

  const handleDeleteAddon = async (id: string) => {
    try {
      const { error } = await supabase
        .from("treatment_addons")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)

      if (error) throw error

      toast({
        title: "Add-on Deactivated",
        description: "Add-on has been deactivated successfully",
      })

      loadData()
    } catch (error) {
      console.error("Error deactivating addon:", error)
      toast({
        title: "Error",
        description: "Failed to deactivate add-on",
        variant: "destructive",
      })
    }
  }

  const handleProductCreated = () => {
    setIsCreateProductDialogOpen(false)
    setRefreshTrigger((prev) => prev + 1)
  }

  const handleStockAdjustment = async (inventoryId: string, adjustment: number, type: string, notes?: string) => {
    try {
      const response = await fetch("/api/products/inventory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inventory_id: inventoryId,
          adjustment_type: type,
          quantity: adjustment,
          reason: type,
          notes,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to adjust stock")
      }

      // Trigger refresh
      setRefreshTrigger((prev) => prev + 1)
    } catch (error) {
      console.error("Error adjusting stock:", error)
      throw error
    }
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (treatment.description && treatment.description.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesCategory = selectedCategory === "all" || treatment.treatment_categories === selectedCategory
    return matchesSearch && matchesCategory
  })

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Products & Services</h1>
          <p className="text-muted-foreground">
            Manage treatments, products, pricing, packages, and location-specific configurations
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Total Treatments</p>
                <p className="text-2xl font-bold">{stats.total}</p>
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
                <p className="text-2xl font-bold">{stats.active}</p>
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
                <p className="text-2xl font-bold">{stats.inactive}</p>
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

      {/* Main Content */}
      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList className="grid w-full grid-cols-9">
          <TabsTrigger value="treatments">Treatments</TabsTrigger>
          <TabsTrigger value="addons">Add-ons</TabsTrigger>
          <TabsTrigger value="packages">
            <Package className="h-4 w-4 mr-2" />
            Packages
          </TabsTrigger>
          <TabsTrigger value="products">
            <Package className="h-4 w-4 mr-2" />
            Products
          </TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="product-categories">
            <Tags className="h-4 w-4 mr-1" />
            Product Categories
          </TabsTrigger>
          <TabsTrigger value="locations">Location Management</TabsTrigger>
          <TabsTrigger value="test-treatments">
            <TestTube className="h-4 w-4 mr-2" />
            Test Treatments
          </TabsTrigger>
          <TabsTrigger value="test-locations">
            <MapPin className="h-4 w-4 mr-2" />
            Test Locations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Treatments ({treatments.length})</CardTitle>
                  <CardDescription>Manage your spa treatments and services</CardDescription>
                </div>
                <Dialog open={createTreatmentOpen} onOpenChange={setCreateTreatmentOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={resetTreatmentForm}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Treatment
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Create New Treatment</DialogTitle>
                      <DialogDescription>Add a new treatment to your spa services</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateTreatment} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="treatment-name">Name *</Label>
                          <Input
                            id="treatment-name"
                            value={treatmentForm.name}
                            onChange={(e) => setTreatmentForm({ ...treatmentForm, name: e.target.value })}
                            placeholder="Treatment name"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="treatment-category">Category</Label>
                          <Select
                            value={treatmentForm.treatment_categories}
                            onValueChange={(value) =>
                              setTreatmentForm({ ...treatmentForm, treatment_categories: value })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">No category</SelectItem>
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
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="treatment-description">Description</Label>
                        <Textarea
                          id="treatment-description"
                          value={treatmentForm.description}
                          onChange={(e) => setTreatmentForm({ ...treatmentForm, description: e.target.value })}
                          placeholder="Treatment description"
                          rows={3}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="treatment-duration">Duration (minutes)</Label>
                          <Input
                            id="treatment-duration"
                            type="number"
                            value={treatmentForm.duration}
                            onChange={(e) =>
                              setTreatmentForm({
                                ...treatmentForm,
                                duration: Number.parseInt(e.target.value) || 0,
                              })
                            }
                            min="1"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="treatment-price">Price ($)</Label>
                          <Input
                            id="treatment-price"
                            type="number"
                            step="0.01"
                            value={treatmentForm.base_price}
                            onChange={(e) =>
                              setTreatmentForm({
                                ...treatmentForm,
                                base_price: Number.parseFloat(e.target.value) || 0,
                              })
                            }
                            min="0"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setCreateTreatmentOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={creating}>
                          {creating ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Creating...
                            </>
                          ) : (
                            "Create Treatment"
                          )}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {/* Search and Filter */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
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
                    <SelectValue placeholder="Filter by category" />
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
              </div>

              {/* Treatments Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTreatments.map((treatment) => (
                  <Card key={treatment.id} className={`${!treatment.is_active ? "opacity-60" : ""}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <Package className="h-5 w-5" />
                            {treatment.name}
                          </CardTitle>
                          <div className="flex gap-2 mt-2">
                            <Badge variant={treatment.is_active ? "default" : "secondary"}>
                              {treatment.is_active ? "Active" : "Inactive"}
                            </Badge>
                            {treatment.category && (
                              <Badge
                                variant="outline"
                                style={{
                                  borderColor: treatment.category.color,
                                  color: treatment.category.color,
                                }}
                              >
                                {treatment.category.name}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {treatment.description || "No description provided"}
                      </p>

                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>{treatment.duration} min</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-muted-foreground" />
                          <span>${treatment.base_price}</span>
                        </div>
                      </div>

                      <Separator />

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditTreatment(treatment)}
                          className="flex-1"
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteTreatment(treatment.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Empty State */}
              {filteredTreatments.length === 0 && (
                <Card>
                  <CardContent className="p-12 text-center">
                    <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Treatments Found</h3>
                    <p className="text-muted-foreground mb-4">
                      {searchTerm || selectedCategory !== "all"
                        ? "Try adjusting your search or filter criteria"
                        : "Get started by adding your first treatment"}
                    </p>
                    <Button onClick={() => setCreateTreatmentOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Treatment
                    </Button>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>

          {/* Edit Treatment Dialog */}
          <Dialog open={editTreatmentOpen} onOpenChange={setEditTreatmentOpen}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit Treatment</DialogTitle>
                <DialogDescription>Update treatment information</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleUpdateTreatment} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-treatment-name">Name *</Label>
                    <Input
                      id="edit-treatment-name"
                      value={treatmentForm.name}
                      onChange={(e) => setTreatmentForm({ ...treatmentForm, name: e.target.value })}
                      placeholder="Treatment name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-treatment-category">Category</Label>
                    <Select
                      value={treatmentForm.treatment_categories}
                      onValueChange={(value) => setTreatmentForm({ ...treatmentForm, treatment_categories: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No category</SelectItem>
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
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-treatment-description">Description</Label>
                  <Textarea
                    id="edit-treatment-description"
                    value={treatmentForm.description}
                    onChange={(e) => setTreatmentForm({ ...treatmentForm, description: e.target.value })}
                    placeholder="Treatment description"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-treatment-duration">Duration (minutes)</Label>
                    <Input
                      id="edit-treatment-duration"
                      type="number"
                      value={treatmentForm.duration}
                      onChange={(e) =>
                        setTreatmentForm({
                          ...treatmentForm,
                          duration: Number.parseInt(e.target.value) || 0,
                        })
                      }
                      min="1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-treatment-price">Price ($)</Label>
                    <Input
                      id="edit-treatment-price"
                      type="number"
                      step="0.01"
                      value={treatmentForm.base_price}
                      onChange={(e) =>
                        setTreatmentForm({ ...treatmentForm, base_price: Number.parseFloat(e.target.value) || 0 })
                      }
                      min="0"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setEditTreatmentOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={creating}>
                    {creating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Update Treatment"
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Treatment Add-ons ({addons.length})</CardTitle>
              <CardDescription>Manage additional services and enhancements</CardDescription>
            </CardHeader>
            <CardContent>
              <TreatmentAddonManager
                addons={addons}
                onEdit={handleEditAddon}
                onDelete={handleDeleteAddon}
                onRefresh={loadData}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="packages" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Treatment Packages
              </CardTitle>
              <CardDescription>Create and manage treatment packages for client memberships and bundles</CardDescription>
            </CardHeader>
            <CardContent>
              <PackageManagement onRefresh={loadData} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products" className="space-y-4">
          {currentLocation ? (
            <div className="space-y-6">
              {/* Products Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">Product Management</h2>
                  <p className="text-muted-foreground">
                    Manage your products and inventory for <Badge variant="outline">{currentLocation.name}</Badge>
                  </p>
                </div>
                <Dialog open={isCreateProductDialogOpen} onOpenChange={setIsCreateProductDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Product
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Create New Product</DialogTitle>
                    </DialogHeader>
                    <ProductCreationForm
                      currentLocationId={currentLocation.id}
                      onProductCreated={handleProductCreated}
                    />
                  </DialogContent>
                </Dialog>
              </div>

              {/* Products Tabs */}
              <Tabs defaultValue="inventory" className="space-y-6">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="inventory" className="flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Inventory
                  </TabsTrigger>
                  <TabsTrigger value="product-list" className="flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Products
                  </TabsTrigger>
                  <TabsTrigger value="create-product" className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Add Product
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="inventory" className="space-y-6">
                  <InventoryDashboard
                    currentLocationId={currentLocation.id}
                    locationName={currentLocation.name}
                    onStockAdjustment={handleStockAdjustment}
                    key={refreshTrigger}
                  />
                </TabsContent>

                <TabsContent value="product-list" className="space-y-6">
                  <ProductListManagement
                    currentLocationId={currentLocation.id}
                    locationName={currentLocation.name}
                    key={refreshTrigger}
                  />
                </TabsContent>

                <TabsContent value="create-product" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Create New Product</CardTitle>
                      <CardDescription>
                        Add a new product to your inventory with location-specific pricing and stock levels.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ProductCreationForm
                        currentLocationId={currentLocation.id}
                        onProductCreated={() => setRefreshTrigger((prev) => prev + 1)}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          ) : (
            <div className="flex h-[400px] items-center justify-center">
              <div className="text-center">
                <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Location Selected</h3>
                <p className="text-muted-foreground">Please select a location from the sidebar to manage products.</p>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Treatment Categories</CardTitle>
              <CardDescription>Organize treatments into categories for better management</CardDescription>
            </CardHeader>
            <CardContent>
              <CategoryManagement />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="product-categories" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tags className="h-5 w-5" />
                Product Categories
              </CardTitle>
              <CardDescription>Organize your products into categories for better inventory management</CardDescription>
            </CardHeader>
            <CardContent>
              <ProductCategoriesManagement onCategoryChange={() => setRefreshTrigger((prev) => prev + 1)} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="locations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                Location Treatment Management
              </CardTitle>
              <CardDescription>
                Configure treatments for specific locations with custom pricing and settings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <Alert>
                  <MapPin className="h-4 w-4" />
                  <AlertDescription>
                    <strong>How to manage location-specific treatments:</strong>
                    <br />
                    1. Click on any location below to configure its treatments
                    <br />
                    2. Set custom pricing, duration, and availability for each treatment
                    <br />
                    3. Copy treatment configurations between locations
                    <br />
                    4. View pricing history and track changes
                  </AlertDescription>
                </Alert>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {locations.map((location) => (
                    <Card key={location.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="space-y-3">
                          <div>
                            <h3 className="font-semibold text-lg">{location.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {location.city}, {location.state}
                            </p>
                            <p className="text-xs text-muted-foreground">{location.address}</p>
                            <p className="text-xs text-blue-600 font-mono">/{location.slug}/treatments</p>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" asChild className="flex-1 bg-transparent">
                              <a href={`/locations/${location.slug}/treatments`}>
                                <Settings className="h-4 w-4 mr-2" />
                                Configure Treatments
                              </a>
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {locations.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground">
                    <Building className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-medium mb-2">No locations found</h3>
                    <p className="text-sm mb-4">Create locations first to manage their treatments.</p>
                    <Button variant="outline" asChild>
                      <a href="/locations">
                        <Plus className="h-4 w-4 mr-2" />
                        Go to Locations
                      </a>
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="test-treatments" className="space-y-4">
          <TreatmentSystemTester />
        </TabsContent>

        <TabsContent value="test-locations" className="space-y-4">
          <LocationSystemTester />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function TreatmentsPage() {
  return (
    <DashboardLayout>
      <TreatmentsPageContent />
    </DashboardLayout>
  )
}
