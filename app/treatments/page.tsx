"use client"

import { useState, useEffect } from "react"
import { Plus, Search, Filter, Edit, Trash2, Package, Clock, DollarSign, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "@/hooks/use-toast"
import {
  getTreatments,
  getTreatmentAddons,
  createTreatment,
  updateTreatment,
  deleteTreatment,
  createTreatmentAddon,
  updateTreatmentAddon,
  deleteTreatmentAddon,
  getTreatmentCategories,
  type Treatment,
  type TreatmentAddon,
  type CreateTreatmentData,
  type UpdateTreatmentData,
  type CreateAddonData,
  type UpdateAddonData,
} from "@/lib/treatments"

interface TreatmentCategory {
  id: string
  name: string
  color: string
  icon: string
  display_order: number
  is_active: boolean
}

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [activeTab, setActiveTab] = useState("treatments")

  // Dialog states
  const [treatmentDialogOpen, setTreatmentDialogOpen] = useState(false)
  const [addonDialogOpen, setAddonDialogOpen] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)

  // Form states
  const [treatmentForm, setTreatmentForm] = useState<CreateTreatmentData>({
    name: "",
    description: "",
    duration: 60,
    base_price: 0,
    treatment_categories: "",
  })

  const [addonForm, setAddonForm] = useState<CreateAddonData>({
    name: "",
    description: "",
    duration: 0,
    base_price: 0,
    treatment_categories: "",
  })

  // Load data
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [treatmentsResult, addonsResult, categoriesResult] = await Promise.all([
        getTreatments({ isActive: true }),
        getTreatmentAddons({ isActive: true }),
        getTreatmentCategories(),
      ])

      setTreatments(treatmentsResult)
      setAddons(addonsResult)

      if (categoriesResult.success && categoriesResult.categories) {
        setCategories(categoriesResult.categories)
      }
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load treatments and addons",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Filter treatments and addons
  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (treatment.description && treatment.description.toLowerCase().includes(searchQuery.toLowerCase()))
    const matchesCategory = selectedCategory === "all" || treatment.treatment_categories === selectedCategory
    return matchesSearch && matchesCategory
  })

  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (addon.description && addon.description.toLowerCase().includes(searchQuery.toLowerCase()))
    const matchesCategory = selectedCategory === "all" || addon.treatment_categories === selectedCategory
    return matchesSearch && matchesCategory
  })

  // Treatment CRUD operations
  const handleCreateTreatment = async () => {
    try {
      if (!treatmentForm.name.trim()) {
        toast({
          title: "Error",
          description: "Treatment name is required",
          variant: "destructive",
        })
        return
      }

      const newTreatment = await createTreatment(treatmentForm)
      setTreatments((prev) => [...prev, newTreatment])
      setTreatmentDialogOpen(false)
      resetTreatmentForm()

      toast({
        title: "Success",
        description: "Treatment created successfully",
      })
    } catch (error) {
      console.error("Error creating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to create treatment",
        variant: "destructive",
      })
    }
  }

  const handleUpdateTreatment = async () => {
    if (!editingTreatment) return

    try {
      const updates: UpdateTreatmentData = {
        name: treatmentForm.name,
        description: treatmentForm.description,
        duration: treatmentForm.duration,
        base_price: treatmentForm.base_price,
        treatment_categories: treatmentForm.treatment_categories || undefined,
      }

      const updatedTreatment = await updateTreatment(editingTreatment.id, updates)
      setTreatments((prev) => prev.map((t) => (t.id === editingTreatment.id ? updatedTreatment : t)))
      setTreatmentDialogOpen(false)
      setEditingTreatment(null)
      resetTreatmentForm()

      toast({
        title: "Success",
        description: "Treatment updated successfully",
      })
    } catch (error) {
      console.error("Error updating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment",
        variant: "destructive",
      })
    }
  }

  const handleDeleteTreatment = async (treatment: Treatment) => {
    try {
      await deleteTreatment(treatment.id)
      setTreatments((prev) => prev.filter((t) => t.id !== treatment.id))

      toast({
        title: "Success",
        description: "Treatment deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  // Addon CRUD operations
  const handleCreateAddon = async () => {
    try {
      if (!addonForm.name.trim()) {
        toast({
          title: "Error",
          description: "Add-on name is required",
          variant: "destructive",
        })
        return
      }

      const newAddon = await createTreatmentAddon(addonForm)
      setAddons((prev) => [...prev, newAddon])
      setAddonDialogOpen(false)
      resetAddonForm()

      toast({
        title: "Success",
        description: "Add-on created successfully",
      })
    } catch (error) {
      console.error("Error creating addon:", error)
      toast({
        title: "Error",
        description: "Failed to create add-on",
        variant: "destructive",
      })
    }
  }

  const handleUpdateAddon = async () => {
    if (!editingAddon) return

    try {
      const updates: UpdateAddonData = {
        name: addonForm.name,
        description: addonForm.description,
        duration: addonForm.duration,
        base_price: addonForm.base_price,
        treatment_categories: addonForm.treatment_categories || undefined,
      }

      const updatedAddon = await updateTreatmentAddon(editingAddon.id, updates)
      setAddons((prev) => prev.map((a) => (a.id === editingAddon.id ? updatedAddon : a)))
      setAddonDialogOpen(false)
      setEditingAddon(null)
      resetAddonForm()

      toast({
        title: "Success",
        description: "Add-on updated successfully",
      })
    } catch (error) {
      console.error("Error updating addon:", error)
      toast({
        title: "Error",
        description: "Failed to update add-on",
        variant: "destructive",
      })
    }
  }

  const handleDeleteAddon = async (addon: TreatmentAddon) => {
    try {
      await deleteTreatmentAddon(addon.id)
      setAddons((prev) => prev.filter((a) => a.id !== addon.id))

      toast({
        title: "Success",
        description: "Add-on deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting addon:", error)
      toast({
        title: "Error",
        description: "Failed to delete add-on",
        variant: "destructive",
      })
    }
  }

  // Form helpers
  const resetTreatmentForm = () => {
    setTreatmentForm({
      name: "",
      description: "",
      duration: 60,
      base_price: 0,
      treatment_categories: "",
    })
  }

  const resetAddonForm = () => {
    setAddonForm({
      name: "",
      description: "",
      duration: 0,
      base_price: 0,
      treatment_categories: "",
    })
  }

  const openEditTreatment = (treatment: Treatment) => {
    setEditingTreatment(treatment)
    setTreatmentForm({
      name: treatment.name,
      description: treatment.description || "",
      duration: treatment.duration,
      base_price: treatment.base_price,
      treatment_categories: treatment.treatment_categories || "",
    })
    setTreatmentDialogOpen(true)
  }

  const openEditAddon = (addon: TreatmentAddon) => {
    setEditingAddon(addon)
    setAddonForm({
      name: addon.name,
      description: addon.description || "",
      duration: addon.duration,
      base_price: addon.base_price,
      treatment_categories: addon.treatment_categories || "",
    })
    setAddonDialogOpen(true)
  }

  const getCategoryById = (categoryId: string | null) => {
    if (!categoryId) return null
    return categories.find((cat) => cat.id === categoryId)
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

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading treatments...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Treatments & Add-ons</h1>
          <p className="text-muted-foreground">Manage your spa treatments and add-on services</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={treatmentDialogOpen} onOpenChange={setTreatmentDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  setEditingTreatment(null)
                  resetTreatmentForm()
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Treatment
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>{editingTreatment ? "Edit Treatment" : "Create New Treatment"}</DialogTitle>
                <DialogDescription>
                  {editingTreatment ? "Update the treatment details below." : "Add a new treatment to your spa menu."}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="treatment-name">Name *</Label>
                  <Input
                    id="treatment-name"
                    value={treatmentForm.name}
                    onChange={(e) => setTreatmentForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Deep Cleansing Facial"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="treatment-description">Description</Label>
                  <Textarea
                    id="treatment-description"
                    value={treatmentForm.description}
                    onChange={(e) => setTreatmentForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe the treatment..."
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="treatment-duration">Duration (minutes) *</Label>
                    <Input
                      id="treatment-duration"
                      type="number"
                      min="1"
                      value={treatmentForm.duration}
                      onChange={(e) =>
                        setTreatmentForm((prev) => ({ ...prev, duration: Number.parseInt(e.target.value) || 0 }))
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="treatment-price">Base Price *</Label>
                    <Input
                      id="treatment-price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={treatmentForm.base_price}
                      onChange={(e) =>
                        setTreatmentForm((prev) => ({ ...prev, base_price: Number.parseFloat(e.target.value) || 0 }))
                      }
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="treatment-category">Category</Label>
                  <Select
                    value={treatmentForm.treatment_categories}
                    onValueChange={(value) => setTreatmentForm((prev) => ({ ...prev, treatment_categories: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Category</SelectItem>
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
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setTreatmentDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={editingTreatment ? handleUpdateTreatment : handleCreateTreatment}>
                  {editingTreatment ? "Update" : "Create"} Treatment
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={addonDialogOpen} onOpenChange={setAddonDialogOpen}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                onClick={() => {
                  setEditingAddon(null)
                  resetAddonForm()
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Add-on
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>{editingAddon ? "Edit Add-on" : "Create New Add-on"}</DialogTitle>
                <DialogDescription>
                  {editingAddon
                    ? "Update the add-on details below."
                    : "Add a new add-on service to enhance treatments."}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="addon-name">Name *</Label>
                  <Input
                    id="addon-name"
                    value={addonForm.name}
                    onChange={(e) => setAddonForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Hydrating Mask"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="addon-description">Description</Label>
                  <Textarea
                    id="addon-description"
                    value={addonForm.description}
                    onChange={(e) => setAddonForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe the add-on..."
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="addon-duration">Duration (minutes)</Label>
                    <Input
                      id="addon-duration"
                      type="number"
                      min="0"
                      value={addonForm.duration}
                      onChange={(e) =>
                        setAddonForm((prev) => ({ ...prev, duration: Number.parseInt(e.target.value) || 0 }))
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="addon-price">Price *</Label>
                    <Input
                      id="addon-price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={addonForm.base_price}
                      onChange={(e) =>
                        setAddonForm((prev) => ({ ...prev, base_price: Number.parseFloat(e.target.value) || 0 }))
                      }
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="addon-category">Category</Label>
                  <Select
                    value={addonForm.treatment_categories}
                    onValueChange={(value) => setAddonForm((prev) => ({ ...prev, treatment_categories: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Category</SelectItem>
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
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setAddonDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={editingAddon ? handleUpdateAddon : handleCreateAddon}>
                  {editingAddon ? "Update" : "Create"} Add-on
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search treatments and add-ons..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <Filter className="h-4 w-4 mr-2" />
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
      </div>

      {/* Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="treatments" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Treatments ({filteredTreatments.length})
          </TabsTrigger>
          <TabsTrigger value="addons" className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add-ons ({filteredAddons.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          {filteredTreatments.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Package className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No treatments found</h3>
                <p className="text-muted-foreground text-center mb-4">
                  {searchQuery || selectedCategory !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "Get started by creating your first treatment."}
                </p>
                {!searchQuery && selectedCategory === "all" && (
                  <Button
                    onClick={() => {
                      setEditingTreatment(null)
                      resetTreatmentForm()
                      setTreatmentDialogOpen(true)
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Treatment
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredTreatments.map((treatment) => {
                const category = getCategoryById(treatment.treatment_categories)
                return (
                  <Card key={treatment.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{treatment.name}</CardTitle>
                          {category && (
                            <Badge
                              variant="secondary"
                              className="mt-1"
                              style={{
                                backgroundColor: `${category.color}20`,
                                color: category.color,
                                borderColor: category.color,
                              }}
                            >
                              <Tag className="h-3 w-3 mr-1" />
                              {category.name}
                            </Badge>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openEditTreatment(treatment)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Treatment</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{treatment.name}"? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteTreatment(treatment)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {treatment.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{treatment.description}</p>
                      )}
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {formatDuration(treatment.duration)}
                        </div>
                        <div className="flex items-center gap-1 font-semibold">
                          <DollarSign className="h-4 w-4" />
                          {formatPrice(treatment.base_price)}
                        </div>
                      </div>
                      {treatment.addons && treatment.addons.length > 0 && (
                        <div className="pt-2 border-t">
                          <p className="text-xs text-muted-foreground mb-1">
                            {treatment.addons.length} add-on{treatment.addons.length !== 1 ? "s" : ""} available
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {treatment.addons.slice(0, 3).map((addon) => (
                              <Badge key={addon.id} variant="outline" className="text-xs">
                                {addon.name}
                              </Badge>
                            ))}
                            {treatment.addons.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{treatment.addons.length - 3} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          {filteredAddons.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Plus className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No add-ons found</h3>
                <p className="text-muted-foreground text-center mb-4">
                  {searchQuery || selectedCategory !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "Get started by creating your first add-on service."}
                </p>
                {!searchQuery && selectedCategory === "all" && (
                  <Button
                    onClick={() => {
                      setEditingAddon(null)
                      resetAddonForm()
                      setAddonDialogOpen(true)
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Add-on
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredAddons.map((addon) => {
                const category = getCategoryById(addon.treatment_categories)
                return (
                  <Card key={addon.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{addon.name}</CardTitle>
                          {category && (
                            <Badge
                              variant="secondary"
                              className="mt-1"
                              style={{
                                backgroundColor: `${category.color}20`,
                                color: category.color,
                                borderColor: category.color,
                              }}
                            >
                              <Tag className="h-3 w-3 mr-1" />
                              {category.name}
                            </Badge>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openEditAddon(addon)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Add-on</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{addon.name}"? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteAddon(addon)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {addon.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{addon.description}</p>
                      )}
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {formatDuration(addon.duration)}
                        </div>
                        <div className="flex items-center gap-1 font-semibold">
                          <DollarSign className="h-4 w-4" />
                          {formatPrice(addon.base_price)}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
