"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Copy,
  Activity,
  CheckCircle,
  DollarSign,
  Clock,
  Package,
  ShoppingCart,
  FolderOpen,
  MapPin,
  TestTube,
} from "lucide-react"
import { createClient } from "@/lib/supabase"
import { DashboardLayout } from "@/components/dashboard-layout"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration_minutes: number
  is_active: boolean
  category_id: string
  category?: {
    name: string
    color: string
  }
}

interface Category {
  id: string
  name: string
  color: string
}

interface TreatmentStats {
  total: number
  active: number
  inactive: number
  averagePrice: number
  averageDuration: number
}

const tabOptions = [
  { id: "treatments", label: "Treatments", icon: Package },
  { id: "add-ons", label: "Add-ons", icon: Plus },
  { id: "packages", label: "Packages", icon: Package },
  { id: "products", label: "Products", icon: ShoppingCart },
  { id: "categories", label: "Categories", icon: FolderOpen },
  { id: "product-categories", label: "Product Categories", icon: FolderOpen },
  { id: "location-management", label: "Location Management", icon: MapPin },
  { id: "test-treatments", label: "Test Treatments", icon: TestTube },
  { id: "test-locations", label: "Test Locations", icon: TestTube },
]

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [stats, setStats] = useState<TreatmentStats>({
    total: 0,
    active: 0,
    inactive: 0,
    averagePrice: 0,
    averageDuration: 0,
  })
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [activeTab, setActiveTab] = useState("treatments")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchTreatments()
    fetchCategories()
  }, [])

  const fetchTreatments = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const supabase = createClient()

      console.log("Fetching treatments...")

      const { data, error } = await supabase
        .from("treatments")
        .select(`
          id,
          name,
          description,
          base_price,
          duration_minutes,
          is_active,
          category_id,
          treatment_categories!inner(
            name,
            color
          )
        `)
        .order("name")

      if (error) {
        console.error("Error fetching treatments:", error)
        setError(`Failed to fetch treatments: ${error.message}`)
        return
      }

      console.log("Raw treatments data:", data)

      // Transform the data to match our interface
      const transformedTreatments: Treatment[] = (data || []).map((treatment) => ({
        id: treatment.id,
        name: treatment.name,
        description: treatment.description,
        base_price: treatment.base_price,
        duration_minutes: treatment.duration_minutes,
        is_active: treatment.is_active,
        category_id: treatment.category_id,
        category: treatment.treatment_categories
          ? {
              name: treatment.treatment_categories.name,
              color: treatment.treatment_categories.color,
            }
          : undefined,
      }))

      console.log("Transformed treatments:", transformedTreatments)
      setTreatments(transformedTreatments)

      // Calculate stats
      const totalTreatments = transformedTreatments.length
      const activeTreatments = transformedTreatments.filter((t) => t.is_active).length
      const inactiveTreatments = totalTreatments - activeTreatments
      const averagePrice =
        totalTreatments > 0
          ? transformedTreatments.reduce((sum, t) => sum + (t.base_price || 0), 0) / totalTreatments
          : 0
      const averageDuration =
        totalTreatments > 0
          ? transformedTreatments.reduce((sum, t) => sum + (t.duration_minutes || 0), 0) / totalTreatments
          : 0

      setStats({
        total: totalTreatments,
        active: activeTreatments,
        inactive: inactiveTreatments,
        averagePrice,
        averageDuration,
      })
    } catch (err) {
      console.error("Unexpected error:", err)
      setError("An unexpected error occurred while fetching treatments")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const supabase = createClient()

      const { data, error } = await supabase.from("treatment_categories").select("*").order("name")

      if (error) {
        console.error("Error fetching categories:", error)
        return
      }

      setCategories(data || [])
    } catch (err) {
      console.error("Error fetching categories:", err)
    }
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || treatment.category_id === selectedCategory
    return matchesSearch && matchesCategory
  })

  const renderTreatmentCard = (treatment: Treatment) => (
    <Card key={treatment.id} className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">{treatment.name}</CardTitle>
            <CardDescription className="text-sm">{treatment.description || "No description available"}</CardDescription>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-background border-border">
              <DropdownMenuItem className="text-foreground hover:bg-accent hover:text-accent-foreground">
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem className="text-foreground hover:bg-accent hover:text-accent-foreground">
                <Copy className="mr-2 h-4 w-4" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive hover:bg-destructive hover:text-destructive-foreground">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="text-sm">
              <span className="font-semibold">${treatment.base_price}</span>
            </div>
            <div className="text-sm text-muted-foreground">{treatment.duration_minutes} min</div>
            {treatment.category && (
              <Badge
                variant="secondary"
                className="text-xs"
                style={{
                  backgroundColor: `${treatment.category.color}20`,
                  color: treatment.category.color,
                  borderColor: `${treatment.category.color}40`,
                }}
              >
                {treatment.category.name}
              </Badge>
            )}
          </div>
          <Badge variant={treatment.is_active ? "default" : "secondary"}>
            {treatment.is_active ? "Active" : "Inactive"}
          </Badge>
        </div>
      </CardContent>
    </Card>
  )

  const renderTabContent = () => {
    switch (activeTab) {
      case "treatments":
        return (
          <div className="space-y-6">
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search treatments and add-ons..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full sm:w-[200px] bg-background border-border text-foreground">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent className="bg-background border-border">
                  <SelectItem value="all" className="text-foreground hover:bg-accent hover:text-accent-foreground">
                    All Categories
                  </SelectItem>
                  {categories.map((category) => (
                    <SelectItem
                      key={category.id}
                      value={category.id}
                      className="text-foreground hover:bg-accent hover:text-accent-foreground"
                    >
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Treatment Cards */}
            {isLoading ? (
              <div className="text-center py-8">
                <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
                <p className="mt-2 text-muted-foreground">Loading treatments...</p>
              </div>
            ) : error ? (
              <div className="text-center py-8">
                <p className="text-destructive">{error}</p>
                <Button onClick={fetchTreatments} className="mt-4">
                  Try Again
                </Button>
              </div>
            ) : filteredTreatments.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No treatments found matching your criteria.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredTreatments.map(renderTreatmentCard)}
              </div>
            )}
          </div>
        )
      default:
        return (
          <div className="text-center py-8">
            <p className="text-muted-foreground">Content for {activeTab} coming soon...</p>
          </div>
        )
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Treatments & Services</h1>
            <p className="text-muted-foreground">Manage your spa treatments, services, and packages</p>
          </div>
          <Button className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add Treatment
          </Button>
        </div>

        {/* Mobile Tab Selector */}
        <div className="block lg:hidden">
          <Select value={activeTab} onValueChange={setActiveTab}>
            <SelectTrigger className="w-full bg-background border-border text-foreground">
              <div className="flex items-center gap-2">
                {(() => {
                  const currentTab = tabOptions.find((tab) => tab.id === activeTab)
                  const Icon = currentTab?.icon || Package
                  return (
                    <>
                      <Icon className="h-4 w-4" />
                      <span>{currentTab?.label || "Select Tab"}</span>
                    </>
                  )
                })()}
              </div>
            </SelectTrigger>
            <SelectContent className="bg-background border-border" position="popper" sideOffset={4}>
              {tabOptions.map((tab) => {
                const Icon = tab.icon
                return (
                  <SelectItem
                    key={tab.id}
                    value={tab.id}
                    className="text-foreground hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </div>
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>

        {/* Desktop Tabs */}
        <div className="hidden lg:block">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-9 bg-muted">
              {tabOptions.map((tab) => {
                const Icon = tab.icon
                return (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    className="flex items-center gap-2 text-xs xl:text-sm data-[state=active]:bg-background data-[state=active]:text-foreground"
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden xl:inline">{tab.label}</span>
                  </TabsTrigger>
                )
              })}
            </TabsList>
          </Tabs>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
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
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.active}</div>
              <p className="text-xs text-muted-foreground">Currently available</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Price</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${Math.round(stats.averagePrice)}</div>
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
        </div>

        {/* Tab Content */}
        {renderTabContent()}
      </div>
    </DashboardLayout>
  )
}
