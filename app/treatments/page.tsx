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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Search, Edit, Trash2, Clock, DollarSign, Tag } from "lucide-react"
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

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Treatment | TreatmentAddon | null>(null)
  const [editingType, setEditingType] = useState<"treatment" | "addon">("treatment")
  const [activeTab, setActiveTab] = useState("treatments")

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    duration: 60,
    base_price: 0,
    treatment_categories: "default", // Updated default value to be a non-empty string
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [treatmentsData, addonsData, categoriesData] = await Promise.all([
        getTreatments({ isActive: true }),
        getTreatmentAddons({ isActive: true }),
        getCategories(false),
      ])

      setTreatments(treatmentsData)
      setAddons(addonsData)
      setCategories(categoriesData)
    } catch (error) {
      console.error("Error loading data:", error)
    } finally {
      setLoading(false)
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
        await createTreatment(treatmentData)
      } else {
        const addonData: CreateAddonData = {
          name: formData.name,
          description: formData.description || undefined,
          duration: formData.duration,
          base_price: formData.base_price,
          treatment_categories: formData.treatment_categories || undefined,
        }
        await createTreatmentAddon(addonData)
      }

      setIsCreateDialogOpen(false)
      resetForm()
      loadData()
    } catch (error) {
      console.error("Error creating item:", error)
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
        await updateTreatment(editingItem.id, updateData)
      } else {
        const updateData: UpdateAddonData = {
          name: formData.name,
          description: formData.description || undefined,
          duration: formData.duration,
          base_price: formData.base_price,
          treatment_categories: formData.treatment_categories || undefined,
        }
        await updateTreatmentAddon(editingItem.id, updateData)
      }

      setIsEditDialogOpen(false)
      setEditingItem(null)
      resetForm()
      loadData()
    } catch (error) {
      console.error("Error updating item:", error)
    }
  }

  const handleDelete = async (id: string, type: "treatment" | "addon") => {
    if (!confirm("Are you sure you want to delete this item?")) return

    try {
      if (type === "treatment") {
        await deleteTreatment(id)
      } else {
        await deleteTreatmentAddon(id)
      }
      loadData()
    } catch (error) {
      console.error("Error deleting item:", error)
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
      treatment_categories: item.treatment_categories || "default", // Updated default value to be a non-empty string
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      duration: 60,
      base_price: 0,
      treatment_categories: "default", // Updated default value to be a non-empty string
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

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading treatments...</div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Treatments & Add-ons</h1>
            <p className="text-muted-foreground">Manage your treatment services and add-on options</p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="h-4 w-4 mr-2" />
                Add {activeTab === "treatments" ? "Treatment" : "Add-on"}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New {activeTab === "treatments" ? "Treatment" : "Add-on"}</DialogTitle>
                <DialogDescription>
                  Add a new {activeTab === "treatments" ? "treatment" : "add-on"} to your service menu
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter name"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Enter description"
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="duration">Duration (minutes)</Label>
                    <Input
                      id="duration"
                      type="number"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                      min="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="price">Price ($)</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      value={formData.base_price}
                      onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                      min="0"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.treatment_categories}
                    onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">No Category</SelectItem>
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
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreate}>Create</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <div className="flex gap-4 items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search treatments and add-ons..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by category" />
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

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="treatments">Treatments ({filteredTreatments.length})</TabsTrigger>
            <TabsTrigger value="addons">Add-ons ({filteredAddons.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="treatments" className="space-y-4">
            {filteredTreatments.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="text-muted-foreground text-center">
                    <h3 className="text-lg font-medium mb-2">No treatments found</h3>
                    <p>Get started by creating your first treatment</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredTreatments.map((treatment) => (
                  <Card key={treatment.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{treatment.name}</CardTitle>
                          {treatment.description && (
                            <CardDescription className="mt-1">{treatment.description}</CardDescription>
                          )}
                        </div>
                        <div className="flex gap-1 ml-2">
                          <Button variant="ghost" size="sm" onClick={() => openEditDialog(treatment, "treatment")}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(treatment.id, "treatment")}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {treatment.duration} minutes
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <DollarSign className="h-4 w-4" />${treatment.base_price.toFixed(2)}
                        </div>
                        {treatment.treatment_categories && (
                          <div className="flex items-center gap-2">
                            <Tag className="h-4 w-4 text-muted-foreground" />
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
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="addons" className="space-y-4">
            {filteredAddons.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="text-muted-foreground text-center">
                    <h3 className="text-lg font-medium mb-2">No add-ons found</h3>
                    <p>Get started by creating your first add-on</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredAddons.map((addon) => (
                  <Card key={addon.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{addon.name}</CardTitle>
                          {addon.description && <CardDescription className="mt-1">{addon.description}</CardDescription>}
                        </div>
                        <div className="flex gap-1 ml-2">
                          <Button variant="ghost" size="sm" onClick={() => openEditDialog(addon, "addon")}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(addon.id, "addon")}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {addon.duration} minutes
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <DollarSign className="h-4 w-4" />${addon.base_price.toFixed(2)}
                        </div>
                        {addon.treatment_categories && (
                          <div className="flex items-center gap-2">
                            <Tag className="h-4 w-4 text-muted-foreground" />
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
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit {editingType === "treatment" ? "Treatment" : "Add-on"}</DialogTitle>
              <DialogDescription>
                Update the {editingType === "treatment" ? "treatment" : "add-on"} details
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter name"
                />
              </div>
              <div>
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter description"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-duration">Duration (minutes)</Label>
                  <Input
                    id="edit-duration"
                    type="number"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-price">Price ($)</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    step="0.01"
                    value={formData.base_price}
                    onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-category">Category</Label>
                <Select
                  value={formData.treatment_categories}
                  onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No Category</SelectItem>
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
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleEdit}>Save Changes</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
