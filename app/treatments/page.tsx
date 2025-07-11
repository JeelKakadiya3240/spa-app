"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  Package,
  ShoppingCart,
  FolderOpen,
  Sparkles,
} from "lucide-react"
import { createClient } from "@/lib/supabase"

interface Treatment {
  id: string
  name: string
  description: string | null
  duration: number
  base_price: number
  category_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  treatment_categories?: {
    name: string
    color: string
  }
}

interface TreatmentCategory {
  id: string
  name: string
  color: string
  is_active: boolean
}

const navigationOptions = [
  { value: "treatments", label: "Treatments", icon: Package },
  { value: "add-ons", label: "Add-ons", icon: Sparkles },
  { value: "packages", label: "Packages", icon: Package },
  { value: "products", label: "Products", icon: ShoppingCart },
  { value: "categories", label: "Treatment Categories", icon: FolderOpen },
  { value: "product-categories", label: "Product Categories", icon: FolderOpen },
]

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [activeSection, setActiveSection] = useState("treatments")
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (activeSection === "treatments") {
      fetchTreatments()
      fetchCategories()
    }
  }, [activeSection])

  const fetchTreatments = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from("treatments")
        .select(`
          *,
          treatment_categories (
            name,
            color
          )
        `)
        .eq("is_active", true)
        .order("name")

      if (error) throw error
      setTreatments(data || [])
    } catch (error) {
      console.error("Failed to fetch treatments:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from("treatment_categories")
        .select("*")
        .eq("is_active", true)
        .order("name")

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error("Failed to fetch categories:", error)
    }
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || treatment.category_id === selectedCategory
    return matchesSearch && matchesCategory
  })

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
    }
    return `${mins}m`
  }

  const renderSectionContent = () => {
    switch (activeSection) {
      case "treatments":
        return renderTreatmentsContent()
      case "add-ons":
        return (
          <Card>
            <CardContent className="p-8 text-center">
              <Sparkles className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">Add-ons Coming Soon</h3>
              <p className="text-muted-foreground">Manage treatment add-ons and enhancements</p>
            </CardContent>
          </Card>
        )
      case "packages":
        return (
          <Card>
            <CardContent className="p-8 text-center">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">Packages Coming Soon</h3>
              <p className="text-muted-foreground">Create and manage treatment packages</p>
            </CardContent>
          </Card>
        )
      case "products":
        return (
          <Card>
            <CardContent className="p-8 text-center">
              <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">Products Coming Soon</h3>
              <p className="text-muted-foreground">Manage retail products and inventory</p>
            </CardContent>
          </Card>
        )
      case "categories":
        return (
          <Card>
            <CardContent className="p-8 text-center">
              <FolderOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">Treatment Categories Coming Soon</h3>
              <p className="text-muted-foreground">Organize treatments into categories</p>
            </CardContent>
          </Card>
        )
      case "product-categories":
        return (
          <Card>
            <CardContent className="p-8 text-center">
              <FolderOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">Product Categories Coming Soon</h3>
              <p className="text-muted-foreground">Organize products into categories</p>
            </CardContent>
          </Card>
        )
      default:
        return renderTreatmentsContent()
    }
  }

  const renderTreatmentsContent = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
            <p className="text-muted-foreground">Loading treatments...</p>
          </div>
        </div>
      )
    }

    return (
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{treatments.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{categories.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Duration</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {treatments.length > 0
                  ? formatDuration(Math.round(treatments.reduce((sum, t) => sum + t.duration, 0) / treatments.length))
                  : "0m"}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Price</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {treatments.length > 0
                  ? formatPrice(treatments.reduce((sum, t) => sum + t.base_price, 0) / treatments.length)
                  : "$0"}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Treatments</CardTitle>
            <CardDescription>A list of all treatments and services offered</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search treatments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full sm:w-auto justify-between bg-transparent">
                    <span>
                      Category:{" "}
                      {selectedCategory === "all" ? "All" : categories.find((c) => c.id === selectedCategory)?.name}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 bg-popover border text-popover-foreground shadow-md"
                  sideOffset={4}
                >
                  <DropdownMenuLabel>Filter by Category</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setSelectedCategory("all")} className="cursor-pointer">
                    All Categories
                  </DropdownMenuItem>
                  {categories.map((category) => (
                    <DropdownMenuItem
                      key={category.id}
                      onClick={() => setSelectedCategory(category.id)}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full" style={{ backgroundColor: category.color }} />
                        {category.name}
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardContent>
        </Card>

        {/* Treatments Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTreatments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="text-muted-foreground">
                        {searchTerm || selectedCategory !== "all"
                          ? "No treatments found matching your filters"
                          : "No treatments found"}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTreatments.map((treatment) => (
                    <TableRow key={treatment.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{treatment.name}</div>
                          {treatment.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">{treatment.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {treatment.treatment_categories && (
                          <Badge
                            variant="secondary"
                            className="text-xs"
                            style={{
                              backgroundColor: `${treatment.treatment_categories.color}20`,
                              color: treatment.treatment_categories.color,
                              borderColor: `${treatment.treatment_categories.color}40`,
                            }}
                          >
                            {treatment.treatment_categories.name}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{formatDuration(treatment.duration)}</TableCell>
                      <TableCell>{formatPrice(treatment.base_price)}</TableCell>
                      <TableCell>
                        <Badge variant={treatment.is_active ? "default" : "secondary"}>
                          {treatment.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                            sideOffset={4}
                          >
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem className="cursor-pointer">
                              <Eye className="mr-2 h-4 w-4" />
                              View details
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer">
                              <Edit className="mr-2 h-4 w-4" />
                              Edit treatment
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive cursor-pointer">
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete treatment
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const currentSection = navigationOptions.find((option) => option.value === activeSection)

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Products & Services</h1>
            <p className="text-muted-foreground">Manage your treatments, services, products, and categories</p>
          </div>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add {currentSection?.label.slice(0, -1) || "Item"}
          </Button>
        </div>

        {/* Navigation Selector */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-muted-foreground">View:</span>
              <Select value={activeSection} onValueChange={setActiveSection}>
                <SelectTrigger className="w-full sm:w-[250px]">
                  <SelectValue>
                    <div className="flex items-center gap-2">
                      {currentSection && (
                        <>
                          <currentSection.icon className="h-4 w-4" />
                          <span>{currentSection.label}</span>
                        </>
                      )}
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {navigationOptions.map((option) => {
                    const Icon = option.icon
                    return (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4" />
                          <span>{option.label}</span>
                        </div>
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Section Content */}
        {renderSectionContent()}
      </div>
    </DashboardLayout>
  )
}
