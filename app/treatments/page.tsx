"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Clock,
  DollarSign,
  Filter,
  Download,
  Activity,
  Tag,
  AlertTriangle,
  Scissors,
} from "lucide-react"
import {
  getAllTreatments,
  getAllTreatmentAddons,
  createTreatment,
  createTreatmentAddon,
  updateTreatment,
  updateTreatmentAddon,
  deleteTreatment,
  deleteTreatmentAddon,
  getTreatmentStats,
} from "@/lib/treatments"
import {
  getActiveCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryUsage,
  validateCategoryData,
  getRandomCategoryColor,
  CATEGORY_COLORS,
  type TreatmentCategory,
} from "@/lib/categories"
import { useUser } from "@/lib/user"
import { toast } from "@/hooks/use-toast"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  treatment_categories: string
  is_active: boolean
  category?: {
    id: string
    name: string
    color: string
  }
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  treatment_categories: string
  is_active: boolean
  category?: {
    id: string
    name: string
    color: string
  }
}

interface CategoryFormData {
  name: string
  description: string
  color: string
  icon: string
}

export default function TreatmentsPage() {
  const { user, loading: userLoading } = useUser()
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [stats, setStats] = useState({ totalTreatments: 0, totalAddons: 0, totalItems: 0 })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterCategory, setFilterCategory] = useState("")
  const [activeTab, setActiveTab] = useState("treatments")

  // Dialog states
  const [showNewTreatmentDialog, setShowNewTreatmentDialog] = useState(false)
  const [showNewAddonDialog, setShowNewAddonDialog] = useState(false)
  const [showEditTreatmentDialog, setShowEditTreatmentDialog] = useState(false)
  const [showEditAddonDialog, setShowEditAddonDialog] = useState(false)
  const [showNewCategoryDialog, setShowNewCategoryDialog] = useState(false)
  const [showEditCategoryDialog, setShowEditCategoryDialog] = useState(false)
  const [showDeleteCategoryDialog, setShowDeleteCategoryDialog] = useState(false)

  // Form states
  const [newTreatment, setNewTreatment] = useState({
    name: "",
    description: "",
    base_price: 0,
    duration: 60,
    treatment_categories: "",
  })

  const [newAddon, setNewAddon] = useState({
    name: "",
    description: "",
    base_price: 0,
    treatment_categories: "",
  })

  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<TreatmentCategory | null>(null)
  const [categoryFormData, setCategoryFormData] = useState<CategoryFormData>({
    name: "",
    description: "",
    color: CATEGORY_COLORS[0],
    icon: "",
  })
  const [categoryFormErrors, setCategoryFormErrors] = useState<string[]>([])

  // Check user permissions
  const canManageCategories = user?.role === "admin" || user?.role === "office"
  const canManageTreatments = user?.role === "admin" || user?.role === "office"

  useEffect(() => {
    if (!userLoading && user) {
      loadData()
    }
  }, [userLoading, user])

  const loadData = async () => {
    setLoading(true)
    try {
      const [treatmentsResult, addonsResult, categoriesResult, statsResult] = await Promise.all([
        getAllTreatments(),
        getAllTreatmentAddons(),
        getActiveCategories(),
        getTreatmentStats(),
      ])

      console.log("Treatments result:", treatmentsResult)
      console.log("Categories result:", categoriesResult)

      if (treatmentsResult.success) {
        setTreatments(treatmentsResult.treatments || [])
      } else {
        console.error("Failed to load treatments:", treatmentsResult.error)
        toast({
          title: "Error",
          description: "Failed to load treatments: " + treatmentsResult.error,
          variant: "destructive",
        })
      }

      if (addonsResult.success) {
        setAddons(addonsResult.addons || [])
      } else {
        console.error("Failed to load addons:", addonsResult.error)
      }

      if (categoriesResult.success) {
        setCategories(categoriesResult.categories || [])
      } else {
        console.error("Failed to load categories:", categoriesResult.error)
        toast({
          title: "Error",
          description: "Failed to load categories: " + categoriesResult.error,
          variant: "destructive",
        })
      }

      if (statsResult.success) {
        setStats(statsResult.stats || { totalTreatments: 0, totalAddons: 0, totalItems: 0 })
      }
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load treatments and add-ons",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTreatment = async () => {
    if (!newTreatment.name || !newTreatment.treatment_categories) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      const result = await createTreatment(newTreatment)
      if (result.success) {
        setNewTreatment({ name: "", description: "", base_price: 0, duration: 60, treatment_categories: "" })
        setShowNewTreatmentDialog(false)
        await loadData()
        toast({
          title: "Success",
          description: "Treatment created successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error creating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to create treatment",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleCreateAddon = async () => {
    if (!newAddon.name || !newAddon.treatment_categories) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      const result = await createTreatmentAddon(newAddon)
      if (result.success) {
        setNewAddon({ name: "", description: "", base_price: 0, treatment_categories: "" })
        setShowNewAddonDialog(false)
        await loadData()
        toast({
          title: "Success",
          description: "Add-on created successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error creating add-on:", error)
      toast({
        title: "Error",
        description: "Failed to create add-on",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateTreatment = async () => {
    if (!editingTreatment) return

    setSaving(true)
    try {
      const result = await updateTreatment(editingTreatment.id, {
        name: editingTreatment.name,
        description: editingTreatment.description,
        base_price: editingTreatment.base_price,
        duration: editingTreatment.duration,
        treatment_categories: editingTreatment.treatment_categories,
      })
      if (result.success) {
        setEditingTreatment(null)
        setShowEditTreatmentDialog(false)
        await loadData()
        toast({
          title: "Success",
          description: "Treatment updated successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error updating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateAddon = async () => {
    if (!editingAddon) return

    setSaving(true)
    try {
      const result = await updateTreatmentAddon(editingAddon.id, {
        name: editingAddon.name,
        description: editingAddon.description,
        base_price: editingAddon.base_price,
        treatment_categories: editingAddon.treatment_categories,
      })
      if (result.success) {
        setEditingAddon(null)
        setShowEditAddonDialog(false)
        await loadData()
        toast({
          title: "Success",
          description: "Add-on updated successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error updating add-on:", error)
      toast({
        title: "Error",
        description: "Failed to update add-on",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteTreatment = async (treatmentId: string) => {
    if (!confirm("Are you sure you want to delete this treatment? This action cannot be undone.")) {
      return
    }

    setSaving(true)
    try {
      const result = await deleteTreatment(treatmentId)
      if (result.success) {
        await loadData()
        toast({
          title: "Success",
          description: "Treatment deleted successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteAddon = async (addonId: string) => {
    if (!confirm("Are you sure you want to delete this add-on? This action cannot be undone.")) {
      return
    }

    setSaving(true)
    try {
      const result = await deleteTreatmentAddon(addonId)
      if (result.success) {
        await loadData()
        toast({
          title: "Success",
          description: "Add-on deleted successfully",
        })
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error("Error deleting add-on:", error)
      toast({
        title: "Error",
        description: "Failed to delete add-on",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  // Category management functions
  const resetCategoryForm = async () => {
    const randomColor = await getRandomCategoryColor()
    setCategoryFormData({
      name: "",
      description: "",
      color: randomColor,
      icon: "",
    })
    setCategoryFormErrors([])
  }

  const handleCreateCategory = async () => {
    await resetCategoryForm()
    setShowNewCategoryDialog(true)
  }

  const handleEditCategory = (category: TreatmentCategory) => {
    setSelectedCategory(category)
    setCategoryFormData({
      name: category.name,
      description: category.description || "",
      color: category.color,
      icon: category.icon || "",
    })
    setCategoryFormErrors([])
    setShowEditCategoryDialog(true)
  }

  const handleDeleteCategory = async (category: TreatmentCategory) => {
    setSelectedCategory(category)

    // Check if category is in use
    try {
      const usage = await getCategoryUsage(category.id)
      if (usage.totalUsage > 0) {
        setCategoryFormErrors([
          `Cannot delete category "${category.name}" because it is currently used by ${usage.treatmentCount} treatments and ${usage.addonCount} add-ons.`,
        ])
      }
    } catch (error) {
      console.error("Error checking category usage:", error)
    }

    setShowDeleteCategoryDialog(true)
  }

  const submitCategoryForm = async () => {
    const errors = await validateCategoryData(categoryFormData, selectedCategory?.id)
    if (errors.length > 0) {
      setCategoryFormErrors(errors)
      return
    }

    setSaving(true)
    setCategoryFormErrors([])

    try {
      if (selectedCategory) {
        // Update existing category
        await updateCategory(selectedCategory.id, {
          name: categoryFormData.name.trim(),
          description: categoryFormData.description.trim() || undefined,
          color: categoryFormData.color,
          icon: categoryFormData.icon.trim() || undefined,
        })
        setShowEditCategoryDialog(false)
      } else {
        // Create new category
        await createCategory({
          name: categoryFormData.name.trim(),
          description: categoryFormData.description.trim() || undefined,
          color: categoryFormData.color,
          icon: categoryFormData.icon.trim() || undefined,
          is_active: true,
        })
        setShowNewCategoryDialog(false)
      }

      await loadData()
      await resetCategoryForm()
      setSelectedCategory(null)
      toast({
        title: "Success",
        description: `Category ${selectedCategory ? "updated" : "created"} successfully`,
      })
    } catch (error) {
      console.error("Error saving category:", error)
      setCategoryFormErrors(["Failed to save category. Please try again."])
    } finally {
      setSaving(false)
    }
  }

  const confirmDeleteCategory = async () => {
    if (!selectedCategory) return

    setSaving(true)
    try {
      await deleteCategory(selectedCategory.id)
      setShowDeleteCategoryDialog(false)
      setSelectedCategory(null)
      await loadData()
      toast({
        title: "Success",
        description: "Category deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting category:", error)
      setCategoryFormErrors(["Failed to delete category. Please try again."])
    } finally {
      setSaving(false)
    }
  }

  const getCategoryName = (categoryId: string) => {
    const category = categories.find((c) => c.id === categoryId)
    return category?.name || "Uncategorized"
  }

  const getCategoryColor = (categoryId: string) => {
    const category = categories.find((c) => c.id === categoryId)
    return category?.color || "#6B7280"
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory =
      !filterCategory || filterCategory === "All" || treatment.treatment_categories === filterCategory
    return matchesSearch && matchesCategory
  })

  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      addon.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = !filterCategory || filterCategory === "All" || addon.treatment_categories === filterCategory
    return matchesSearch && matchesCategory
  })

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  // Show loading state while checking user permissions
  if (userLoading || loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <Activity className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p>Loading treatments...</p>
          </div>
        </div>
      </div>
    )
  }

  // Show access denied for users without proper permissions
  if (
    !user ||
    (user.role !== "admin" && user.role !== "office" && user.role !== "aesthetician" && user.role !== "consultant")
  ) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardContent className="text-center py-12">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-gray-600">You don't have permission to access this page.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">Treatment Management</h1>
          <p className="text-sm text-gray-600 md:text-base">
            {canManageCategories ? "Manage treatments, add-ons, and categories" : "View treatments and add-ons"}
          </p>
        </div>
        {canManageTreatments && (
          <div className="flex gap-2">
            <Button variant="outline" className="bg-transparent">
              <Download className="h-4 w-4 mr-2" />
              <span className="hidden md:inline">Export</span>
            </Button>
          </div>
        )}
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search treatments and add-ons..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Categories</SelectItem>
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
              <Button variant="outline" size="sm" className="bg-transparent">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs text-gray-600 md:text-sm">Total Treatments</p>
                <p className="text-lg font-bold text-gray-900 md:text-2xl">{stats.totalTreatments}</p>
              </div>
              <div className="p-2 bg-blue-100 rounded-lg">
                <Scissors className="h-4 w-4 text-blue-600 md:h-5 md:w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs text-gray-600 md:text-sm">Total Add-ons</p>
                <p className="text-lg font-bold text-gray-900 md:text-2xl">{stats.totalAddons}</p>
              </div>
              <div className="p-2 bg-green-100 rounded-lg">
                <Plus className="h-4 w-4 text-green-600 md:h-5 md:w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs text-gray-600 md:text-sm">Categories</p>
                <p className="text-lg font-bold text-gray-900 md:text-2xl">{categories.length}</p>
              </div>
              <div className="p-2 bg-purple-100 rounded-lg">
                <Tag className="h-4 w-4 text-purple-600 md:h-5 md:w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs text-gray-600 md:text-sm">Avg Price</p>
                <p className="text-lg font-bold text-gray-900 md:text-2xl">
                  {treatments.length > 0
                    ? formatPrice(treatments.reduce((sum, t) => sum + t.base_price, 0) / treatments.length)
                    : "$0"}
                </p>
              </div>
              <div className="p-2 bg-yellow-100 rounded-lg">
                <DollarSign className="h-4 w-4 text-yellow-600 md:h-5 md:w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <TabsList className={`grid w-full ${canManageCategories ? "grid-cols-3" : "grid-cols-2"} md:w-auto`}>
            <TabsTrigger value="treatments">Treatments ({filteredTreatments.length})</TabsTrigger>
            <TabsTrigger value="addons">Add-ons ({filteredAddons.length})</TabsTrigger>
            {canManageCategories && <TabsTrigger value="categories">Categories ({categories.length})</TabsTrigger>}
          </TabsList>
          <div className="text-sm text-gray-600">
            Showing {activeTab === "categories" ? categories.length : filteredTreatments.length + filteredAddons.length}{" "}
            items
          </div>
        </div>

        <TabsContent value="treatments" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Treatments Catalog</h2>
            {canManageTreatments && (
              <Dialog open={showNewTreatmentDialog} onOpenChange={setShowNewTreatmentDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    New Treatment
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Treatment</DialogTitle>
                    <DialogDescription>Add a new treatment to the catalog</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="treatment-name">Name *</Label>
                      <Input
                        id="treatment-name"
                        value={newTreatment.name}
                        onChange={(e) => setNewTreatment({ ...newTreatment, name: e.target.value })}
                        placeholder="Treatment name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="treatment-description">Description</Label>
                      <Textarea
                        id="treatment-description"
                        value={newTreatment.description}
                        onChange={(e) => setNewTreatment({ ...newTreatment, description: e.target.value })}
                        placeholder="Treatment description"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="treatment-price">Base Price ($) *</Label>
                        <Input
                          id="treatment-price"
                          type="number"
                          step="0.01"
                          value={newTreatment.base_price}
                          onChange={(e) =>
                            setNewTreatment({ ...newTreatment, base_price: Number.parseFloat(e.target.value) || 0 })
                          }
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <Label htmlFor="treatment-duration">Duration (minutes) *</Label>
                        <Input
                          id="treatment-duration"
                          type="number"
                          value={newTreatment.duration}
                          onChange={(e) =>
                            setNewTreatment({ ...newTreatment, duration: Number.parseInt(e.target.value) || 60 })
                          }
                          placeholder="60"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="treatment-category">Category *</Label>
                      <Select
                        value={newTreatment.treatment_categories}
                        onValueChange={(value) => setNewTreatment({ ...newTreatment, treatment_categories: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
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
                    <Button variant="outline" onClick={() => setShowNewTreatmentDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateTreatment} disabled={saving}>
                      {saving ? "Creating..." : "Create Treatment"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredTreatments.map((treatment) => (
              <Card key={treatment.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-base leading-tight">{treatment.name}</CardTitle>
                      <CardDescription className="text-sm mt-1 line-clamp-2">{treatment.description}</CardDescription>
                    </div>
                    {canManageTreatments && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingTreatment(treatment)
                              setShowEditTreatmentDialog(true)
                            }}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Treatment
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => handleDeleteTreatment(treatment.id)}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Duration</p>
                      <div className="flex items-center gap-1 font-medium">
                        <Clock className="h-3 w-3" />
                        <span>{treatment.duration} min</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-gray-500">Base Price</p>
                      <div className="flex items-center gap-1 font-medium">
                        <DollarSign className="h-3 w-3" />
                        <span>{formatPrice(treatment.base_price)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <Badge
                      variant="secondary"
                      style={{
                        backgroundColor: `${getCategoryColor(treatment.treatment_categories)}20`,
                        color: getCategoryColor(treatment.treatment_categories),
                        border: `1px solid ${getCategoryColor(treatment.treatment_categories)}40`,
                      }}
                    >
                      {getCategoryName(treatment.treatment_categories)}
                    </Badge>
                    <Badge variant={treatment.is_active ? "default" : "secondary"}>
                      {treatment.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredTreatments.length === 0 && (
            <Card>
              <CardContent className="text-center py-12">
                <Scissors className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-lg mb-2">No treatments found</p>
                <p className="text-sm text-gray-400 mb-6">Try adjusting your search or filters</p>
                {canManageTreatments && (
                  <Button onClick={() => setShowNewTreatmentDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Treatment
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Add-ons Catalog</h2>
            {canManageTreatments && (
              <Dialog open={showNewAddonDialog} onOpenChange={setShowNewAddonDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    New Add-on
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Add-on</DialogTitle>
                    <DialogDescription>Add a new add-on to the catalog</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="addon-name">Name *</Label>
                      <Input
                        id="addon-name"
                        value={newAddon.name}
                        onChange={(e) => setNewAddon({ ...newAddon, name: e.target.value })}
                        placeholder="Add-on name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="addon-description">Description</Label>
                      <Textarea
                        id="addon-description"
                        value={newAddon.description}
                        onChange={(e) => setNewAddon({ ...newAddon, description: e.target.value })}
                        placeholder="Add-on description"
                      />
                    </div>
                    <div>
                      <Label htmlFor="addon-price">Base Price ($) *</Label>
                      <Input
                        id="addon-price"
                        type="number"
                        step="0.01"
                        value={newAddon.base_price}
                        onChange={(e) =>
                          setNewAddon({ ...newAddon, base_price: Number.parseFloat(e.target.value) || 0 })
                        }
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <Label htmlFor="addon-category">Category *</Label>
                      <Select
                        value={newAddon.treatment_categories}
                        onValueChange={(value) => setNewAddon({ ...newAddon, treatment_categories: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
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
                    <Button variant="outline" onClick={() => setShowNewAddonDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateAddon} disabled={saving}>
                      {saving ? "Creating..." : "Create Add-on"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredAddons.map((addon) => (
              <Card key={addon.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-base leading-tight">{addon.name}</CardTitle>
                      <CardDescription className="text-sm mt-1 line-clamp-2">{addon.description}</CardDescription>
                    </div>
                    {canManageTreatments && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingAddon(addon)
                              setShowEditAddonDialog(true)
                            }}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Add-on
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-600" onClick={() => handleDeleteAddon(addon.id)}>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-gray-500 text-sm">Base Price</p>
                    <div className="flex items-center gap-1 font-medium">
                      <DollarSign className="h-3 w-3" />
                      <span>{formatPrice(addon.base_price)}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <Badge
                      variant="secondary"
                      style={{
                        backgroundColor: `${getCategoryColor(addon.treatment_categories)}20`,
                        color: getCategoryColor(addon.treatment_categories),
                        border: `1px solid ${getCategoryColor(addon.treatment_categories)}40`,
                      }}
                    >
                      {getCategoryName(addon.treatment_categories)}
                    </Badge>
                    <Badge variant={addon.is_active ? "default" : "secondary"}>
                      {addon.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredAddons.length === 0 && (
            <Card>
              <CardContent className="text-center py-12">
                <Plus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-lg mb-2">No add-ons found</p>
                <p className="text-sm text-gray-400 mb-6">Try adjusting your search or filters</p>
                {canManageTreatments && (
                  <Button onClick={() => setShowNewAddonDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Add-on
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {canManageCategories && (
          <TabsContent value="categories" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Treatment Categories</h2>
              <Button onClick={handleCreateCategory}>
                <Plus className="h-4 w-4 mr-2" />
                New Category
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <Card key={category.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2 flex-1">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: category.color }} />
                        <div>
                          <CardTitle className="text-base leading-tight">{category.name}</CardTitle>
                          {category.description && (
                            <CardDescription className="text-sm mt-1">{category.description}</CardDescription>
                          )}
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleEditCategory(category)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Category
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-600" onClick={() => handleDeleteCategory(category)}>
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex gap-2">
                        <Badge variant="secondary">
                          {treatments.filter((t) => t.treatment_categories === category.id).length} treatments
                        </Badge>
                        <Badge variant="secondary">
                          {addons.filter((a) => a.treatment_categories === category.id).length} add-ons
                        </Badge>
                      </div>
                      {!category.is_active && <Badge variant="destructive">Inactive</Badge>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {categories.length === 0 && (
              <Card>
                <CardContent className="text-center py-12">
                  <Tag className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg mb-2">No categories found</p>
                  <p className="text-sm text-gray-400 mb-6">Get started by creating your first category</p>
                  <Button onClick={handleCreateCategory}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Category
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        )}
      </Tabs>

      {/* Edit Treatment Dialog */}
      <Dialog open={showEditTreatmentDialog} onOpenChange={setShowEditTreatmentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Treatment</DialogTitle>
            <DialogDescription>Update treatment information</DialogDescription>
          </DialogHeader>
          {editingTreatment && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-treatment-name">Name *</Label>
                <Input
                  id="edit-treatment-name"
                  value={editingTreatment.name}
                  onChange={(e) => setEditingTreatment({ ...editingTreatment, name: e.target.value })}
                  placeholder="Treatment name"
                />
              </div>
              <div>
                <Label htmlFor="edit-treatment-description">Description</Label>
                <Textarea
                  id="edit-treatment-description"
                  value={editingTreatment.description}
                  onChange={(e) => setEditingTreatment({ ...editingTreatment, description: e.target.value })}
                  placeholder="Treatment description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-treatment-price">Base Price ($) *</Label>
                  <Input
                    id="edit-treatment-price"
                    type="number"
                    step="0.01"
                    value={editingTreatment.base_price}
                    onChange={(e) =>
                      setEditingTreatment({
                        ...editingTreatment,
                        base_price: Number.parseFloat(e.target.value) || 0,
                      })
                    }
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-treatment-duration">Duration (minutes) *</Label>
                  <Input
                    id="edit-treatment-duration"
                    type="number"
                    value={editingTreatment.duration}
                    onChange={(e) =>
                      setEditingTreatment({ ...editingTreatment, duration: Number.parseInt(e.target.value) || 60 })
                    }
                    placeholder="60"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-treatment-category">Category *</Label>
                <Select
                  value={editingTreatment.treatment_categories}
                  onValueChange={(value) => setEditingTreatment({ ...editingTreatment, treatment_categories: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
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
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditTreatmentDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateTreatment} disabled={saving}>
              {saving ? "Updating..." : "Update Treatment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Add-on Dialog */}
      <Dialog open={showEditAddonDialog} onOpenChange={setShowEditAddonDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Add-on</DialogTitle>
            <DialogDescription>Update add-on information</DialogDescription>
          </DialogHeader>
          {editingAddon && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-addon-name">Name *</Label>
                <Input
                  id="edit-addon-name"
                  value={editingAddon.name}
                  onChange={(e) => setEditingAddon({ ...editingAddon, name: e.target.value })}
                  placeholder="Add-on name"
                />
              </div>
              <div>
                <Label htmlFor="edit-addon-description">Description</Label>
                <Textarea
                  id="edit-addon-description"
                  value={editingAddon.description}
                  onChange={(e) => setEditingAddon({ ...editingAddon, description: e.target.value })}
                  placeholder="Add-on description"
                />
              </div>
              <div>
                <Label htmlFor="edit-addon-price">Base Price ($) *</Label>
                <Input
                  id="edit-addon-price"
                  type="number"
                  step="0.01"
                  value={editingAddon.base_price}
                  onChange={(e) =>
                    setEditingAddon({ ...editingAddon, base_price: Number.parseFloat(e.target.value) || 0 })
                  }
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="edit-addon-category">Category *</Label>
                <Select
                  value={editingAddon.treatment_categories}
                  onValueChange={(value) => setEditingAddon({ ...editingAddon, treatment_categories: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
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
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditAddonDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateAddon} disabled={saving}>
              {saving ? "Updating..." : "Update Add-on"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Category Dialog */}
      <Dialog
        open={showNewCategoryDialog || showEditCategoryDialog}
        onOpenChange={(open) => {
          if (!open) {
            setShowNewCategoryDialog(false)
            setShowEditCategoryDialog(false)
            setSelectedCategory(null)
            resetCategoryForm()
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedCategory ? "Edit Category" : "Create Category"}</DialogTitle>
            <DialogDescription>
              {selectedCategory
                ? "Update the category details below."
                : "Add a new category to organize your treatments and add-ons."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {categoryFormErrors.length > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <ul className="list-disc list-inside">
                    {categoryFormErrors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <div>
              <Label htmlFor="category-name">Name *</Label>
              <Input
                id="category-name"
                value={categoryFormData.name}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, name: e.target.value })}
                placeholder="Enter category name"
              />
            </div>

            <div>
              <Label htmlFor="category-description">Description</Label>
              <Textarea
                id="category-description"
                value={categoryFormData.description}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                placeholder="Enter category description (optional)"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="category-color">Color *</Label>
              <div className="flex gap-2 mt-2">
                {CATEGORY_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full border-2 ${
                      categoryFormData.color === color ? "border-foreground" : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setCategoryFormData({ ...categoryFormData, color })}
                  />
                ))}
              </div>
              <Input
                id="category-color"
                value={categoryFormData.color}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, color: e.target.value })}
                placeholder="#000000"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="category-icon">Icon (optional)</Label>
              <Input
                id="category-icon"
                value={categoryFormData.icon}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, icon: e.target.value })}
                placeholder="Enter icon name or emoji"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowNewCategoryDialog(false)
                setShowEditCategoryDialog(false)
                setSelectedCategory(null)
                resetCategoryForm()
              }}
            >
              Cancel
            </Button>
            <Button onClick={submitCategoryForm} disabled={saving}>
              {saving ? "Saving..." : selectedCategory ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Category Dialog */}
      <Dialog
        open={showDeleteCategoryDialog}
        onOpenChange={(open) => {
          if (!open) {
            setShowDeleteCategoryDialog(false)
            setSelectedCategory(null)
            setCategoryFormErrors([])
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedCategory?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {categoryFormErrors.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc list-inside">
                  {categoryFormErrors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteCategoryDialog(false)
                setSelectedCategory(null)
                setCategoryFormErrors([])
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteCategory}
              disabled={saving || categoryFormErrors.length > 0}
            >
              {saving ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
