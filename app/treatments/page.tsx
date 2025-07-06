"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
import { Plus, Search, Edit, Trash2, Clock, DollarSign, Tag, AlertCircle, X } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { DashboardLayout } from "@/components/dashboard-layout"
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
  type UpdateTreatmentData,
  type UpdateAddonData,
} from "@/lib/treatments"
import { getCategories, type TreatmentCategory } from "@/lib/categories"

interface LoadingState {
  treatments: boolean
  addons: boolean
  categories: boolean
}

interface ErrorState {
  treatments: string | null
  addons: string | null
  categories: string | null
  general: string | null
}

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])

  const [loading, setLoading] = useState<LoadingState>({
    treatments: true,
    addons: true,
    categories: true,
  })

  const [errors, setErrors] = useState<ErrorState>({
    treatments: null,
    addons: null,
    categories: null,
    general: null,
  })

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Treatment | TreatmentAddon | null>(null)
  const [editingType, setEditingType] = useState<"treatment" | "addon">("treatment")
  const [activeTab, setActiveTab] = useState("treatments")
  const { toast } = useToast()

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    duration: 60,
    base_price: 0,
    treatment_categories: "",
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
      general: null,
    })

    // Load all data concurrently
    await Promise.all([loadCategories(), loadTreatments(), loadAddons()])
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

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === "all" || treatment.treatment_categories === selectedCategory
    return matchesSearch && matchesCategory
  })

  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      addon.description?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === "all" || addon.treatment_categories === selectedCategory
    return matchesSearch && matchesCategory
  })

  const handleCreate = async () => {
    try {
      if (activeTab === "treatments") {
        const treatmentData: CreateTreatmentData = {
          name: formData.name,
          description: formData.description || undefined,
          duration: formData.duration,
          base_price: formData.base_price,
          treatment_categories: formData.treatment_categories || undefined,
        }
        const newTreatment = await createTreatment(treatmentData)
        setTreatments([...treatments, newTreatment])
        toast({
          title: "Success",
          description: "Treatment created successfully",
        })
      } else {
        const addonData: CreateAddonData = {
          name: formData.name,
          description: formData.description || undefined,
          duration: formData.duration,
          base_price: formData.base_price,
          treatment_categories: formData.treatment_categories || undefined,
        }
        const newAddon = await createTreatmentAddon(addonData)
        setAddons([...addons, newAddon])
        toast({
          title: "Success",
          description: "Add-on created successfully",
        })
      }

      setIsCreateDialogOpen(false)
      resetForm()
    } catch (error) {
      console.error("Error creating item:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create item",
        variant: "destructive",
      })
    }
  }

  const handleEdit = async () => {
    if (!editingItem) return

    try {
      if (editingType === "treatment") {
        const updateData: UpdateTreatmentData = {
          name: formData.name,
          description: formData.description || undefined,
          duration: formData.duration,
          base_price: formData.base_price,
          treatment_categories: formData.treatment_categories || undefined,
        }
        const updatedTreatment = await updateTreatment(editingItem.id, updateData)
        setTreatments(treatments.map((t) => (t.id === editingItem.id ? updatedTreatment : t)))
        toast({
          title: "Success",
          description: "Treatment updated successfully",
        })
      } else {
        const updateData: UpdateAddonData = {
          name: formData.name,
          description: formData.description || undefined,
          duration: formData.duration,
          base_price: formData.base_price,
          treatment_categories: formData.treatment_categories || undefined,
        }
        const updatedAddon = await updateTreatmentAddon(editingItem.id, updateData)
        setAddons(addons.map((a) => (a.id === editingItem.id ? updatedAddon : a)))
        toast({
          title: "Success",
          description: "Add-on updated successfully",
        })
      }

      setIsEditDialogOpen(false)
      setEditingItem(null)
      resetForm()
    } catch (error) {
      console.error("Error updating item:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update item",
        variant: "destructive",
      })
    }
  }

  const handleDelete = async (id: string, type: "treatment" | "addon") => {
    if (!confirm("Are you sure you want to delete this item?")) return

    try {
      if (type === "treatment") {
        await deleteTreatment(id)
        setTreatments(treatments.filter((t) => t.id !== id))
        toast({
          title: "Success",
          description: "Treatment deleted successfully",
        })
      } else {
        await deleteTreatmentAddon(id)
        setAddons(addons.filter((a) => a.id !== id))
        toast({
          title: "Success",
          description: "Add-on deleted successfully",
        })
      }
    } catch (error) {
      console.error("Error deleting item:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete item",
        variant: "destructive",
      })
    }
  }

  const openEditDialog = (item: Treatment | TreatmentAddon, type: "treatment" | "addon") => {
    setEditingItem(item)
    setEditingType(type)
    setFormData({
      name: item.name,
      description: item.description || "",
      duration: item.duration,
      base_price: item.base_price,
      treatment_categories: item.treatment_categories || "",
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      duration: 60,
      base_price: 0,
      treatment_categories: "",
    })
  }

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId) return "Uncategorized"
    const category = categories.find((c) => c.id === categoryId)
    return category?.name || "Unknown Category"
  }

  const getCategoryColor = (categoryId: string | null) => {
    if (!categoryId) return "#6b7280"
    const category = categories.find((c) => c.id === categoryId)
    return category?.color || "#6b7280"
  }

  const clearFilters = () => {
    setSearchQuery("")
    setSelectedCategory("all")
  }

  const isLoading = loading.treatments || loading.addons || loading.categories
  const hasErrors = Object.values(errors).some((error) => error !== null)

  // Debug information
  console.log("🔍 Debug Info:", {
    treatments: treatments.length,
    addons: addons.length,
    categories: categories.length,
    loading,
    errors,
    filteredTreatments: filteredTreatments.length,
    filteredAddons: filteredAddons.length,
  })

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="container mx-auto p-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <div className="text-lg">Loading treatments data...</div>
              <div className="text-sm text-muted-foreground">
                {loading.categories && "Loading categories..."}
                {loading.treatments && "Loading treatments..."}
                {loading.addons && "Loading add-ons..."}
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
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
                {errors.treatments && <div>Treatments: {errors.treatments}</div>}
                {errors.addons && <div>Add-ons: {errors.addons}</div>}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Debug Information */}
        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle className="text-sm">Debug Information</CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-2">
            <div>Categories: {categories.length} loaded</div>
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
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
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
                {(searchQuery || selectedCategory !== "all") && (
                  <Button variant="outline" size="icon" onClick={clearFilters}>
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="treatments">Treatments ({filteredTreatments.length})</TabsTrigger>
            <TabsTrigger value="addons">Add-ons ({filteredAddons.length})</TabsTrigger>
            <TabsTrigger value="categories">Categories ({categories.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="treatments" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Treatments</h2>
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={resetForm}>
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
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Treatment name"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Treatment description"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="duration">Duration (minutes)</Label>
                        <Input
                          id="duration"
                          type="number"
                          value={formData.duration}
                          onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                          placeholder="60"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="price">Price</Label>
                        <Input
                          id="price"
                          type="number"
                          step="0.01"
                          value={formData.base_price}
                          onChange={(e) =>
                            setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })
                          }
                          placeholder="100.00"
                        />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="category">Category</Label>
                      <Select
                        value={formData.treatment_categories}
                        onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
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
                  </div>
                  <DialogFooter>
                    <Button type="submit" onClick={handleCreate}>
                      Create Treatment
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredTreatments.map((treatment) => (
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
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(treatment, "treatment")}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(treatment.id, "treatment")}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {treatment.duration} min
                      </div>
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-4 w-4" />${treatment.base_price.toFixed(2)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {treatment.treatment_categories && (
                        <Badge
                          variant="secondary"
                          style={{
                            backgroundColor: `${getCategoryColor(treatment.treatment_categories)}20`,
                            color: getCategoryColor(treatment.treatment_categories),
                            borderColor: getCategoryColor(treatment.treatment_categories),
                          }}
                        >
                          {getCategoryName(treatment.treatment_categories)}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {filteredTreatments.length === 0 && (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="text-muted-foreground text-center">
                    <p className="text-lg font-medium">No treatments found</p>
                    <p className="text-sm">
                      {searchQuery || selectedCategory !== "all"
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
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={resetForm}>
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
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Add-on name"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="addon-description">Description</Label>
                      <Textarea
                        id="addon-description"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Add-on description"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="addon-duration">Duration (minutes)</Label>
                        <Input
                          id="addon-duration"
                          type="number"
                          value={formData.duration}
                          onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                          placeholder="0"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="addon-price">Price</Label>
                        <Input
                          id="addon-price"
                          type="number"
                          step="0.01"
                          value={formData.base_price}
                          onChange={(e) =>
                            setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })
                          }
                          placeholder="25.00"
                        />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="addon-category">Category</Label>
                      <Select
                        value={formData.treatment_categories}
                        onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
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
                  </div>
                  <DialogFooter>
                    <Button type="submit" onClick={handleCreate}>
                      Create Add-on
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredAddons.map((addon) => (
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
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(addon, "addon")}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(addon.id, "addon")}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {addon.duration} min
                      </div>
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-4 w-4" />${addon.base_price.toFixed(2)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {addon.treatment_categories && (
                        <Badge
                          variant="secondary"
                          style={{
                            backgroundColor: `${getCategoryColor(addon.treatment_categories)}20`,
                            color: getCategoryColor(addon.treatment_categories),
                            borderColor: getCategoryColor(addon.treatment_categories),
                          }}
                        >
                          {getCategoryName(addon.treatment_categories)}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {filteredAddons.length === 0 && (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="text-muted-foreground text-center">
                    <p className="text-lg font-medium">No add-ons found</p>
                    <p className="text-sm">
                      {searchQuery || selectedCategory !== "all"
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
                        <div
                          className="w-6 h-6 rounded-full flex-shrink-0"
                          style={{ backgroundColor: category.color }}
                        />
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

        {/* Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Edit {editingType === "treatment" ? "Treatment" : "Add-on"}</DialogTitle>
              <DialogDescription>
                Update the {editingType === "treatment" ? "treatment" : "add-on"} details.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Name"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-duration">Duration (minutes)</Label>
                  <Input
                    id="edit-duration"
                    type="number"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-price">Price</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    step="0.01"
                    value={formData.base_price}
                    onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-category">Category</Label>
                <Select
                  value={formData.treatment_categories}
                  onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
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
            </div>
            <DialogFooter>
              <Button type="submit" onClick={handleEdit}>
                Update {editingType === "treatment" ? "Treatment" : "Add-on"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
