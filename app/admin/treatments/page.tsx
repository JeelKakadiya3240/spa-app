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
} from "@/lib/treatments"
import { getActiveCategories, type TreatmentCategory } from "@/lib/categories"
import { toast } from "@/hooks/use-toast"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  treatment_categories: string
  is_active: boolean
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  treatment_categories: string
  is_active: boolean
}

export default function TreatmentsManagementPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterCategory, setFilterCategory] = useState("")

  // Dialog states
  const [showNewTreatmentDialog, setShowNewTreatmentDialog] = useState(false)
  const [showNewAddonDialog, setShowNewAddonDialog] = useState(false)
  const [showEditTreatmentDialog, setShowEditTreatmentDialog] = useState(false)
  const [showEditAddonDialog, setShowEditAddonDialog] = useState(false)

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

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [treatmentsResult, addonsResult, categoriesResult] = await Promise.all([
        getAllTreatments(),
        getAllTreatmentAddons(),
        getActiveCategories(),
      ])

      if (treatmentsResult.success) {
        setTreatments(treatmentsResult.treatments || [])
      }
      if (addonsResult.success) {
        setAddons(addonsResult.addons || [])
      }
      if (categoriesResult.success) {
        setCategories(categoriesResult.categories || [])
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

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <Activity className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p>Loading treatments and add-ons...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 md:text-3xl">Treatments & Add-ons Management</h1>
          <p className="text-sm text-gray-600 md:text-base">Manage global treatments and add-ons catalog</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="bg-transparent">
            <Download className="h-4 w-4 mr-2" />
            <span className="hidden md:inline">Export</span>
          </Button>
        </div>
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
                <p className="text-lg font-bold text-gray-900 md:text-2xl">{treatments.length}</p>
              </div>
              <div className="p-2 bg-blue-100 rounded-lg">
                <Activity className="h-4 w-4 text-blue-600 md:h-5 md:w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs text-gray-600 md:text-sm">Total Add-ons</p>
                <p className="text-lg font-bold text-gray-900 md:text-2xl">{addons.length}</p>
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
      <Tabs defaultValue="treatments" className="space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <TabsList className="grid w-full grid-cols-2 md:w-auto">
            <TabsTrigger value="treatments">Treatments ({treatments.length})</TabsTrigger>
            <TabsTrigger value="addons">Add-ons ({addons.length})</TabsTrigger>
          </TabsList>
          <div className="text-sm text-gray-600">Showing {filteredTreatments.length + filteredAddons.length} items</div>
        </div>

        <TabsContent value="treatments" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Global Treatments Catalog</h2>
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
                  <DialogDescription>Add a new treatment to the global catalog</DialogDescription>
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
                        <DropdownMenuItem className="text-red-600" onClick={() => handleDeleteTreatment(treatment.id)}>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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
                <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 text-lg mb-2">No treatments found</p>
                <p className="text-sm text-gray-400 mb-6">Try adjusting your search or filters</p>
                <Button onClick={() => setShowNewTreatmentDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Treatment
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Global Add-ons Catalog</h2>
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
                  <DialogDescription>Add a new add-on to the global catalog</DialogDescription>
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
                      onChange={(e) => setNewAddon({ ...newAddon, base_price: Number.parseFloat(e.target.value) || 0 })}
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
                <Button onClick={() => setShowNewAddonDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Add-on
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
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
    </div>
  )
}
