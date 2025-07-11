"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Clock,
  DollarSign,
  MapPin,
  Stethoscope,
  Package,
  ShoppingCart,
  Tag,
  TestTube,
  AlertCircle,
  Activity,
  CheckCircle,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { TreatmentSystemTester } from "@/components/treatment-system-tester"
import { LocationSystemTester } from "@/components/location-system-tester"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { PackageManagement } from "@/components/package-management"
import { ProductListManagement } from "@/components/products/product-list-management"
import { ProductCategoriesManagement } from "@/components/products/product-categories-management"
import { CategoryManagement } from "@/components/category-management"
import { createClient } from "@/lib/supabase"
import { toast } from "@/hooks/use-toast"

interface Treatment {
  id: string
  name: string
  description?: string
  duration: number
  base_price: number
  treatment_categories?: string
  is_active: boolean
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
  }
}

interface Category {
  id: string
  name: string
  color: string
  is_active: boolean
}

interface Location {
  id: string
  name: string
  slug: string
  city: string
  state: string
  is_active: boolean
}

interface TreatmentStats {
  total: number
  active: number
  inactive: number
  averagePrice: number
  averageDuration: number
  totalRevenue: number
}

function TreatmentsPageContent() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [stats, setStats] = useState<TreatmentStats>({
    total: 0,
    active: 0,
    inactive: 0,
    averagePrice: 0,
    averageDuration: 0,
    totalRevenue: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [activeTab, setActiveTab] = useState("treatments")

  const supabase = createClient()

  // Fetch all data
  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)

      console.log("🔄 Fetching treatments data...")

      // Fetch treatments with categories - using correct column names
      const { data: treatmentsData, error: treatmentsError } = await supabase
        .from("treatments")
        .select(`
          id,
          name,
          description,
          duration,
          base_price,
          treatment_categories,
          is_active,
          created_at,
          updated_at,
          treatment_categories!treatment_categories (
            id,
            name,
            color
          )
        `)
        .order("name")

      if (treatmentsError) {
        console.error("❌ Error fetching treatments:", treatmentsError)
        throw new Error(`Failed to fetch treatments: ${treatmentsError.message}`)
      }

      console.log("✅ Treatments fetched:", treatmentsData?.length || 0)

      // Fetch categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from("treatment_categories")
        .select("id, name, color, is_active")
        .eq("is_active", true)
        .order("name")

      if (categoriesError) {
        console.error("❌ Error fetching categories:", categoriesError)
        throw new Error(`Failed to fetch categories: ${categoriesError.message}`)
      }

      console.log("✅ Categories fetched:", categoriesData?.length || 0)

      // Fetch locations
      const { data: locationsData, error: locationsError } = await supabase
        .from("locations")
        .select("id, name, slug, city, state, is_active")
        .eq("is_active", true)
        .order("name")

      if (locationsError) {
        console.error("❌ Error fetching locations:", locationsError)
        throw new Error(`Failed to fetch locations: ${locationsError.message}`)
      }

      console.log("✅ Locations fetched:", locationsData?.length || 0)

      // Process treatments data - handle the joined category data
      const processedTreatments =
        treatmentsData?.map((treatment) => ({
          ...treatment,
          category: Array.isArray(treatment.treatment_categories)
            ? treatment.treatment_categories[0]
            : treatment.treatment_categories,
        })) || []

      setTreatments(processedTreatments)
      setCategories(categoriesData || [])
      setLocations(locationsData || [])

      // Calculate stats using base_price
      const totalTreatments = processedTreatments.length
      const activeTreatments = processedTreatments.filter((t) => t.is_active).length
      const inactiveTreatments = totalTreatments - activeTreatments

      const prices = processedTreatments.filter((t) => t.base_price && t.base_price > 0).map((t) => t.base_price)

      const durations = processedTreatments.filter((t) => t.duration && t.duration > 0).map((t) => t.duration)

      const averagePrice = prices.length > 0 ? prices.reduce((sum, price) => sum + price, 0) / prices.length : 0

      const averageDuration =
        durations.length > 0 ? durations.reduce((sum, duration) => sum + duration, 0) / durations.length : 0

      const totalRevenue = prices.reduce((sum, price) => sum + price, 0)

      setStats({
        total: totalTreatments,
        active: activeTreatments,
        inactive: inactiveTreatments,
        averagePrice,
        averageDuration,
        totalRevenue,
      })

      console.log("📊 Stats calculated:", {
        total: totalTreatments,
        active: activeTreatments,
        averagePrice: averagePrice.toFixed(2),
        averageDuration: averageDuration.toFixed(1),
      })
    } catch (err) {
      console.error("❌ Error fetching data:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch data")
      toast({
        title: "Error Loading Data",
        description: err instanceof Error ? err.message : "Failed to fetch data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Filter treatments
  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = selectedCategory === "all" || treatment.treatment_categories === selectedCategory

    return matchesSearch && matchesCategory
  })

  // Loading skeleton
  const LoadingSkeleton = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-20" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-3/4" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )

  // Treatment card component
  const TreatmentCard = ({ treatment }: { treatment: Treatment }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg font-semibold">{treatment.name}</CardTitle>
            <div className="flex items-center gap-2 mt-1">
              {treatment.category && (
                <Badge
                  variant="secondary"
                  className="text-xs"
                  style={{
                    backgroundColor: `${treatment.category.color}20`,
                    color: treatment.category.color,
                    borderColor: treatment.category.color,
                  }}
                >
                  {treatment.category.name}
                </Badge>
              )}
              <Badge variant={treatment.is_active ? "default" : "secondary"}>
                {treatment.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem className="text-red-600">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent>
        {treatment.description && (
          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{treatment.description}</p>
        )}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>{treatment.duration} min</span>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <DollarSign className="h-4 w-4" />
              <span>${treatment.base_price}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Treatments & Services</h1>
          <p className="text-muted-foreground">Manage your spa treatments, services, and packages</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Treatment
        </Button>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-6">
        {/* Mobile Tab Selector */}
        <div className="block md:hidden">
          <Select value={activeTab} onValueChange={setActiveTab}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select section" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="treatments">
                <div className="flex items-center gap-2">
                  <Stethoscope className="h-4 w-4" />
                  Treatments
                </div>
              </SelectItem>
              <SelectItem value="addons">
                <div className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Add-ons
                </div>
              </SelectItem>
              <SelectItem value="packages">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Packages
                </div>
              </SelectItem>
              <SelectItem value="products">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  Products
                </div>
              </SelectItem>
              <SelectItem value="categories">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Categories
                </div>
              </SelectItem>
              <SelectItem value="product-categories">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Product Categories
                </div>
              </SelectItem>
              <SelectItem value="locations">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Location Management
                </div>
              </SelectItem>
              <SelectItem value="test-treatments">
                <div className="flex items-center gap-2">
                  <TestTube className="h-4 w-4" />
                  Test Treatments
                </div>
              </SelectItem>
              <SelectItem value="test-locations">
                <div className="flex items-center gap-2">
                  <TestTube className="h-4 w-4" />
                  Test Locations
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Desktop Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="hidden md:block space-y-6">
          <TabsList className="grid w-full grid-cols-9">
            <TabsTrigger value="treatments" className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4" />
              <span className="hidden lg:inline">Treatments</span>
            </TabsTrigger>
            <TabsTrigger value="addons" className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              <span className="hidden lg:inline">Add-ons</span>
            </TabsTrigger>
            <TabsTrigger value="packages" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              <span className="hidden lg:inline">Packages</span>
            </TabsTrigger>
            <TabsTrigger value="products" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden lg:inline">Products</span>
            </TabsTrigger>
            <TabsTrigger value="categories" className="flex items-center gap-2">
              <Tag className="h-4 w-4" />
              <span className="hidden lg:inline">Categories</span>
            </TabsTrigger>
            <TabsTrigger value="product-categories" className="flex items-center gap-2">
              <Tag className="h-4 w-4" />
              <span className="hidden lg:inline">Product Cat.</span>
            </TabsTrigger>
            <TabsTrigger value="locations" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span className="hidden lg:inline">Locations</span>
            </TabsTrigger>
            <TabsTrigger value="test-treatments" className="flex items-center gap-2">
              <TestTube className="h-4 w-4" />
              <span className="hidden lg:inline">Test Treat.</span>
            </TabsTrigger>
            <TabsTrigger value="test-locations" className="flex items-center gap-2">
              <TestTube className="h-4 w-4" />
              <span className="hidden lg:inline">Test Loc.</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Tab Content - Always Visible */}
        <div className="space-y-6">
          {/* Treatments Content */}
          {activeTab === "treatments" && (
            <div className="space-y-6">
              {loading ? (
                <LoadingSkeleton />
              ) : (
                <>
                  {/* Stats Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
                        <Activity className="h-4 w-4 text-blue-500" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                        <p className="text-xs text-muted-foreground">
                          {stats.active} active, {stats.inactive} inactive
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Active Treatments</CardTitle>
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{stats.active}</div>
                        <p className="text-xs text-muted-foreground">Currently available</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Average Price</CardTitle>
                        <DollarSign className="h-4 w-4 text-green-500" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">${stats.averagePrice.toFixed(0)}</div>
                        <p className="text-xs text-muted-foreground">Per treatment session</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Average Duration</CardTitle>
                        <Clock className="h-4 w-4 text-purple-500" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{Math.round(stats.averageDuration)} min</div>
                        <p className="text-xs text-muted-foreground">Per treatment session</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Filters */}
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search treatments..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger className="w-full sm:w-48">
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

                  {/* Treatments Grid */}
                  {filteredTreatments.length === 0 ? (
                    <Card>
                      <CardContent className="flex flex-col items-center justify-center py-12">
                        <Stethoscope className="h-12 w-12 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No treatments found</h3>
                        <p className="text-muted-foreground text-center mb-4">
                          {searchTerm || selectedCategory !== "all"
                            ? "Try adjusting your search or filter criteria"
                            : "Get started by adding your first treatment"}
                        </p>
                        <Button>
                          <Plus className="h-4 w-4 mr-2" />
                          Add Treatment
                        </Button>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredTreatments.map((treatment) => (
                        <TreatmentCard key={treatment.id} treatment={treatment} />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Add-ons Content */}
          {activeTab === "addons" && (
            <Card>
              <CardHeader>
                <CardTitle>Treatment Add-ons</CardTitle>
              </CardHeader>
              <CardContent>
                <TreatmentAddonManager />
              </CardContent>
            </Card>
          )}

          {/* Packages Content */}
          {activeTab === "packages" && (
            <Card>
              <CardHeader>
                <CardTitle>Treatment Packages</CardTitle>
              </CardHeader>
              <CardContent>
                <PackageManagement />
              </CardContent>
            </Card>
          )}

          {/* Products Content */}
          {activeTab === "products" && (
            <Card>
              <CardHeader>
                <CardTitle>Product Management</CardTitle>
              </CardHeader>
              <CardContent>
                <ProductListManagement />
              </CardContent>
            </Card>
          )}

          {/* Categories Content */}
          {activeTab === "categories" && (
            <Card>
              <CardHeader>
                <CardTitle>Treatment Categories</CardTitle>
              </CardHeader>
              <CardContent>
                <CategoryManagement />
              </CardContent>
            </Card>
          )}

          {/* Product Categories Content */}
          {activeTab === "product-categories" && (
            <Card>
              <CardHeader>
                <CardTitle>Product Categories</CardTitle>
              </CardHeader>
              <CardContent>
                <ProductCategoriesManagement />
              </CardContent>
            </Card>
          )}

          {/* Location Management Content */}
          {activeTab === "locations" && (
            <Card>
              <CardHeader>
                <CardTitle>Location Treatment Management</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Configure treatments for specific locations with custom pricing and settings
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Alert>
                    <MapPin className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Location Management:</strong> Click on any location below to configure its treatments, set
                      custom pricing, and manage availability.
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
                              <p className="text-xs text-blue-600 font-mono">/{location.slug}/treatments</p>
                            </div>
                            <Button variant="outline" size="sm" asChild className="w-full bg-transparent">
                              <a href={`/locations/${location.slug}/treatments`}>
                                <MapPin className="h-4 w-4 mr-2" />
                                Configure Treatments
                              </a>
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {locations.length === 0 && (
                    <div className="text-center py-12 text-muted-foreground">
                      <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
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
          )}

          {/* Test Treatments Content */}
          {activeTab === "test-treatments" && <TreatmentSystemTester />}

          {/* Test Locations Content */}
          {activeTab === "test-locations" && <LocationSystemTester />}
        </div>
      </div>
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
