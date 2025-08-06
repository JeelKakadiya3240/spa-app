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
import { Plus, Search, MapPin, Clock, DollarSign, Package, AlertCircle, CheckCircle, Globe, Settings, TrendingUp, Users, Calendar } from 'lucide-react'
import { TreatmentFormDialog } from "@/components/treatment-form-dialog"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { TreatmentsTable } from "@/components/treatments-table"
import { LocationSwitcher } from "@/components/location-switcher"
import { toast } from "@/hooks/use-toast"
import { getAllActiveLocations } from "@/lib/locations"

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
    location_name: string
    custom_price?: number
    is_available: boolean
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
  city?: string
  state?: string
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

  // Load locations from database
  useEffect(() => {
    const loadLocations = async () => {
      setLocationsLoading(true)
      try {
        const result = await getAllActiveLocations()
        if (result.success && result.locations) {
          console.log("Loaded real locations:", result.locations)
          setLocations(result.locations)
        } else {
          console.error("Failed to load locations:", result.error)
          // Fallback to mock data if API fails
          const mockLocations: Location[] = [
            { id: "1", name: "Downtown Spa", slug: "downtown", city: "Downtown", state: "CA" },
            { id: "2", name: "Wellness Center", slug: "wellness", city: "Midtown", state: "CA" },
            { id: "3", name: "Resort Spa", slug: "resort", city: "Resort", state: "CA" },
            { id: "4", name: "Beach Club Spa", slug: "beach", city: "Coastal", state: "CA" },
          ]
          setLocations(mockLocations)
        }
      } catch (error) {
        console.error("Error loading locations:", error)
        // Fallback to mock data
        const mockLocations: Location[] = [
          { id: "1", name: "Downtown Spa", slug: "downtown", city: "Downtown", state: "CA" },
          { id: "2", name: "Wellness Center", slug: "wellness", city: "Midtown", state: "CA" },
          { id: "3", name: "Resort Spa", slug: "resort", city: "Resort", state: "CA" },
          { id: "4", name: "Beach Club Spa", slug: "beach", city: "Coastal", state: "CA" },
        ]
        setLocations(mockLocations)
      } finally {
        setLocationsLoading(false)
      }
    }

    loadLocations()
  }, [])

  // Load other data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      try {
        // Simulate API delay for v0 viewer
        await new Promise((resolve) => setTimeout(resolve, 1000))

        // Mock categories
        const mockCategories: Category[] = [
          { id: "1", name: "Facial Treatments", description: "Face care and rejuvenation", color: "#3B82F6" },
          { id: "2", name: "Body Treatments", description: "Full body wellness", color: "#10B981" },
          { id: "3", name: "Massage Therapy", description: "Therapeutic massage services", color: "#8B5CF6" },
          { id: "4", name: "Wellness Packages", description: "Combined treatment packages", color: "#F59E0B" },
          { id: "5", name: "Skincare", description: "Advanced skincare treatments", color: "#EF4444" },
        ]

        // Mock treatments
        const mockTreatments: Treatment[] = [
          {
            id: "1",
            name: "Deep Cleansing Facial",
            description: "A thorough facial treatment that cleanses and purifies the skin, removing impurities and dead skin cells",
            duration: 60,
            base_price: 120,
            treatment_categories: "1",
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            category: { id: "1", name: "Facial Treatments", color: "#3B82F6" },
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", custom_price: 130, is_available: true },
              { location_id: "2", location_name: "Wellness Center", is_available: true },
              { location_id: "3", location_name: "Resort Spa", custom_price: 150, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", custom_price: 140, is_available: true },
            ],
          },
          {
            id: "2",
            name: "Swedish Massage",
            description: "Relaxing full-body massage using traditional Swedish techniques to reduce stress and muscle tension",
            duration: 90,
            base_price: 180,
            treatment_categories: "3",
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            category: { id: "3", name: "Massage Therapy", color: "#8B5CF6" },
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", is_available: true },
              { location_id: "2", location_name: "Wellness Center", custom_price: 170, is_available: true },
              { location_id: "3", location_name: "Resort Spa", custom_price: 200, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", is_available: false },
            ],
          },
          {
            id: "3",
            name: "Hot Stone Therapy",
            description: "Therapeutic massage using heated stones to relax muscles and improve circulation",
            duration: 75,
            base_price: 200,
            treatment_categories: "3",
            is_active: true,
            consent_required: true,
            consent_text: "Hot stone therapy may cause burns if stones are too hot. Please inform your therapist of any sensitivity to heat or circulation issues.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            category: { id: "3", name: "Massage Therapy", color: "#8B5CF6" },
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", is_available: false },
              { location_id: "2", location_name: "Wellness Center", is_available: true },
              { location_id: "3", location_name: "Resort Spa", custom_price: 220, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", custom_price: 210, is_available: true },
            ],
          },
          {
            id: "4",
            name: "Body Wrap Treatment",
            description: "Detoxifying body wrap with natural ingredients to improve skin texture and hydration",
            duration: 45,
            base_price: 95,
            treatment_categories: "2",
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            category: { id: "2", name: "Body Treatments", color: "#10B981" },
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", custom_price: 100, is_available: true },
              { location_id: "2", location_name: "Wellness Center", is_available: true },
              { location_id: "3", location_name: "Resort Spa", is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", custom_price: 105, is_available: true },
            ],
          },
          {
            id: "5",
            name: "Couples Massage Package",
            description: "Romantic massage experience for two people in a private suite with champagne service",
            duration: 120,
            base_price: 350,
            treatment_categories: "4",
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            category: { id: "4", name: "Wellness Packages", color: "#F59E0B" },
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", is_available: false },
              { location_id: "2", location_name: "Wellness Center", custom_price: 320, is_available: true },
              { location_id: "3", location_name: "Resort Spa", custom_price: 380, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", custom_price: 360, is_available: true },
            ],
          },
          {
            id: "6",
            name: "Aromatherapy Massage",
            description: "Relaxing massage with essential oils tailored to your mood and wellness needs",
            duration: 60,
            base_price: 160,
            treatment_categories: "3",
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            category: { id: "3", name: "Massage Therapy", color: "#8B5CF6" },
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", is_available: true },
              { location_id: "2", location_name: "Wellness Center", is_available: true },
              { location_id: "3", location_name: "Resort Spa", custom_price: 175, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", is_available: false },
            ],
          },
          {
            id: "7",
            name: "Anti-Aging Facial",
            description: "Advanced facial treatment targeting fine lines, wrinkles, and age spots with peptide therapy",
            duration: 90,
            base_price: 220,
            treatment_categories: "5",
            is_active: true,
            consent_required: true,
            consent_text: "This treatment uses active ingredients that may cause sensitivity. Please inform us of any allergies or skin conditions.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            category: { id: "5", name: "Skincare", color: "#EF4444" },
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", custom_price: 240, is_available: true },
              { location_id: "2", location_name: "Wellness Center", is_available: false },
              { location_id: "3", location_name: "Resort Spa", custom_price: 260, is_available: true },
              { location_id: "4", location_name: "Beach Club Spa", custom_price: 250, is_available: true },
            ],
          },
          {
            id: "8",
            name: "Prenatal Massage",
            description: "Gentle massage designed specifically for expecting mothers to relieve pregnancy discomfort",
            duration: 60,
            base_price: 140,
            treatment_categories: "3",
            is_active: true,
            consent_required: true,
            consent_text: "This service is designed for pregnant clients after the first trimester. Please confirm your pregnancy stage and any complications with your healthcare provider.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            category: { id: "3", name: "Massage Therapy", color: "#8B5CF6" },
            location_settings: [
              { location_id: "1", location_name: "Downtown Spa", is_available: true },
              { location_id: "2", location_name: "Wellness Center", custom_price: 130, is_available: true },
              { location_id: "3", location_name: "Resort Spa", is_available: false },
              { location_id: "4", location_name: "Beach Club Spa", is_available: true },
            ],
          },
        ]

        // Mock addons - load from API in real implementation
        const mockAddons: TreatmentAddon[] = [
          {
            id: "1",
            name: "Aromatherapy Enhancement",
            description: "Add essential oils to enhance relaxation and therapeutic benefits",
            base_price: 25,
            duration: 0,
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "2",
            name: "Hot Towel Service",
            description: "Warm towel treatment for ultimate relaxation and muscle relief",
            base_price: 15,
            duration: 5,
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "3",
            name: "Scalp Massage Add-on",
            description: "Relaxing scalp massage to reduce tension and promote circulation",
            base_price: 30,
            duration: 15,
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "4",
            name: "Hot Stone Enhancement",
            description: "Add heated stones to any massage for deeper muscle relaxation",
            base_price: 45,
            duration: 0,
            is_active: true,
            consent_required: true,
            consent_text: "Hot stone therapy may cause burns if stones are too hot. Please inform your therapist of any sensitivity to heat.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "5",
            name: "CBD Oil Enhancement",
            description: "Premium CBD-infused oils for enhanced relaxation and pain relief",
            base_price: 50,
            duration: 0,
            is_active: false,
            consent_required: true,
            consent_text: "CBD products may interact with certain medications. Please consult with your healthcare provider if you have concerns.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "6",
            name: "Paraffin Hand Treatment",
            description: "Moisturizing paraffin treatment for soft, smooth hands",
            base_price: 20,
            duration: 10,
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "7",
            name: "Reflexology Add-on",
            description: "Therapeutic foot massage targeting pressure points",
            base_price: 35,
            duration: 20,
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "8",
            name: "Cupping Therapy",
            description: "Traditional cupping therapy for muscle tension relief",
            base_price: 40,
            duration: 15,
            is_active: true,
            consent_required: true,
            consent_text: "Cupping may leave temporary marks on the skin. Please inform us if you have any skin conditions or are taking blood thinners.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "9",
            name: "Himalayan Salt Scrub",
            description: "Exfoliating body scrub with mineral-rich Himalayan salt",
            base_price: 30,
            duration: 10,
            is_active: true,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "10",
            name: "Collagen Eye Treatment",
            description: "Anti-aging eye treatment with collagen patches",
            base_price: 25,
            duration: 0,
            is_active: false,
            consent_required: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ]

        setCategories(mockCategories)
        setTreatments(mockTreatments)
        setAddons(mockAddons)
        console.log("Setting addons data:", mockAddons)
        setError(null)
      } catch (err) {
        console.error("Error loading data:", err)
        setError("Failed to load treatments data")
      } finally {
        setLoading(false)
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
      // Mock creation
      const newTreatment: Treatment = {
        id: Date.now().toString(),
        ...treatmentData,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        category: categories.find(c => c.id === treatmentData.treatment_categories || c.name === treatmentData.category),
      }

      setTreatments((prev) => [...prev, newTreatment])
      setIsCreateDialogOpen(false)
      
      toast({
        title: "Success",
        description: "Treatment created successfully",
      })
    } catch (error) {
      console.error("Error creating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to create treatment",
        variant: "destructive",
      })
    }
  }

  const handleEditTreatment = async (treatmentData: any) => {
    try {
      // Mock update
      setTreatments((prev) => 
        prev.map((t) => 
          t.id === editingTreatment?.id 
            ? { 
                ...t, 
                ...treatmentData, 
                updated_at: new Date().toISOString(),
                category: categories.find(c => c.id === treatmentData.treatment_categories || c.name === treatmentData.category),
              } 
            : t
        )
      )
      setEditingTreatment(null)
      
      toast({
        title: "Success",
        description: "Treatment updated successfully",
      })
    } catch (error) {
      console.error("Error updating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment",
        variant: "destructive",
      })
    }
  }

  const handleDeleteTreatment = async (treatmentId: string) => {
    try {
      // Mock deletion (soft delete)
      setTreatments((prev) => 
        prev.map((t) => 
          t.id === treatmentId 
            ? { ...t, is_active: false, updated_at: new Date().toISOString() } 
            : t
        )
      )
      
      toast({
        title: "Success",
        description: "Treatment deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const refreshData = async () => {
    // In real implementation, this would refetch data from API
    toast({
      title: "Data Refreshed",
      description: "Treatment data has been refreshed",
    })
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
          {selectedLocation !== "all" && (
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline" className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                Viewing: {selectedLocationName}
              </Badge>
            </div>
          )}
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

          {/* Treatments Table */}
          <TreatmentsTable
            treatments={filteredTreatments}
            onEdit={setEditingTreatment}
            onDelete={handleDeleteTreatment}
            addons={addons}
            onRefresh={refreshData}
          />
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          <TreatmentAddonManager 
            addons={addons} 
            onAddonsChange={(newAddons) => {
              console.log("Addons changed:", newAddons)
              setAddons(newAddons)
            }} 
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
