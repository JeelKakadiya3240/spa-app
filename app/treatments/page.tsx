"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/hooks/use-toast"
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Package,
  DollarSign,
  Clock,
  Tag,
  MapPin,
  AlertCircle,
  CheckCircle,
  XCircle,
  Settings,
  Building,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { CategoryManagement } from "@/components/category-management"
import { LocationManagementDialog } from "@/components/location-management-dialog"
import { TreatmentSystemTester } from "@/components/treatment-system-tester"
import { LocationSystemTester } from "@/components/location-system-tester"
import { PackageManagement } from "@/components/package-management"
import { InventoryDashboard } from "@/components/products/inventory-dashboard"
import { ProductListManagement } from "@/components/products/product-list-management"
import { ProductCategoriesManagement } from "@/components/products/product-categories-management"
import { ProductCreationForm } from "@/components/products/product-creation-form"
import { createClient } from "@/lib/supabase"

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  price: number
  category_id: string
  is_active: boolean
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
  }
}

interface TreatmentCategory {
  id: string
  name: string
  description: string
  color: string
  is_active: boolean
}

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [showLocationDialog, setShowLocationDialog] = useState(false)
  const [activeTab, setActiveTab] = useState("treatments")

  useEffect(() => {
    loadTreatments()
    loadCategories()
  }, [])

  const loadTreatments = async () => {
    try {
      setLoading(true)
      setError(null)

      const supabase = createClient()

      const { data, error: treatmentsError } = await supabase
        .from("treatments")
        .select(`
          *,
          treatment_categories(id, name, color)
        `)
        .order("name")

      if (treatmentsError) {
        throw new Error("Failed to load treatments: " + treatmentsError.message)
      }

      setTreatments(data || [])
    } catch (err) {
      console.error("Error loading treatments:", err)
      setError(err instanceof Error ? err.message : "Failed to load treatments")
    } finally {
      setLoading(false)
    }
  }

  const loadCategories = async () => {
    try {
      const supabase = createClient()

      const { data, error } = await supabase
        .from("treatment_categories")
        .select("*")
        .eq("is_active", true)
        .order("name")

      if (error) {
        console.error("Error loading categories:", error)
        return
      }

      setCategories(data || [])
    } catch (err) {
      console.error("Error loading categories:", err)
    }
  }

  const handleCreateTreatment = () => {
    setSelectedTreatment(null)
    setShowCreateDialog(true)
  }

  const handleEditTreatment = (treatment: Treatment) => {
    setSelectedTreatment(treatment)
    setShowEditDialog(true)
  }

  const handleDeleteTreatment = async (treatment: Treatment) => {
    if (!confirm(`Are you sure you want to delete "${treatment.name}"?`)) {
      return
    }

    try {
      const supabase = createClient()

      const { error } = await supabase.from("treatments").update({ is_active: false }).eq("id", treatment.id)

      if (error) {
        throw new Error(error.message)
      }

      toast({
        title: "Treatment Deleted",
        description: `${treatment.name} has been deactivated successfully.`,
      })
      await loadTreatments()
    } catch (err) {
      console.error("Error deleting treatment:", err)
      toast({
        title: "Delete Failed",
        description: err instanceof Error ? err.message : "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const handleToggleStatus = async (treatment: Treatment) => {
    try {
      const supabase = createClient()

      const { error } = await supabase
        .from("treatments")
        .update({ is_active: !treatment.is_active })
        .eq("id", treatment.id)

      if (error) {
        throw new Error(error.message)
      }

      toast({
        title: "Status Updated",
        description: `${treatment.name} has been ${treatment.is_active ? "deactivated" : "activated"}.`,
      })
      await loadTreatments()
    } catch (err) {
      console.error("Error updating status:", err)
      toast({
        title: "Update Failed",
        description: err instanceof Error ? err.message : "Failed to update status",
        variant: "destructive",
      })
    }
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())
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
              <p className="text-muted-foreground">Manage treatments, products, and packages</p>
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
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-8">
            <TabsTrigger value="treatments">Treatments</TabsTrigger>
            <TabsTrigger value="addons">Add-ons</TabsTrigger>
            <TabsTrigger value="packages">Packages</TabsTrigger>
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="location-mgmt">Location Mgmt</TabsTrigger>
            <TabsTrigger value="test-treatments">Test Treatments</TabsTrigger>
            <TabsTrigger value="test-locations">Test Locations</TabsTrigger>
          </TabsList>

          {/* Treatments Tab */}
          <TabsContent value="treatments" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Treatments</p>
                      <p className="text-2xl font-bold">{treatments.length}</p>
                    </div>
                    <Package className="h-8 w-8 text-blue-600" />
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
                      <p className="text-sm font-medium text-muted-foreground">Inactive Treatments</p>
                      <p className="text-2xl font-bold">{inactiveTreatments.length}</p>
                    </div>
                    <XCircle className="h-8 w-8 text-red-600" />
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
            </div>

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
              <div className="flex gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 border border-input bg-background rounded-md text-sm"
                >
                  <option value="all">All Categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <Button onClick={handleCreateTreatment}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Treatment
                </Button>
              </div>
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
                        <span>${treatment.price}</span>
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
                        onClick={() => handleDeleteTreatment(treatment)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <Button
                      variant={treatment.is_active ? "secondary" : "default"}
                      size="sm"
                      onClick={() => handleToggleStatus(treatment)}
                      className="w-full"
                    >
                      {treatment.is_active ? (
                        <>
                          <XCircle className="h-4 w-4 mr-2" />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Activate
                        </>
                      )}
                    </Button>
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
                  <Button onClick={handleCreateTreatment}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Treatment
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Add-ons Tab */}
          <TabsContent value="addons">
            <TreatmentAddonManager />
          </TabsContent>

          {/* Packages Tab */}
          <TabsContent value="packages">
            <PackageManagement />
          </TabsContent>

          {/* Products Tab */}
          <TabsContent value="products" className="space-y-6">
            <Tabs defaultValue="inventory" className="space-y-4">
              <TabsList>
                <TabsTrigger value="inventory">Inventory Dashboard</TabsTrigger>
                <TabsTrigger value="products">Product Management</TabsTrigger>
                <TabsTrigger value="categories">Product Categories</TabsTrigger>
                <TabsTrigger value="create">Create Product</TabsTrigger>
              </TabsList>

              <TabsContent value="inventory">
                <InventoryDashboard />
              </TabsContent>

              <TabsContent value="products">
                <ProductListManagement />
              </TabsContent>

              <TabsContent value="categories">
                <ProductCategoriesManagement />
              </TabsContent>

              <TabsContent value="create">
                <ProductCreationForm />
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* Categories Tab */}
          <TabsContent value="categories">
            <CategoryManagement />
          </TabsContent>

          {/* Location Management Tab */}
          <TabsContent value="location-mgmt">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Location Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Building className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Location-Specific Management</h3>
                  <p className="text-muted-foreground mb-4">
                    Manage treatments, staff, and settings for specific locations
                  </p>
                  <Button onClick={() => setShowLocationDialog(true)}>
                    <Settings className="h-4 w-4 mr-2" />
                    Open Location Manager
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Test Treatments Tab */}
          <TabsContent value="test-treatments">
            <TreatmentSystemTester />
          </TabsContent>

          {/* Test Locations Tab */}
          <TabsContent value="test-locations">
            <LocationSystemTester />
          </TabsContent>
        </Tabs>

        {/* Location Management Dialog */}
        <LocationManagementDialog open={showLocationDialog} onOpenChange={setShowLocationDialog} />
      </div>
    </DashboardLayout>
  )
}
