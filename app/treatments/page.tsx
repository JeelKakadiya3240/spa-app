"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  TrendingUp,
  AlertCircle,
} from "lucide-react"
import { TreatmentSystemTester } from "@/components/treatment-system-tester"
import { LocationSystemTester } from "@/components/location-system-tester"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { PackageManagement } from "@/components/package-management"
import { ProductListManagement } from "@/components/products/product-list-management"
import { ProductCategoriesManagement } from "@/components/products/product-categories-management"
import { CategoryManagement } from "@/components/category-management"
import { LocationTreatmentManager } from "@/components/location-treatment-manager"
import { createClient } from "@/lib/supabase"

interface Treatment {
  id: string
  name: string
  description?: string
  duration?: number
  price?: number
  category_id?: string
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

export default function TreatmentsPage() {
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
  const [selectedLocation, setSelectedLocation] = useState<string>("all")

  const supabase = createClient()

  // Fetch all data
  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Fetch treatments with categories
      const { data: treatmentsData, error: treatmentsError } = await supabase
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

      if (treatmentsError) {
        throw new Error(`Failed to fetch treatments: ${treatmentsError.message}`)
      }

      // Fetch categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from("treatment_categories")
        .select("*")
        .eq("is_active", true)
        .order("name")

      if (categoriesError) {
        throw new Error(`Failed to fetch categories: ${categoriesError.message}`)
      }

      // Fetch locations
      const { data: locationsData, error: locationsError } = await supabase
        .from("locations")
        .select("id, name, slug, is_active")
        .eq("is_active", true)
        .order("name")

      if (locationsError) {
        throw new Error(`Failed to fetch locations: ${locationsError.message}`)
      }

      // Process treatments data
      const processedTreatments =
        treatmentsData?.map((treatment) => ({
          ...treatment,
          category: treatment.treatment_categories,
        })) || []

      setTreatments(processedTreatments)
      setCategories(categoriesData || [])
      setLocations(locationsData || [])

      // Calculate stats
      const totalTreatments = processedTreatments.length
      const activeTreatments = processedTreatments.filter((t) => t.is_active).length
      const inactiveTreatments = totalTreatments - activeTreatments

      const prices = processedTreatments.filter((t) => t.price && t.price > 0).map((t) => t.price!)

      const durations = processedTreatments.filter((t) => t.duration && t.duration > 0).map((t) => t.duration!)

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
    } catch (err) {
      console.error("Error fetching data:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch data")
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

    const matchesCategory = selectedCategory === "all" || treatment.category_id === selectedCategory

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
            {treatment.duration && (
              <div className="flex items-center gap-1 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>{treatment.duration} min</span>
              </div>
            )}
            {treatment.price && (
              <div className="flex items-center gap-1 text-muted-foreground">
                <DollarSign className="h-4 w-4" />
                <span>${treatment.price}</span>
              </div>
            )}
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

      <Tabs defaultValue="treatments" className="space-y-6">
        <TabsList className="grid w-full grid-cols-9">
          <TabsTrigger value="treatments" className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4" />
            Treatments
          </TabsTrigger>
          <TabsTrigger value="addons" className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add-ons
          </TabsTrigger>
          <TabsTrigger value="packages" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Packages
          </TabsTrigger>
          <TabsTrigger value="products" className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" />
            Products
          </TabsTrigger>
          <TabsTrigger value="categories" className="flex items-center gap-2">
            <Tag className="h-4 w-4" />
            Categories
          </TabsTrigger>
          <TabsTrigger value="product-categories" className="flex items-center gap-2">
            <Tag className="h-4 w-4" />
            Product Categories
          </TabsTrigger>
          <TabsTrigger value="locations" className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Location Management
          </TabsTrigger>
          <TabsTrigger value="test-treatments" className="flex items-center gap-2">
            <TestTube className="h-4 w-4" />
            Test Treatments
          </TabsTrigger>
          <TabsTrigger value="test-locations" className="flex items-center gap-2">
            <TestTube className="h-4 w-4" />
            Test Locations
          </TabsTrigger>
        </TabsList>

        {/* Treatments Tab */}
        <TabsContent value="treatments" className="space-y-6">
          {loading ? (
            <LoadingSkeleton />
          ) : (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
                    <Stethoscope className="h-4 w-4 text-muted-foreground" />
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
                    <CardTitle className="text-sm font-medium">Average Price</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">${stats.averagePrice.toFixed(0)}</div>
                    <p className="text-xs text-muted-foreground">Per treatment session</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Average Duration</CardTitle>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{Math.round(stats.averageDuration)} min</div>
                    <p className="text-xs text-muted-foreground">Per treatment session</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Value</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">${stats.totalRevenue.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground">Combined treatment value</p>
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
        <TabsContent value="products">
          <ProductListManagement />
        </TabsContent>

        {/* Categories Tab */}
        <TabsContent value="categories">
          <CategoryManagement />
        </TabsContent>

        {/* Product Categories Tab */}
        <TabsContent value="product-categories">
          <ProductCategoriesManagement />
        </TabsContent>

        {/* Location Management Tab */}
        <TabsContent value="locations">
          <LocationTreatmentManager />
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
    </div>
  )
}
