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
import { Plus, Search, MapPin, Clock, DollarSign, Package, AlertCircle, CheckCircle, Globe, Settings, TrendingUp, Database, Wifi, WifiOff } from 'lucide-react'
import { TreatmentFormDialog } from "@/components/treatment-form-dialog"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { TreatmentsTable } from "@/components/treatments-table"
import { LocationSwitcher } from "@/components/location-switcher"
import { toast } from "@/hooks/use-toast"

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  treatment_categories: string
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
  address?: string
  phone?: string
  email?: string
  is_active: boolean
}

interface Category {
  id: string
  name: string
  description: string
  color: string
  icon?: string
}

export default function AdminTreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [locationsLoading, setLocationsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [activeTab, setActiveTab] = useState("treatments")
  const [dataSource, setDataSource] = useState<string>("unknown")
  const [databaseConnected, setDatabaseConnected] = useState<boolean>(false)

  // Load data with fallback handling
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setLocationsLoading(true)
      try {
        console.log("🔄 Loading data...")

        // Load locations with fallback - use API instead of direct lib call to avoid client-side env var issues
        try {
          const locationsResponse = await fetch('/api/locations')
          const locationsData = await locationsResponse.json()
          
          if (locationsData.success && locationsData.locations) {
            setLocations(locationsData.locations)
            setDatabaseConnected(locationsData.source === 'database')
            console.log(`✅ Loaded ${locationsData.locations.length} locations from ${locationsData.source}`)
          } else {
            throw new Error(locationsData.error || "Failed to load locations")
          }
        } catch (locError) {
          console.warn("⚠️ Locations API unavailable, using fallback:", locError)
          setDatabaseConnected(false)
          // Fallback locations
          const fallbackLocations: Location[] = [
            { id: "1", name: "Downtown Spa", address: "123 Main St", phone: "(555) 123-4567", email: "downtown@jsospa.com", is_active: true },
            { id: "2", name: "Wellness Center", address: "456 Oak Ave", phone: "(555) 987-6543", email: "uptown@jsospa.com", is_active: true },
            { id: "3", name: "Resort Spa", address: "789 Pine Rd", phone: "(555) 456-7890", email: "westside@jsospa.com", is_active: true },
          ]
          setLocations(fallbackLocations)
        }

        // Load treatments from API (which has its own fallback)
        try {
          const treatmentsResponse = await fetch('/api/treatments')
          const treatmentsData = await treatmentsResponse.json()
          
          if (treatmentsData.success) {
            setTreatments(treatmentsData.treatments || [])
            setDataSource(treatmentsData.source || "unknown")
            if (treatmentsData.source === 'database') {
              setDatabaseConnected(true)
            }
            console.log(`✅ Loaded ${treatmentsData.treatments?.length || 0} treatments from ${treatmentsData.source}`)
          } else {
            throw new Error(treatmentsData.error || "Failed to load treatments")
          }
        } catch (treatError) {
          console.error("❌ Failed to load treatments:", treatError)
          setTreatments([])
          setDataSource("error")
        }

        // Load treatment addons from API (which has its own fallback)
        try {
          const addonsResponse = await fetch('/api/treatment-addons')
          const addonsData = await addonsResponse.json()
          
          if (addonsData.success) {
            setAddons(addonsData.addons || [])
            console.log(`✅ Loaded ${addonsData.addons?.length || 0} addons from ${addonsData.source}`)
          } else {
            throw new Error(addonsData.error || "Failed to load addons")
          }
        } catch (addonError) {
          console.error("❌ Failed to load addons:", addonError)
          setAddons([])
        }

        // Mock categories for now
        const mockCategories: Category[] = [
          { id: "1", name: "Facial Treatments", description: "Face care and rejuvenation", color: "#3B82F6" },
          { id: "2", name: "Body Treatments", description: "Full body wellness", color: "#10B981" },
          { id: "3", name: "Massage Therapy", description: "Therapeutic massage services", color: "#8B5CF6" },
          { id: "4", name: "Wellness Packages", description: "Combined treatment packages", color: "#F59E0B" },
          { id: "5", name: "Skincare", description: "Advanced skincare treatments", color: "#EF4444" },
        ]
        setCategories(mockCategories)

        setError(null)
      } catch (err) {
        console.error("❌ Error loading data:", err)
        setError("Failed to load treatments data")
        setDatabaseConnected(false)
        setDataSource("error")
      } finally {
        setLoading(false)
        setLocationsLoading(false)
      }
    }

    loadData()
  }, [])

  // Filter treatments based on search and filters
  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = 
      selectedCategory === "all" || 
      treatment.treatment_categories === selectedCategory ||
      treatment.category?.name === selectedCategory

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
        // Refresh treatments list
        const treatmentsResponse = await fetch('/api/treatments')
        const treatmentsData = await treatmentsResponse.json()
        if (treatmentsData.success) {
          setTreatments(treatmentsData.treatments || [])
        }
        
        setIsCreateDialogOpen(false)
        
        toast({
          title: "Success",
          description: `Treatment created successfully (${result.source})`,
        })
        
        console.log("✅ Treatment created:", result.treatment?.name)
      } else {
        throw new Error(result.error || "Failed to create treatment")
      }
    } catch (error) {
      console.error("❌ Error creating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to create treatment",
        variant: "destructive",
      })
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
        // Refresh treatments list from API
        await refreshData()
        
        setEditingTreatment(null)
        
        toast({
          title: "Success",
          description: `Treatment updated successfully (${result.source})`,
        })
        
        console.log("✅ Treatment updated:", result.treatment?.name)
      } else {
        throw new Error(result.error || "Failed to update treatment")
      }
    } catch (error) {
      console.error("❌ Error updating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment",
        variant: "destructive",
      })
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
        // Refresh treatments list from API
        await refreshData()
        
        toast({
          title: "Success",
          description: `Treatment deleted successfully (${result.source})`,
        })
        
        console.log("✅ Treatment deleted")
      } else {
        throw new Error(result.error || "Failed to delete treatment")
      }
    } catch (error) {
      console.error("❌ Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const refreshData = async () => {
    try {
      console.log("🔄 Refreshing data...")
      
      const [treatmentsResponse, addonsResponse] = await Promise.all([
        fetch('/api/treatments?include_categories=true'),
        fetch('/api/treatment-addons')
      ])
      
      const [treatmentsData, addonsData] = await Promise.all([
        treatmentsResponse.json(),
        addonsResponse.json()
      ])
      
      if (treatmentsData.success) {
        setTreatments(treatmentsData.treatments || [])
        setDataSource(treatmentsData.source || "unknown")
        
        // Update categories if available
        if (treatmentsData.categories && treatmentsData.categories.length > 0) {
          setCategories(treatmentsData.categories)
        }
      }
      
      if (addonsData.success) {
        setAddons(addonsData.addons || [])
      }
      
      toast({
        title: "Data Refreshed",
        description: "Treatment data has been refreshed",
      })
      
      console.log("✅ Data refreshed")
    } catch (error) {
      console.error("❌ Error refreshing data:", error)
      toast({
        title: "Error",
        description: "Failed to refresh data",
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
          text: "Real Database Data",
          variant: "default" as const,
          color: "text-green-600"
        }
      case "mock":
        return {
          icon: <WifiOff className="h-3 w-3 text-orange-500" />,
          text: "Mock Data (DB Unavailable)",
          variant: "secondary" as const,
          color: "text-orange-600"
        }
      case "error":
        return {
          icon: <AlertCircle className="h-3 w-3 text-red-500" />,
          text: "Data Load Error",
          variant: "destructive" as const,
          color: "text-red-600"
        }
      default:
        return {
          icon: <Wifi className="h-3 w-3 text-blue-500" />,
          text: "Loading Data...",
          variant: "outline" as const,
          color: "text-blue-600"
        }
    }
  }

  const sourceInfo = getDataSourceInfo()

  if (loading || locationsLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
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
          <AlertDescription>{error}</AlertDescription>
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
          <p className="text-muted-foreground">Manage treatments, add-ons, and availability across all locations</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant={sourceInfo.variant} className="flex items-center gap-1">
              {sourceInfo.icon}
              {sourceInfo.text}
            </Badge>
            {selectedLocation !== "all" && (
              <Badge variant="outline" className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                Viewing: {selectedLocationName}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LocationSwitcher
            locations={locations}
            selectedLocation={selectedLocation}
            onLocationChange={setSelectedLocation}
            showAllOption={true}
            loading={locationsLoading}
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
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="treatments" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Treatments ({filteredTreatments.length})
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

          {/* Treatments List with Location Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Treatments
                {selectedLocation !== "all" && (
                  <Badge variant="outline" className="ml-2">
                    <MapPin className="h-3 w-3 mr-1" />
                    {selectedLocationName}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {filteredTreatments.length} treatments found
                {selectedLocation !== "all" && " for selected location"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredTreatments.map((treatment) => (
                  <div key={treatment.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-lg">{treatment.name}</h3>
                          {treatment.category && (
                            <Badge 
                              variant="secondary" 
                              style={{ backgroundColor: treatment.category.color + '20', color: treatment.category.color }}
                            >
                              {treatment.category.name}
                            </Badge>
                          )}
                          {!treatment.is_active && (
                            <Badge variant="destructive">Inactive</Badge>
                          )}
                          {treatment.consent_required && (
                            <Badge variant="outline" className="text-orange-600 border-orange-600">
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Consent Required
                            </Badge>
                          )}
                        </div>
                        
                        <p className="text-muted-foreground mb-3">{treatment.description}</p>
                        
                        <div className="flex items-center gap-4 text-sm">
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span>{treatment.duration} min</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <span>${treatment.base_price}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingTreatment(treatment)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteTreatment(treatment.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>

                    {/* Location Assignments */}
                    {treatment.location_settings && treatment.location_settings.length > 0 && (
                      <div className="border-t pt-3">
                        <h4 className="text-sm font-medium mb-2 flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          Location Assignments ({treatment.location_settings.length})
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {treatment.location_settings.map((locationSetting) => (
                            <div
                              key={locationSetting.location_id}
                              className="flex items-center gap-2 bg-muted rounded-md px-3 py-1 text-sm"
                            >
                              <div className="flex items-center gap-1">
                                <div className={`w-2 h-2 rounded-full ${
                                  locationSetting.is_available ? 'bg-green-500' : 'bg-red-500'
                                }`} />
                                <span className="font-medium">
                                  {locationSetting.location?.name || `Location ${locationSetting.location_id}`}
                                </span>
                              </div>
                              
                              {locationSetting.custom_price && locationSetting.custom_price !== treatment.base_price && (
                                <Badge variant="outline" className="text-xs">
                                  ${locationSetting.custom_price}
                                </Badge>
                              )}
                              
                              {locationSetting.price_adjustment !== 0 && (
                                <Badge variant="outline" className="text-xs">
                                  {locationSetting.price_adjustment > 0 ? '+' : ''}${locationSetting.price_adjustment}
                                </Badge>
                              )}
                              
                              {!locationSetting.is_available && (
                                <Badge variant="destructive" className="text-xs">
                                  Unavailable
                                </Badge>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* No Location Assignments */}
                    {(!treatment.location_settings || treatment.location_settings.length === 0) && (
                      <div className="border-t pt-3">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <AlertCircle className="h-4 w-4" />
                          <span>Not assigned to any locations</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {filteredTreatments.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No treatments found matching your criteria</p>
                    {selectedLocation !== "all" && (
                      <p className="text-sm mt-1">
                        Try selecting "All Locations" or choose a different location
                      </p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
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
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{categories.length}</div>
            <p className="text-xs text-muted-foreground">
              Treatment categories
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
