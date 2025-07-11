"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { toast } from "@/hooks/use-toast"
import { Plus, Search, DollarSign, AlertCircle, CheckCircle, FileText, Tag } from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { TreatmentsTable } from "@/components/treatments-table"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { PackageManagement } from "@/components/package-management"
import { CategoryManagement } from "@/components/category-management"
import { LocationManagementDialog } from "@/components/location-management-dialog"
import { TreatmentSystemTester } from "@/components/treatment-system-tester"
import { LocationSystemTester } from "@/components/location-system-tester"
import { ProductListManagement } from "@/components/products/product-list-management"
import { ProductCategoriesManagement } from "@/components/products/product-categories-management"
import { InventoryDashboard } from "@/components/products/inventory-dashboard"
import { ProductCreationForm } from "@/components/products/product-creation-form"
import { createClient } from "@/lib/supabase"

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  price: number
  is_active: boolean
  category_id: string
  category?: {
    id: string
    name: string
    color: string
  }
}

interface Category {
  id: string
  name: string
  description: string
  color: string
  is_active: boolean
}

interface Location {
  id: string
  name: string
  slug: string
  is_active: boolean
}

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [activeTab, setActiveTab] = useState("treatments")

  // Form states
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    duration: 60,
    price: 0,
    category_id: "",
    is_active: true,
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      const supabase = createClient()

      // Load locations
      const { data: locationsData } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

      if (locationsData) {
        setLocations(locationsData)
        if (locationsData.length > 0 && !currentLocation) {
          setCurrentLocation(locationsData[0])
        }
      }

      // Load categories
      const { data: categoriesData } = await supabase
        .from("treatment_categories")
        .select("*")
        .eq("is_active", true)
        .order("name")

      if (categoriesData) {
        setCategories(categoriesData)
      }

      // Load treatments
      const { data: treatmentsData } = await supabase
        .from("treatments")
        .select(`
          *,
          treatment_categories (
            id,
            name,
            color
          )
        `)
        .order("name")

      if (treatmentsData) {
        setTreatments(
          treatmentsData.map((t) => ({
            ...t,
            category: t.treatment_categories,
          })),
        )
      }
    } catch (err) {
      console.error("Error loading data:", err)
      setError(err instanceof Error ? err.message : "Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTreatment = async () => {
    try {
      const supabase = createClient()

      const { data, error } = await supabase.from("treatments").insert([formData]).select().single()

      if (error) throw error

      toast({
        title: "Treatment Created",
        description: `${formData.name} has been created successfully.`,
      })

      setShowCreateDialog(false)
      resetForm()
      await loadData()
    } catch (err) {
      console.error("Error creating treatment:", err)
      toast({
        title: "Creation Failed",
        description: err instanceof Error ? err.message : "Failed to create treatment",
        variant: "destructive",
      })
    }
  }

  const handleUpdateTreatment = async () => {
    if (!editingTreatment) return

    try {
      const supabase = createClient()

      const { error } = await supabase.from("treatments").update(formData).eq("id", editingTreatment.id)

      if (error) throw error

      toast({
        title: "Treatment Updated",
        description: `${formData.name} has been updated successfully.`,
      })

      setEditingTreatment(null)
      resetForm()
      await loadData()
    } catch (err) {
      console.error("Error updating treatment:", err)
      toast({
        title: "Update Failed",
        description: err instanceof Error ? err.message : "Failed to update treatment",
        variant: "destructive",
      })
    }
  }

  const handleDeleteTreatment = async (treatment: Treatment) => {
    if (!confirm(`Are you sure you want to delete "${treatment.name}"?`)) {
      return
    }

    try {
      const supabase = createClient()

      const { error } = await supabase.from("treatments").delete().eq("id", treatment.id)

      if (error) throw error

      toast({
        title: "Treatment Deleted",
        description: `${treatment.name} has been deleted successfully.`,
      })

      await loadData()
    } catch (err) {
      console.error("Error deleting treatment:", err)
      toast({
        title: "Delete Failed",
        description: err instanceof Error ? err.message : "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const handleEditTreatment = (treatment: Treatment) => {
    setEditingTreatment(treatment)
    setFormData({
      name: treatment.name,
      description: treatment.description,
      duration: treatment.duration,
      price: treatment.price,
      category_id: treatment.category_id,
      is_active: treatment.is_active,
    })
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      duration: 60,
      price: 0,
      category_id: "",
      is_active: true,
    })
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || treatment.category_id === selectedCategory
    return matchesSearch && matchesCategory
  })

  const activeTreatments = treatments.filter((t) => t.is_active)
  const inactiveTreatments = treatments.filter((t) => !t.is_active)

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Products & Services</h1>
              <p className="text-muted-foreground">Manage treatments, products, and services</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted rounded w-1/2 mb-4"></div>
                  <div className="space-y-2">
                    <div className="h-3 bg-muted rounded"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Products & Services</h1>
            <p className="text-muted-foreground">Manage treatments, products, packages, and categories</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Treatment
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create New Treatment</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Treatment name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="category">Category</Label>
                      <Select
                        value={formData.category_id}
                        onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Treatment description"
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
                        onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) })}
                        min="15"
                        step="15"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price">Price ($)</Label>
                      <Input
                        id="price"
                        type="number"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: Number.parseFloat(e.target.value) })}
                        min="0"
                        step="0.01"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateTreatment}>Create Treatment</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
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
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Treatments</p>
                  <p className="text-2xl font-bold">{treatments.length}</p>
                </div>
                <FileText className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Treatments</p>
                  <p className="text-2xl font-bold">{activeTreatments.length}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Categories</p>
                  <p className="text-2xl font-bold">{categories.length}</p>
                </div>
                <Tag className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Avg. Price</p>
                  <p className="text-2xl font-bold">
                    $
                    {treatments.length > 0
                      ? (treatments.reduce((sum, t) => sum + t.price, 0) / treatments.length).toFixed(0)
                      : "0"}
                  </p>
                </div>
                <DollarSign className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-8">
            <TabsTrigger value="treatments">Treatments</TabsTrigger>
            <TabsTrigger value="addons">Add-ons</TabsTrigger>
            <TabsTrigger value="packages">Packages</TabsTrigger>
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="locations">Location Mgmt</TabsTrigger>
            <TabsTrigger value="test-treatments">Test Treatments</TabsTrigger>
            <TabsTrigger value="test-locations">Test Locations</TabsTrigger>
          </TabsList>

          <TabsContent value="treatments" className="space-y-4">
            {/* Search and Filter */}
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

            <TreatmentsTable
              treatments={filteredTreatments}
              onEdit={handleEditTreatment}
              onDelete={handleDeleteTreatment}
            />
          </TabsContent>

          <TabsContent value="addons" className="space-y-4">
            <TreatmentAddonManager />
          </TabsContent>

          <TabsContent value="packages" className="space-y-4">
            <PackageManagement />
          </TabsContent>

          <TabsContent value="products" className="space-y-4">
            <Tabs defaultValue="inventory" className="space-y-4">
              <TabsList>
                <TabsTrigger value="inventory">Inventory Dashboard</TabsTrigger>
                <TabsTrigger value="products">Product Management</TabsTrigger>
                <TabsTrigger value="categories">Product Categories</TabsTrigger>
                <TabsTrigger value="create">Create Product</TabsTrigger>
              </TabsList>

              <TabsContent value="inventory">
                <InventoryDashboard locationId={currentLocation?.id} />
              </TabsContent>

              <TabsContent value="products">
                <ProductListManagement />
              </TabsContent>

              <TabsContent value="categories">
                <ProductCategoriesManagement />
              </TabsContent>

              <TabsContent value="create">
                <Card>
                  <CardHeader>
                    <CardTitle>Create New Product</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ProductCreationForm />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </TabsContent>

          <TabsContent value="categories" className="space-y-4">
            <CategoryManagement />
          </TabsContent>

          <TabsContent value="locations" className="space-y-4">
            <LocationManagementDialog />
          </TabsContent>

          <TabsContent value="test-treatments" className="space-y-4">
            <TreatmentSystemTester />
          </TabsContent>

          <TabsContent value="test-locations" className="space-y-4">
            <LocationSystemTester />
          </TabsContent>
        </Tabs>

        {/* Edit Treatment Dialog */}
        <Dialog open={!!editingTreatment} onOpenChange={() => setEditingTreatment(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Treatment</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-name">Name</Label>
                  <Input
                    id="edit-name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Treatment name"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-category">Category</Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Treatment description"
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
                    onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) })}
                    min="15"
                    step="15"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-price">Price ($)</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number.parseFloat(e.target.value) })}
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setEditingTreatment(null)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdateTreatment}>Update Treatment</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
