"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Search, MapPin, Clock, DollarSign, Package, AlertCircle, CheckCircle, Database, WifiOff, RefreshCw, Settings, TrendingUp, Palette, Tag } from 'lucide-react'
import { TreatmentFormDialog } from "@/components/treatment-form-dialog"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { TreatmentsTable } from "@/components/treatments-table"
import { LocationSwitcher } from "@/components/location-switcher"
import { CategoryManagement } from "@/components/category-management"
import { toast } from "@/hooks/use-toast"

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  treatment_categories: string
  category_id?: string
  is_active: boolean
  consent_required: boolean
  consent_text?: string
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
    icon?: string
  }
  location_settings?: {
    location_id: string
    location_name?: string
    is_available: boolean
    custom_price?: number
    price_adjustment: number
    location?: {
      id: string
      name: string
    }
  }[]
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  is_active: boolean
  consent_required?: boolean
  consent_text?: string
  created_at: string
  updated_at: string
}

interface Location {
  id: string
  name: string
  slug: string
  address?: string
  phone?: string
  email?: string
  city?: string
  state?: string
  is_active: boolean
}

interface Category {
  id: string
  name: string
  description: string
  color: string
  icon?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export default function AdminTreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [activeTab, setActiveTab] = useState("treatments")
  const [dataSource, setDataSource] = useState<string>("unknown")
  const [databaseConnected, setDatabaseConnected] = useState<boolean>(false)

  // Load all data
  useEffect(() => {
    loadAllData()
  }, [])

  const loadAllData = async () => {
    setLoading(true)
    setError(null)
    
    try {
      console.log("🔄 Loading admin treatments data...")

      // Load all data in parallel
      const [treatmentsRes, addonsRes, locationsRes, categoriesRes] = await Promise.all([
        fetch('/api/treatments').catch(e => ({ ok: false, error: e.message })),
        fetch('/api/treatment-addons').catch(e => ({ ok: false, error: e.message })),
        fetch('/api/locations').catch(e => ({ ok: false, error: e.message })),
        fetch('/api/treatment-categories').catch(e => ({ ok: false, error: e.message }))
      ])

      // Process treatments
      if (treatmentsRes.ok) {
        const treatmentsData = await treatmentsRes.json()
        if (treatmentsData.success) {
          setTreatments(treatmentsData.treatments || [])
          setDataSource(treatmentsData.source || "unknown")
          setDatabaseConnected(treatmentsData.source === 'database')
          console.log(`✅ Loaded ${treatmentsData.treatments?.length || 0} treatments from ${treatmentsData.source}`)
        }
      } else {
        console.warn("⚠️ Failed to load treatments")
        setTreatments([])
      }

      // Process addons
      if (addonsRes.ok) {
        const addonsData = await addonsRes.json()
        if (addonsData.success) {
          setAddons(addonsData.addons || [])
          console.log(`✅ Loaded ${addonsData.addons?.length || 0} addons`)
        }
      } else {
        console.warn("⚠️ Failed to load addons")
        setAddons([])
      }

      // Process locations
      if (locationsRes.ok) {
        const locationsData = await locationsRes.json()
        if (locationsData.success) {
          setLocations(locationsData.locations || [])
          console.log(`✅ Loaded ${locationsData.locations?.length || 0} locations`)
        }
      } else {
        console.warn("⚠️ Failed to load locations")
        // Fallback locations
        setLocations([
          { id: "1", name: "Downtown Spa", slug: "downtown", city: "Downtown", state: "CA", is_active: true },
          { id: "2", name: "Wellness Center", slug: "wellness", city: "Uptown", state: "CA", is_active: true },
          { id: "3", name: "Resort Spa", slug: "resort", city: "Westside", state: "CA", is_active: true },
        ])
      }

      // Process categories
      if (categoriesRes.ok) {
        const categoriesData = await categoriesRes.json()
        if (categoriesData.success) {
          setCategories(categoriesData.categories || [])
          console.log(`✅ Loaded ${categoriesData.categories?.length || 0} categories`)
        }
      } else {
        console.warn("⚠️ Failed to load categories")
        // Fallback categories
        setCategories([
          { id: "ba6386bf-fb1b-49e1-8045-d2428090ad64", name: "Facial Treatments", description: "Face care and rejuvenation", color: "#3B82F6", is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
          { id: "c7d4e8f2-3a1b-4c5d-9e8f-1a2b3c4d5e6f", name: "Body Treatments", description: "Full body wellness", color: "#10B981", is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
          { id: "b3fbfe7c-0982-4a9e-b4e8-81c44bd4eeb3", name: "Massage Therapy", description: "Therapeutic massage services", color: "#8B5CF6", is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
          { id: "d8e9f1a2-4b5c-6d7e-8f9a-2b3c4d5e6f7a", name: "Wellness Packages", description: "Combined treatment packages", color: "#F59E0B", is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
          { id: "e9f1a2b3-5c6d-7e8f-9a1b-3c4d5e6f7a8b", name: "Skincare", description: "Advanced skincare treatments", color: "#EF4444", is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        ])
      }

    } catch (err) {
      console.error("❌ Error loading admin treatments data:", err)
      setError("Failed to load treatments data")
      setDatabaseConnected(false)
      setDataSource("error")
    } finally {
      setLoading(false)
    }
  }

  // Filter treatments based on search and filters
  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (treatment.description || "").toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = 
      selectedCategory === "all" || 
      treatment.treatment_categories === selectedCategory ||
      treatment.category_id === selectedCategory ||
      treatment.category?.id === selectedCategory

    const matchesLocation =
      selectedLocation === "all" ||
      (treatment.location_settings || []).some((ls) => ls.location_id === selectedLocation && ls.is_available)

    return matchesSearch && matchesCategory && matchesLocation
  })

  const handleCreateTreatment = async (treatmentData: any) => {
    try {
      console.log("🔄 Creating treatment...")
      
      const response = await fetch('/api/treatments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(treatmentData),
      })

      const result = await response.json()
      
      if (result.success) {
        await loadAllData() // Refresh all data
        setIsCreateDialogOpen(false)
        
        toast({
          title: "Success",
          description: `Treatment "${treatmentData.name}" created successfully`,
        })
        
        console.log("✅ Treatment created:", result.treatment?.name)
      } else {
        throw new Error(result.error || "Failed to create treatment")
      }
    } catch (error) {
      console.error("❌ Error creating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to create treatment. Please try again.",
        variant: "destructive",
      })
      throw error // Re-throw to prevent dialog from closing
    }
  }

  const handleEditTreatment = async (treatmentData: any) => {
    if (!editingTreatment) return
    
    try {
      console.log("🔄 Updating treatment...")
      
      const response = await fetch('/api/treatments', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: editingTreatment.id,
          ...treatmentData,
        }),
      })

      const result = await response.json()
      
      if (result.success) {
        await loadAllData() // Refresh all data
        setEditingTreatment(null)
        
        toast({
          title: "Success",
          description: `Treatment "${treatmentData.name}" updated successfully`,
        })
        
        console.log("✅ Treatment updated:", result.treatment?.name)
      } else {
        throw new Error(result.error || "Failed to update treatment")
      }
    } catch (error) {
      console.error("❌ Error updating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment. Please try again.",
        variant: "destructive",
      })
      throw error // Re-throw to prevent dialog from closing
    }
  }

  const handleDeleteTreatment = async (treatmentId: string) => {
    try {
      console.log("🔄 Deleting treatment...")
      
      const response = await fetch(`/api/treatments?id=${treatmentId}`, {
        method: 'DELETE',
      })

      const result = await response.json()
      
      if (result.success) {
        await loadAllData() // Refresh all data
        
        toast({
          title: "Success",
          description: "Treatment deleted successfully",
        })
        
        console.log("✅ Treatment deleted")
      } else {
        throw new Error(result.error || "Failed to delete treatment")
      }
    } catch (error) {
      console.error("❌ Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Get statistics based on selected location
  const getLocationStats = () => {
    if (selectedLocation === "all") {
      const activeTreatments = treatments.filter((t) => t.is_active)
      return {
        totalTreatments: activeTreatments.length,
        avgDuration: activeTreatments.length > 0
          ? Math.round(activeTreatments.reduce((acc, t) => acc + t.duration, 0) / activeTreatments.length)
          : 0,
        avgPrice: activeTreatments.length > 0
          ? Math.round(activeTreatments.reduce((acc, t) => acc + t.base_price, 0) / activeTreatments.length)
          : 0,
        consentRequired: activeTreatments.filter(t => t.consent_required).length,
      }
    } else {
      const locationTreatments = treatments.filter(
        (t) =>
          t.is_active &&
          (t.location_settings || []).some((ls) => ls.location_id === selectedLocation && ls.is_available)
      )
      return {
        totalTreatments: locationTreatments.length,
        avgDuration: locationTreatments.length > 0
          ? Math.round(locationTreatments.reduce((acc, t) => acc + t.duration, 0) / locationTreatments.length)
          : 0,
        avgPrice: locationTreatments.length > 0
          ? Math.round(
              locationTreatments.reduce((acc, t) => {
                const locationSetting = (t.location_settings || []).find((ls) => ls.location_id === selectedLocation)
                const price = locationSetting?.custom_price || t.base_price
                return acc + price
              }, 0) / locationTreatments.length
            )
          : 0,
        consentRequired: locationTreatments.filter(t => t.consent_required).length,
      }
    }
  }

  const stats = getLocationStats()
  const selectedLocationName =
    selectedLocation === "all"
      ? "All Locations"
      : locations.find((l) => l.id === selectedLocation)?.name || "Unknown Location"

  // Get data source display info
  const getDataSourceInfo = () => {
    switch (dataSource) {
      case "database":
        return {
          icon: <Database className="h-3 w-3 text-green-500" />,
          text: "Live Database",
          variant: "default" as const,
          color: "text-green-600"
        }
      case "mock":
        return {
          icon: <WifiOff className="h-3 w-3 text-orange-500" />,
          text: "Fallback Data",
          variant: "secondary" as const,
          color: "text-orange-600"
        }
      case "error":
        return {
          icon: <AlertCircle className="h-3 w-3 text-red-500" />,
          text: "Connection Error",
          variant: "destructive" as const,
          color: "text-red-600"
        }
      default:
        return {
          icon: <RefreshCw className="h-3 w-3 text-blue-500 animate-spin" />,
          text: "Loading...",
          variant: "outline" as const,
          color: "text-blue-600"
        }
    }
  }

  const sourceInfo = getDataSourceInfo()

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error}
            <Button 
              variant="outline" 
              size="sm" 
              className="ml-4"
              onClick={loadAllData}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Treatment Management</h1>
          <p className="text-muted-foreground">Manage treatments, categories, add-ons, and availability across all locations</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant={sourceInfo.variant} className="flex items-center gap-1">
              {sourceInfo.icon}
              {sourceInfo.text}
            </Badge>
            {selectedLocation !== "all" && (
              <Badge variant="outline" className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {selectedLocationName}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={loadAllData}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <LocationSwitcher
            locations={locations}
            selectedLocation={selectedLocation}
            onLocationChange={setSelectedLocation}
            showAllOption={true}
            loading={false}
          />
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Treatment
          </Button>
        </div>
      </div>

      {/* Connection Status Alert */}
      {!databaseConnected && (
        <Alert>
          <WifiOff className="h-4 w-4" />
          <AlertDescription>
            Database connection unavailable. Using fallback data. Some features may be limited.
          </AlertDescription>
        </Alert>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {selectedLocation === "all" ? "Total Treatments" : "Available Treatments"}
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTreatments}</div>
            <p className="text-xs text-muted-foreground">
              {selectedLocation === "all"
                ? `${treatments.filter((t) => !t.is_active).length} inactive`
                : `at ${selectedLocationName}`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Treatment Add-ons</CardTitle>
            <Plus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{addons.filter((a) => a.is_active).length}</div>
            <p className="text-xs text-muted-foreground">Available add-ons</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgDuration} min</div>
            <p className="text-xs text-muted-foreground">
              {selectedLocation === "all" ? "All treatments" : selectedLocationName}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.avgPrice}</div>
            <p className="text-xs text-muted-foreground">
              {selectedLocation === "all" ? "Base pricing" : "Location pricing"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="treatments" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Treatments ({filteredTreatments.length})
          </TabsTrigger>
          <TabsTrigger value="categories" className="flex items-center gap-2">
            <Tag className="h-4 w-4" />
            Categories ({categories.filter(c => c.is_active).length})
          </TabsTrigger>
          <TabsTrigger value="addons" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Add-ons ({addons.filter(a => a.is_active).length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Search className="h-5 w-5" />
                Filters & Search
              </CardTitle>
              <CardDescription>
                Filter treatments by location, category, or search by name and description
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search treatments..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: category.color }}
                          />
                          {category.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Treatments Table */}
          <TreatmentsTable
            treatments={filteredTreatments}
            onEdit={setEditingTreatment}
            onDelete={handleDeleteTreatment}
            addons={addons}
            onRefresh={loadAllData}
          />
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <CategoryManagement 
            categories={categories} 
            onCategoriesChange={setCategories}
            onRefresh={loadAllData}
          />
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          <TreatmentAddonManager 
            addons={addons} 
            onAddonsChange={setAddons} 
          />
        </TabsContent>
      </Tabs>

      {/* Additional Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Consent Required</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.consentRequired}</div>
            <p className="text-xs text-muted-foreground">
              Treatments requiring consent
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
            <Palette className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{categories.filter(c => c.is_active).length}</div>
            <p className="text-xs text-muted-foreground">
              Active treatment categories
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Locations</CardTitle>
            <MapPin className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{locations.length}</div>
            <p className="text-xs text-muted-foreground">
              Active locations
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <TreatmentFormDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSubmit={handleCreateTreatment}
        locations={locations}
        categories={categories}
      />

      {editingTreatment && (
        <TreatmentFormDialog
          open={!!editingTreatment}
          onOpenChange={(open) => !open && setEditingTreatment(null)}
          onSubmit={handleEditTreatment}
          treatment={editingTreatment}
          locations={locations}
          categories={categories}
        />
      )}
    </div>
  )
}
