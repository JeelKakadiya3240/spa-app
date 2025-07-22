"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Activity,
  CheckCircle,
  DollarSign,
  Clock,
  PackageIcon,
  Sparkles,
  Eye,
  Save,
  Loader2,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Info,
} from "lucide-react"
import { createClient } from "@/lib/supabase"
import { DashboardLayout } from "@/components/dashboard-layout"
import { toast } from "@/hooks/use-toast"
import ComprehensivePackageManagement from "@/components/comprehensive-package-management"

interface Treatment {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number
  is_active: boolean
  treatment_categories: string | null
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
  }
}

interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  duration: number
  base_price: number
  treatment_id: string | null
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
  treatment?: {
    id: string
    name: string
  }
}

interface Package {
  id: string
  name: string
  description: string | null
  total_price: number
  expires_months: number
  is_active: boolean
  created_at: string
  updated_at: string
}

interface Product {
  id: string
  name: string
  description: string | null
  sku: string
  category_id: string | null
  base_retail_price: number
  brand: string | null
  size_volume: string | null
  unit: string
  is_taxable: boolean
  requires_prescription: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

interface Category {
  id: string
  name: string
  color: string
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

interface ProductCategory {
  id: string
  name: string
  description: string | null
  color: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface Location {
  id: string
  name: string
  address: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  phone: string | null
  email: string | null
  slug: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

const tabOptions = [
  { id: "treatments", label: "Treatments", icon: PackageIcon },
  { id: "add-ons", label: "Add-ons", icon: Sparkles },
  { id: "packages", label: "Packages", icon: PackageIcon },
  { id: "products", label: "Products", icon: Sparkles },
  { id: "categories", label: "Categories", icon: Sparkles },
  { id: "product-categories", label: "Product Categories", icon: Sparkles },
  { id: "location-management", label: "Location Management", icon: Sparkles },
]

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [packagesData, setPackagesData] = useState<Package[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [productCategories, setProductCategories] = useState<ProductCategory[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedLocation, setSelectedLocation] = useState("all")
  const [selectedTreatment, setSelectedTreatment] = useState("all")
  const [activeTab, setActiveTab] = useState("treatments")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [alert, setAlert] = useState<{
    type: "success" | "error" | "warning" | "info"
    title: string
    message: string
  } | null>(null)

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<any>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form states
  const [formData, setFormData] = useState<any>({})

  useEffect(() => {
    console.log("🔍 [DEBUG] Component mounted, starting data fetch...")
    fetchAllData()

    // Set up real-time subscriptions for live updates
    const supabase = createClient()

    const treatmentsSubscription = supabase
      .channel('treatments-changes')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'treatments' },
        (payload) => {
          console.log('🔄 Real-time treatment change:', payload)
          // Refresh treatments data when changes occur
          fetchTreatments()
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'treatment_categories' },
        (payload) => {
          console.log('🔄 Real-time category change:', payload)
          // Refresh categories data when changes occur
          fetchCategories()
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'treatment_addons' },
        (payload) => {
          console.log('🔄 Real-time addon change:', payload)
          // Refresh addons data when changes occur
          fetchAddons()
        }
      )
      .subscribe()

    // Cleanup subscription on unmount
    return () => {
      supabase.removeChannel(treatmentsSubscription)
    }
  }, [])

  const fetchAllData = async () => {
    console.log("🔍 [DEBUG] Starting fetchAllData...")
    setIsLoading(true)
    setError(null)

    try {
      console.log("🔍 [DEBUG] Fetching treatments...")
      await fetchTreatments()
      console.log("🔍 [DEBUG] Fetching addons...")
      await fetchAddons()
      console.log("🔍 [DEBUG] Fetching packages...")
      await fetchPackages()
      console.log("🔍 [DEBUG] Fetching products...")
      await fetchProducts()
      console.log("🔍 [DEBUG] Fetching categories...")
      await fetchCategories()
      console.log("🔍 [DEBUG] Fetching product categories...")
      await fetchProductCategories()
      console.log("🔍 [DEBUG] Fetching locations...")
      await fetchLocations()
      console.log("🔍 [DEBUG] All data fetched successfully!")
    } catch (err) {
      console.error("❌ [DEBUG] Error fetching data:", err)
      setError("Failed to load data")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchTreatments = async () => {
    try {
      const supabase = createClient()

      // Enhanced query with proper joins and error handling
      const { data: treatmentsData, error: treatmentsError } = await supabase
        .from("treatments")
        .select(`
          id,
          name,
          description,
          base_price,
          duration,
          is_active,
          treatment_categories,
          consent_required,
          consent_text,
          created_at,
          updated_at,
          category:treatment_categories!treatment_categories(
            id,
            name,
            color,
            icon,
            description,
            is_active,
            display_order
          )
        `)
        .order("name")

      if (treatmentsError) {
        console.error("Error fetching treatments:", treatmentsError)
        setError("Failed to load treatments")
        return
      }

      // Get associated addons for each treatment (optimized batch loading)
      const treatmentIds = treatmentsData?.map(t => t.id) || []
      const addonsMap = new Map<string, any[]>()

      if (treatmentIds.length > 0) {
        const { data: addonsData, error: addonsError } = await supabase
          .from("treatment_addons")
          .select(`
            id,
            name,
            description,
            duration,
            base_price,
            treatment_id,
            is_active,
            created_at,
            updated_at,
            consent_required,
            consent_text
          `)
          .in("treatment_id", treatmentIds)
          .eq("is_active", true)
          .order("name")

        if (addonsError) {
          console.warn("Error fetching addons:", addonsError)
        } else if (addonsData) {
          // Group addons by treatment_id
          addonsData.forEach(addon => {
            if (addon.treatment_id) {
              if (!addonsMap.has(addon.treatment_id)) {
                addonsMap.set(addon.treatment_id, [])
              }
              addonsMap.get(addon.treatment_id)!.push(addon)
            }
          })
        }
      }

      // Combine treatments with their addons
      const treatmentsWithAddons = treatmentsData?.map(treatment => ({
        ...treatment,
        addons: addonsMap.get(treatment.id) || []
      })) || []

      setTreatments(treatmentsWithAddons)
    } catch (err) {
      console.error("Error fetching treatments:", err)
      setError("Failed to load treatments")
    }
  }

  const fetchAddons = async () => {
    try {
      const supabase = createClient()

      // Get addons with treatment information
      const { data: addonsData, error: addonsError } = await supabase
        .from("treatment_addons")
        .select(`
          id,
          name,
          description,
          duration,
          base_price,
          treatment_id,
          is_active,
          consent_required,
          consent_text,
          created_at,
          updated_at
        `)
        .order("name")

      if (addonsError) throw addonsError

      // Get treatments for lookup
      const { data: treatmentsData, error: treatmentsError } = await supabase.from("treatments").select("id, name")

      if (treatmentsError) throw treatmentsError

      // Create a map of treatments for quick lookup
      const treatmentMap = new Map(treatmentsData?.map((treatment) => [treatment.id, treatment]) || [])

      // Combine addons with their associated treatments
      const addonsWithTreatments =
        addonsData?.map((addon) => ({
          ...addon,
          treatment: addon.treatment_id ? treatmentMap.get(addon.treatment_id) : undefined,
        })) || []

      setAddons(addonsWithTreatments)
    } catch (err) {
      console.error("Error fetching addons:", err)
    }
  }

  const fetchPackages = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from("packages").select("*").order("name")

      if (error) throw error
      setPackagesData(data || [])
    } catch (err) {
      console.error("Error fetching packages:", err)
    }
  }

  const fetchProducts = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from("products").select("*").order("name")

      if (error) throw error
      setProducts(data || [])
    } catch (err) {
      console.error("Error fetching products:", err)
    }
  }

  const fetchCategories = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from("treatment_categories").select("*").order("name")

      if (error) throw error
      setCategories(data || [])
    } catch (err) {
      console.error("Error fetching categories:", err)
    }
  }

  const fetchProductCategories = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from("product_categories").select("*").order("name")

      if (error) throw error
      setProductCategories(data || [])
    } catch (err) {
      console.error("Error fetching product categories:", err)
    }
  }

  const fetchLocations = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from("locations").select("*").order("name")

      if (error) throw error
      setLocations(data || [])
    } catch (err) {
      console.error("Error fetching locations:", err)
    }
  }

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

  // CRUD Operations
  const handleCreate = () => {
    // Handle packages tab differently - delegate to the comprehensive package management component
    if (activeTab === "packages") {
      // Trigger the package creation dialog by dispatching a custom event
      const event = new CustomEvent('openPackageCreateDialog')
      window.dispatchEvent(event)
      return
    }

    setSelectedItem(null)
    setFormData(getDefaultFormData())
    setAlert(null) // Clear any existing alerts
    setCreateDialogOpen(true)
  }

  const handleEdit = (item: any) => {
    setSelectedItem(item)
    setFormData(item)
    setAlert(null) // Clear any existing alerts
    setEditDialogOpen(true)
  }

  const handleView = (item: any) => {
    setSelectedItem(item)
    setViewDialogOpen(true)
  }

  const handleDelete = (item: any) => {
    setSelectedItem(item)
    setAlert(null) // Clear any existing alerts
    setDeleteDialogOpen(true)
  }

  // Helper function to show alerts
  const showAlert = (type: "success" | "error" | "warning" | "info", title: string, message: string) => {
    setAlert({ type, title, message })
  }

  // Helper function for robust delete operations
  const performDeleteOperation = async (tableName: string, itemId: string, itemName: string) => {
    const supabase = createClient()

    try {
      console.log("🔍 [DEBUG] Performing delete operation:", { tableName, itemId, itemName })

      // Validate inputs
      if (!tableName || !itemId) {
        throw new Error("Invalid parameters: tableName and itemId are required")
      }

      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      if (!uuidRegex.test(itemId)) {
        throw new Error(`Invalid UUID format for itemId: ${itemId}`)
      }

      let result: any

      // Handle different delete strategies based on table
      if (tableName === "locations") {
        // Soft delete for locations (set is_active to false)
        console.log("🔍 [DEBUG] Performing soft delete for location")
        console.log("🔍 [DEBUG] About to execute update query...")
        result = await supabase
          .from(tableName)
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq("id", itemId)
          .select()
        console.log("🔍 [DEBUG] Update query completed")
      } else {
        // Hard delete for other tables
        console.log("🔍 [DEBUG] Performing hard delete")
        console.log("🔍 [DEBUG] About to execute delete query...")
        result = await supabase
          .from(tableName)
          .delete()
          .eq("id", itemId)
          .select()
        console.log("🔍 [DEBUG] Delete query completed")
      }

      const { data, error, count } = result

      console.log("🔍 [DEBUG] Delete operation completed:", { data, error, count, tableName })

      if (error) {
        console.error("❌ [DEBUG] Supabase delete error:", {
          error,
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
          tableName,
          itemId
        })
        throw error
      }

      // Check if any rows were affected
      if (!data || data.length === 0) {
        throw new Error(`No ${tableName.slice(0, -1)} found with ID ${itemId} or operation failed`)
      }

      return { success: true, data, count }
    } catch (error) {
      console.error("❌ [DEBUG] Error in performDeleteOperation:", error)
      throw error
    }
  }

  const getDefaultFormData = () => {
    switch (activeTab) {
      case "treatments":
        return {
          name: "",
          description: "",
          base_price: 0,
          duration: 60,
          treatment_categories: "none",
          consent_required: false,
          consent_text: "",
          is_active: true,
        }
      case "add-ons":
        return {
          name: "",
          description: "",
          base_price: 0,
          duration: 15,
          treatment_id: "none",
          consent_required: false,
          consent_text: "",
          is_active: true,
        }
      case "packages":
        return {
          name: "",
          description: "",
          total_price: 0,
          expires_months: 6,
          is_active: true,
        }
      case "products":
        return {
          name: "",
          description: "",
          sku: "",
          category_id: "none",
          base_retail_price: 0,
          brand: "",
          size_volume: "",
          unit: "each",
          is_taxable: true,
          requires_prescription: false,
          is_active: true,
        }
      case "categories":
        return {
          name: "",
          description: "",
          color: "#3b82f6",
          icon: "",
          display_order: categories.length + 1,
          is_active: true,
        }
      case "product-categories":
        return {
          name: "",
          description: "",
          color: "#3b82f6",
          is_active: true,
        }
      case "location-management":
        return {
          name: "",
          address: "",
          city: "",
          state: "",
          zip_code: "",
          phone: "",
          email: "",
          slug: "",
          is_active: true,
        }
      default:
        return {}
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")
    setAlert(null)

    try {
      const supabase = createClient()
      let tableName = ""
      const data = { ...formData }

      console.log("🔍 [DEBUG] Starting form submission:", { activeTab, formData })

      // Convert "none" values to null for database
      if (data.treatment_categories === "none") data.treatment_categories = null
      if (data.treatment_id === "none") data.treatment_id = null
      if (data.category_id === "none") data.category_id = null

      // Format state field for location management
      if (activeTab === "location-management" && data.state) {
        // Auto-format state to 2-character uppercase code
        const stateMapping: { [key: string]: string } = {
          "assam": "AS", "new york": "NY", "california": "CA", "texas": "TX",
          "florida": "FL", "illinois": "IL", "pennsylvania": "PA", "ohio": "OH",
          "georgia": "GA", "north carolina": "NC", "michigan": "MI", "new jersey": "NJ",
          "virginia": "VA", "washington": "WA", "arizona": "AZ", "massachusetts": "MA",
          "tennessee": "TN", "indiana": "IN", "missouri": "MO", "maryland": "MD",
          "wisconsin": "WI", "colorado": "CO", "minnesota": "MN", "south carolina": "SC",
          "alabama": "AL", "louisiana": "LA", "kentucky": "KY", "oregon": "OR",
          "oklahoma": "OK", "connecticut": "CT", "utah": "UT", "iowa": "IA",
          "nevada": "NV", "arkansas": "AR", "mississippi": "MS", "kansas": "KS",
          "new mexico": "NM", "nebraska": "NE", "west virginia": "WV", "idaho": "ID",
          "hawaii": "HI", "new hampshire": "NH", "maine": "ME", "montana": "MT",
          "rhode island": "RI", "delaware": "DE", "south dakota": "SD",
          "north dakota": "ND", "alaska": "AK", "vermont": "VT", "wyoming": "WY"
        }

        const stateLower = data.state.toLowerCase().trim()
        if (stateMapping[stateLower]) {
          data.state = stateMapping[stateLower]
        } else if (data.state.length > 2) {
          data.state = data.state.toUpperCase().slice(0, 2)
        } else {
          data.state = data.state.toUpperCase()
        }
      }

      // Remove any computed fields that shouldn't be saved
      delete data.category
      delete data.treatment
      delete data.addons

      console.log("🔍 [DEBUG] Data after cleanup:", data)

      // Validate required fields based on tab
      if (activeTab === "treatments") {
        if (!data.name?.trim()) {
          throw new Error("Treatment name is required")
        }
        if (!data.base_price || data.base_price <= 0) {
          throw new Error("Treatment price must be greater than 0")
        }
        if (!data.duration || data.duration <= 0) {
          throw new Error("Treatment duration must be greater than 0")
        }
      }

      if (activeTab === "location-management") {
        console.log("🔍 [DEBUG] Validating location data:", data)

        const requiredFields = [
          { field: "name", label: "Location name", value: data.name?.trim() },
          { field: "address", label: "Address", value: data.address?.trim() },
          { field: "city", label: "City", value: data.city?.trim() },
          { field: "state", label: "State", value: data.state?.trim() },
          { field: "zip_code", label: "ZIP code", value: data.zip_code?.trim() }
        ]

        const missingFields = requiredFields.filter(field => !field.value)

        if (missingFields.length > 0) {
          const missingFieldNames = missingFields.map(field => field.label).join(", ")
          const errorMessage = `Please fill in the following required fields: ${missingFieldNames}`
          showAlert("error", "Missing Required Fields", errorMessage)
          throw new Error(errorMessage)
        }

        // Additional validation for state field (should be 2 characters after auto-formatting)
        if (data.state && data.state.length !== 2) {
          const errorMessage = "State must be exactly 2 characters (e.g., NY, CA, TX). Please use the standard 2-letter state abbreviation."
          showAlert("error", "Invalid State Format", errorMessage)
          throw new Error(errorMessage)
        }

        console.log("🔍 [DEBUG] Location validation passed")
      }

      switch (activeTab) {
        case "treatments":
          tableName = "treatments"
          break
        case "add-ons":
          tableName = "treatment_addons"
          break
        case "packages":
          tableName = "packages"
          break
        case "products":
          tableName = "products"
          break
        case "categories":
          tableName = "treatment_categories"
          break
        case "product-categories":
          tableName = "product_categories"
          break
        case "location-management":
          tableName = "locations"
          // Generate slug from name
          let baseSlug = data.name
            .toLowerCase()
            .trim()
            .replace(/\s+/g, "-")
            .replace(/[^a-z0-9-]/g, "")
            .replace(/^-+|-+$/g, "") // Remove leading/trailing dashes
            .replace(/-+/g, "-") // Replace multiple dashes with single dash

          // Ensure slug is not empty
          if (!baseSlug) {
            baseSlug = "location"
          }

          // Add timestamp to make slug unique
          data.slug = `${baseSlug}-${Date.now()}`
          break
      }

      if (selectedItem) {
        // Optimistic update for existing item
        if (activeTab === "treatments") {
          const optimisticUpdate = { ...selectedItem, ...data }
          setTreatments(prev => prev.map(item =>
            item.id === selectedItem.id ? optimisticUpdate : item
          ))
        }

        // Update
        const { error } = await supabase.from(tableName).update(data).eq("id", selectedItem.id)

        if (error) {
          // Revert optimistic update on error
          if (activeTab === "treatments") {
            setTreatments(prev => prev.map(item =>
              item.id === selectedItem.id ? selectedItem : item
            ))
          }
          throw error
        }

        toast({ title: "Success", description: "Item updated successfully" })
      } else {
        // Create
        console.log("🔍 [DEBUG] About to insert data:", { tableName, data })

        if (activeTab === "location-management") {
          // Use the proper createLocation function for locations
          console.log("🔍 [DEBUG] About to call createLocation with data:", data)
          const { createLocation } = await import("@/lib/locations")
          const result = await createLocation(data)

          console.log("🔍 [DEBUG] createLocation result:", result)

          if (!result.success) {
            console.error("🔍 [DEBUG] createLocation failed:", result.error)
            const errorMessage = result.error || "Failed to create location"
            setAlert({
              type: "error",
              title: "Location Creation Failed",
              message: errorMessage
            })
            throw new Error(errorMessage)
          }

          setAlert({
            type: "success",
            title: "Location Created Successfully",
            message: `Location "${data.name}" has been created and is now available.`
          })
          toast({ title: "Success", description: "Location created successfully" })
        } else {
          // For other tabs, use direct Supabase insert
          const { data: newItem, error } = await supabase.from(tableName).insert(data).select().single()

          console.log("🔍 [DEBUG] Insert result:", { newItem, error })

          if (error) {
            console.error("🔍 [DEBUG] Supabase insert error details:", {
              message: error.message,
              details: error.details,
              hint: error.hint,
              code: error.code,
              fullError: error
            })
            throw error
          }

          // Add new item to state immediately for treatments
          if (activeTab === "treatments" && newItem) {
            setTreatments(prev => [...prev, { ...newItem, addons: [] }])
          }

          toast({ title: "Success", description: "Item created successfully" })
        }
      }

      setCreateDialogOpen(false)
      setEditDialogOpen(false)
      setAlert(null) // Clear any alerts on successful submission

      // Only refresh data if not treatments (since we're doing optimistic updates)
      if (activeTab !== "treatments") {
        await fetchAllData()
      }
    } catch (error: any) {
      console.error("Error saving item:", error)
      console.error("Error type:", typeof error)
      console.error("Error keys:", Object.keys(error || {}))
      console.error("Error stringified:", JSON.stringify(error, null, 2))

      // Handle different types of errors
      let errorMessage = "Failed to save item"

      if (error?.message) {
        errorMessage = error.message
      } else if (error?.details) {
        errorMessage = error.details
      } else if (error?.hint) {
        errorMessage = error.hint
      } else if (typeof error === 'string') {
        errorMessage = error
      } else if (activeTab === "location-management") {
        // Specific error message for location management
        errorMessage = "Failed to create location. Please check all required fields are filled correctly."
      }

      console.error("Final error message:", errorMessage)

      setAlert({
        type: "error",
        title: "Error Saving Item",
        message: errorMessage
      })

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedItem) return

    setIsSubmitting(true)
    setError("")
    setAlert(null)

    console.log("🔍 [DEBUG] Starting delete confirmation:", {
      selectedItem: selectedItem,
      activeTab
    })

    try {
      const supabase = createClient()

      // Check authentication first
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
      console.log("🔍 [DEBUG] Delete operation - Current user:", authUser?.id, authUser?.email)
      if (authError) {
        console.error("🔍 [DEBUG] Auth error during delete:", authError)
        throw new Error("Authentication error: " + authError.message)
      }
      if (!authUser) {
        throw new Error("User not authenticated. Please log in and try again.")
      }

      // Get user profile to check role for location deletion
      if (activeTab === "location-management") {
        const { data: userProfile, error: profileError } = await supabase
          .from("user_profiles")
          .select("role")
          .eq("id", authUser.id)
          .single()

        if (profileError) {
          console.error("🔍 [DEBUG] Error fetching user profile:", profileError)
          throw new Error("Failed to verify user permissions")
        }

        if (userProfile?.role !== "admin") {
          throw new Error("Only administrators can delete locations")
        }

        console.log("🔍 [DEBUG] Admin permission verified for location deletion")
      }

      let tableName = ""

      switch (activeTab) {
        case "treatments":
          tableName = "treatments"
          // Check if treatment is used in any location_treatments or appointments
          const { data: locationTreatments, error: locationError } = await supabase
            .from("location_treatments")
            .select("id")
            .eq("treatment_id", selectedItem.id)
            .limit(1)

          if (locationError) {
            throw new Error("Failed to check treatment usage")
          }

          if (locationTreatments && locationTreatments.length > 0) {
            throw new Error("Cannot delete treatment as it is configured for one or more locations")
          }
          break
        case "add-ons":
          tableName = "treatment_addons"
          break
        case "packages":
          tableName = "packages"
          break
        case "products":
          tableName = "products"
          break
        case "categories":
          tableName = "treatment_categories"
          break
        case "product-categories":
          tableName = "product_categories"
          break
        case "location-management":
          tableName = "locations"
          // Check if location is used in any user assignments or other dependencies
          const { data: userAssignments, error: userError } = await supabase
            .from("user_location_assignments")
            .select("id")
            .eq("location_id", selectedItem.id)
            .limit(1)

          if (userError) {
            console.warn("Could not check user assignments:", userError)
          }

          if (userAssignments && userAssignments.length > 0) {
            throw new Error("Cannot delete location as it has assigned users. Please remove all user assignments first.")
          }

          // Check if location has treatments
          const { data: locationTreatmentsCheck, error: treatmentError } = await supabase
            .from("location_treatments")
            .select("id")
            .eq("location_id", selectedItem.id)
            .limit(1)

          if (treatmentError) {
            console.warn("Could not check location treatments:", treatmentError)
          }

          if (locationTreatmentsCheck && locationTreatmentsCheck.length > 0) {
            throw new Error("Cannot delete location as it has configured treatments. Please remove all treatments first.")
          }
          break
      }

      console.log("🔍 [DEBUG] About to delete item:", {
        tableName,
        itemId: selectedItem.id,
        itemName: selectedItem.name,
        activeTab,
        userId: authUser.id
      })

      // First, verify the item exists before attempting to delete
      const { data: existingItem, error: checkError } = await supabase
        .from(tableName)
        .select("id, name")
        .eq("id", selectedItem.id)
        .single()

      if (checkError) {
        console.error("❌ [DEBUG] Error checking if item exists:", checkError)
        if (checkError.code === "PGRST116") {
          throw new Error("The item you're trying to delete no longer exists. It may have already been deleted.")
        }
        throw new Error(`Failed to verify item existence: ${checkError.message}`)
      }

      if (!existingItem) {
        throw new Error("The item you're trying to delete was not found. It may have already been deleted.")
      }

      console.log("🔍 [DEBUG] Item exists, proceeding with delete:", existingItem)

      // Perform the delete operation using our robust helper function
      console.log("🔍 [DEBUG] Starting delete operation...")

      const deletePromise = performDeleteOperation(tableName, selectedItem.id, selectedItem.name)
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Delete operation timed out after 10 seconds")), 10000)
      )

      console.log("🔍 [DEBUG] Starting Promise.race with timeout...")
      const deleteResult = await Promise.race([deletePromise, timeoutPromise]) as any
      console.log("🔍 [DEBUG] Promise.race completed")

      console.log("🔍 [DEBUG] Delete operation result:", deleteResult)

      if (!deleteResult.success) {
        throw new Error("Delete operation failed")
      }

      // Check if any rows were actually deleted
      if (deleteResult.data && deleteResult.data.length === 0) {
        console.warn("⚠️ [DEBUG] Delete operation completed but no rows were affected")
        throw new Error("No item was deleted. The item may not exist or you may not have permission to delete it.")
      }

      console.log("✅ [DEBUG] Item deleted successfully:", selectedItem.name)

      setAlert({
        type: "success",
        title: activeTab === "location-management" ? "Location Deactivated Successfully" : "Item Deleted Successfully",
        message: activeTab === "location-management"
          ? `Location "${selectedItem.name}" has been deactivated and is no longer available for new appointments.`
          : `${activeTab.replace("-", " ").replace(/\b\w/g, l => l.toUpperCase())} "${selectedItem.name}" has been permanently deleted.`
      })

      toast({ title: "Success", description: "Item deleted successfully" })
      setDeleteDialogOpen(false)
      await fetchAllData()
    } catch (error: any) {
      console.error("❌ [DEBUG] Caught error in delete operation:", error)
      console.error("❌ [DEBUG] Error type:", typeof error)
      console.error("❌ [DEBUG] Error constructor:", error?.constructor?.name)
      console.error("❌ [DEBUG] Error keys:", Object.keys(error || {}))

      // Try to safely stringify the error
      let errorStringified = "Could not stringify error"
      try {
        errorStringified = JSON.stringify(error, null, 2)
      } catch (stringifyError) {
        console.error("❌ [DEBUG] Could not stringify error:", stringifyError)
        errorStringified = String(error)
      }
      console.error("❌ [DEBUG] Error stringified:", errorStringified)

      // Handle different types of errors with comprehensive fallbacks
      let errorMessage = "Failed to delete item"

      if (error instanceof Error) {
        errorMessage = error.message || "Unknown error occurred"
      } else if (error?.message) {
        errorMessage = error.message
      } else if (error?.details) {
        errorMessage = error.details
      } else if (error?.hint) {
        errorMessage = error.hint
      } else if (typeof error === 'string') {
        errorMessage = error
      } else if (error && typeof error === 'object') {
        // Try to extract any meaningful information from the error object
        const errorKeys = Object.keys(error)
        if (errorKeys.length > 0) {
          errorMessage = `Delete operation failed. Error details: ${errorKeys.map(key => `${key}: ${error[key]}`).join(', ')}`
        } else {
          errorMessage = "Delete operation failed with an unknown error (empty error object). This might be a network issue or authentication problem."
        }
      }

      // Add specific guidance based on the active tab
      if (activeTab === "location-management") {
        errorMessage += " For locations, ensure no users are assigned and no treatments are configured before deleting."
      } else if (activeTab === "treatments") {
        errorMessage += " For treatments, ensure they are not configured for any locations before deleting."
      }

      console.error("❌ [DEBUG] Final error message:", errorMessage)

      setAlert({
        type: "error",
        title: "Error Deleting Item",
        message: errorMessage
      })

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderFormFields = () => {
    switch (activeTab) {
      case "treatments":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Treatment name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="base_price">Price *</Label>
                <Input
                  id="base_price"
                  type="number"
                  step="0.01"
                  value={formData.base_price || ""}
                  onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Treatment description"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes) *</Label>
                <Input
                  id="duration"
                  type="number"
                  value={formData.duration || ""}
                  onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                  placeholder="60"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="treatment_categories">Category</Label>
                <Select
                  value={formData.treatment_categories || "none"}
                  onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No category</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="consent_required"
                  checked={formData.consent_required || false}
                  onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
                />
                <Label htmlFor="consent_required">Requires consent</Label>
              </div>
              {formData.consent_required && (
                <div className="space-y-2">
                  <Label htmlFor="consent_text">Consent text</Label>
                  <Textarea
                    id="consent_text"
                    value={formData.consent_text || ""}
                    onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                    placeholder="Consent text that clients must agree to"
                    rows={3}
                  />
                </div>
              )}
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active !== false}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>
          </>
        )

      case "add-ons":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Add-on name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="base_price">Price *</Label>
                <Input
                  id="base_price"
                  type="number"
                  step="0.01"
                  value={formData.base_price || ""}
                  onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Add-on description"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes) *</Label>
                <Input
                  id="duration"
                  type="number"
                  value={formData.duration || ""}
                  onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                  placeholder="15"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="treatment_id">Associated Treatment</Label>
                <Select
                  value={formData.treatment_id || "none"}
                  onValueChange={(value) => setFormData({ ...formData, treatment_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select treatment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No specific treatment</SelectItem>
                    {treatments.map((treatment) => (
                      <SelectItem key={treatment.id} value={treatment.id}>
                        {treatment.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="consent_required"
                  checked={formData.consent_required || false}
                  onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
                />
                <Label htmlFor="consent_required">Requires consent</Label>
              </div>
              {formData.consent_required && (
                <div className="space-y-2">
                  <Label htmlFor="consent_text">Consent text</Label>
                  <Textarea
                    id="consent_text"
                    value={formData.consent_text || ""}
                    onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                    placeholder="Consent text that clients must agree to"
                    rows={3}
                  />
                </div>
              )}
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active !== false}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>
          </>
        )

      case "products":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Product name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sku">SKU *</Label>
                <Input
                  id="sku"
                  value={formData.sku || ""}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  placeholder="Product SKU"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Product description"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="brand">Brand</Label>
                <Input
                  id="brand"
                  value={formData.brand || ""}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  placeholder="Brand name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="size_volume">Size/Volume</Label>
                <Input
                  id="size_volume"
                  value={formData.size_volume || ""}
                  onChange={(e) => setFormData({ ...formData, size_volume: e.target.value })}
                  placeholder="50ml, 100g, etc."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit</Label>
                <Select
                  value={formData.unit || "each"}
                  onValueChange={(value) => setFormData({ ...formData, unit: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="each">Each</SelectItem>
                    <SelectItem value="ml">ml</SelectItem>
                    <SelectItem value="g">g</SelectItem>
                    <SelectItem value="oz">oz</SelectItem>
                    <SelectItem value="lb">lb</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="base_retail_price">Retail Price *</Label>
                <Input
                  id="base_retail_price"
                  type="number"
                  step="0.01"
                  value={formData.base_retail_price || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, base_retail_price: Number.parseFloat(e.target.value) || 0 })
                  }
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category_id">Category</Label>
                <Select
                  value={formData.category_id || "none"}
                  onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No category</SelectItem>
                    {productCategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_taxable"
                    checked={formData.is_taxable !== false}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_taxable: checked })}
                  />
                  <Label htmlFor="is_taxable">Taxable</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="requires_prescription"
                    checked={formData.requires_prescription || false}
                    onCheckedChange={(checked) => setFormData({ ...formData, requires_prescription: checked })}
                  />
                  <Label htmlFor="requires_prescription">Requires prescription</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_active"
                    checked={formData.is_active !== false}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <Label htmlFor="is_active">Active</Label>
                </div>
              </div>
            </div>
          </>
        )

      case "categories":
      case "product-categories":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Category name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Category description"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="color">Color</Label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    id="color"
                    value={formData.color || "#3b82f6"}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-12 h-10 rounded border"
                  />
                  <Input
                    value={formData.color || "#3b82f6"}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    placeholder="#3b82f6"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="icon">Icon (Emoji)</Label>
                <Input
                  id="icon"
                  value={formData.icon || ""}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  placeholder="🌟 (optional emoji icon)"
                  maxLength={2}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="display_order">Display Order</Label>
                <Input
                  id="display_order"
                  type="number"
                  value={formData.display_order || ""}
                  onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                  placeholder="1"
                  min="1"
                />
              </div>
              <div className="flex items-center space-x-2 pt-8">
                <Switch
                  id="is_active"
                  checked={formData.is_active !== false}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>
          </>
        )

      case "location-management":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Location name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address *</Label>
              <Input
                id="address"
                value={formData.address || ""}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Street address"
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  value={formData.city || ""}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="City"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State *</Label>
                <Input
                  id="state"
                  value={formData.state || ""}
                  onChange={(e) => {
                    const value = e.target.value
                    // Auto-format common state names to codes
                    const stateMapping: { [key: string]: string } = {
                      "assam": "AS", "new york": "NY", "california": "CA", "texas": "TX"
                    }

                    const lowerValue = value.toLowerCase().trim()
                    if (stateMapping[lowerValue]) {
                      setFormData({ ...formData, state: stateMapping[lowerValue] })
                    } else {
                      setFormData({ ...formData, state: value.toUpperCase().slice(0, 2) })
                    }
                  }}
                  placeholder="e.g., NY, CA, TX, or type 'Assam'"
                  maxLength={10}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Enter 2-letter state code (e.g., NY) or full name (e.g., New York) - will auto-convert
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="zip_code">ZIP Code *</Label>
                <Input
                  id="zip_code"
                  value={formData.zip_code || ""}
                  onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })}
                  placeholder="ZIP code"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone || ""}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Phone number"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email || ""}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Email address"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active !== false}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </>
        )

      default:
        return null
    }
  }

  const renderTreatmentsTab = () => {
    const filteredTreatments = treatments.filter((treatment) => {
      // Enhanced search functionality
      const matchesSearch = !searchTerm ||
        treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        treatment.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        treatment.category?.name.toLowerCase().includes(searchTerm.toLowerCase())

      // Category filtering
      const matchesCategory = selectedCategory === "all" || treatment.treatment_categories === selectedCategory

      // Location filtering - check if treatment is available at selected location
      const matchesLocation = selectedLocation === "all" ||
        treatment.location_treatments?.some(lt => lt.location_id === selectedLocation && lt.is_active)

      return matchesSearch && matchesCategory && matchesLocation
    })

    return (
      <div className="space-y-6">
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
              <SelectValue placeholder="All Categories" />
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
          <Select value={selectedLocation} onValueChange={setSelectedLocation}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="All Locations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Add-ons</TableHead>
                  <TableHead>Consent</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTreatments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <div className="text-muted-foreground">No treatments found</div>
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
                      </TableCell>
                      <TableCell>{formatDuration(treatment.duration)}</TableCell>
                      <TableCell>{formatPrice(treatment.base_price)}</TableCell>
                      <TableCell>
                        {treatment.addons && treatment.addons.length > 0 ? (
                          <Badge variant="outline" className="text-xs">
                            {treatment.addons.length} add-on{treatment.addons.length !== 1 ? 's' : ''}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">None</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {treatment.consent_required ? (
                          <Badge variant="destructive" className="text-xs">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Required
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Not Required
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={treatment.is_active ? "default" : "secondary"}>
                          {treatment.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(treatment)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(treatment)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(treatment)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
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

  const renderAddonsTab = () => {
    const filteredAddons = addons.filter((addon) => {
      const matchesSearch = !searchTerm ||
        addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        addon.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        addon.treatment?.name.toLowerCase().includes(searchTerm.toLowerCase())

      // Treatment filtering
      const matchesTreatment = selectedTreatment === "all" ||
        (selectedTreatment === "unassigned" && !addon.treatment_id) ||
        addon.treatment_id === selectedTreatment

      return matchesSearch && matchesTreatment
    })

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search add-ons..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={selectedTreatment} onValueChange={setSelectedTreatment}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="All Treatments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Treatments</SelectItem>
              <SelectItem value="unassigned">Unassigned</SelectItem>
              {treatments.map((treatment) => (
                <SelectItem key={treatment.id} value={treatment.id}>
                  {treatment.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Associated Treatment</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Consent</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAddons.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="text-muted-foreground">No add-ons found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAddons.map((addon) => (
                    <TableRow key={addon.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{addon.name}</div>
                          {addon.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">{addon.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {addon.treatment ? (
                          <Badge variant="outline" className="text-xs">
                            {addon.treatment.name}
                          </Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">Any treatment</span>
                        )}
                      </TableCell>
                      <TableCell>{formatDuration(addon.duration)}</TableCell>
                      <TableCell>{formatPrice(addon.base_price)}</TableCell>
                      <TableCell>
                        {addon.consent_required ? (
                          <Badge variant="destructive" className="text-xs">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Required
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Not Required
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={addon.is_active ? "default" : "secondary"}>
                          {addon.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(addon)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(addon)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(addon)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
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

  const renderPackagesTab = () => {
    // Use the comprehensive package management component for packages
    return <ComprehensivePackageManagement />
  }

  const renderProductsTab = () => {
    const filteredProducts = products.filter(
      (product) =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Brand</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="text-muted-foreground">No products found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{product.name}</div>
                          {product.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">{product.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{product.sku}</TableCell>
                      <TableCell>{product.brand || "—"}</TableCell>
                      <TableCell>{formatPrice(product.base_retail_price)}</TableCell>
                      <TableCell>
                        <Badge variant={product.is_active ? "default" : "secondary"}>
                          {product.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(product)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(product)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(product)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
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

  const renderCategoriesTab = () => {
    const filteredCategories = categories.filter(
      (category) =>
        category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Color</TableHead>
                  <TableHead>Icon</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="text-muted-foreground">No categories found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCategories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell>
                        <div className="font-medium">{category.name}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div
                            className="h-4 w-4 rounded-full border"
                            style={{ backgroundColor: category.color || '#gray' }}
                          />
                          <span className="text-sm text-muted-foreground">
                            {category.color || 'No color'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {category.icon ? (
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{category.icon}</span>
                            <span className="text-sm text-muted-foreground">{category.icon}</span>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">No icon</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {category.display_order || 'No order'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground line-clamp-1">
                          {category.description || "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={category.is_active ? "default" : "secondary"}>
                          {category.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(category)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(category)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(category)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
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

  const renderProductCategoriesTab = () => {
    const filteredProductCategories = productCategories.filter(
      (category) =>
        category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search product categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Color</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProductCategories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="text-muted-foreground">No product categories found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProductCategories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell>
                        <div className="font-medium">{category.name}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-4 w-4 rounded-full" style={{ backgroundColor: category.color }} />
                          <span className="text-sm text-muted-foreground">{category.color}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground line-clamp-1">{category.description || "—"}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={category.is_active ? "default" : "secondary"}>
                          {category.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(category)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(category)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(category)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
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

  const renderLocationManagementTab = () => {
    const filteredLocations = locations.filter(
      (location) =>
        location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        location.city.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search locations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLocations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="text-muted-foreground">No locations found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLocations.map((location) => (
                    <TableRow key={location.id}>
                      <TableCell>
                        <div className="font-medium">{location.name}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{location.address}</div>
                          <div className="text-muted-foreground">
                            {location.city}, {location.state} {location.zip_code}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{location.phone || "—"}</TableCell>
                      <TableCell>
                        <Badge variant={location.is_active ? "default" : "secondary"}>
                          {location.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(location)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(location)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(location)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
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

  const renderTabContent = () => {
    switch (activeTab) {
      case "treatments":
        return renderTreatmentsTab()
      case "add-ons":
        return renderAddonsTab()
      case "packages":
        return renderPackagesTab()
      case "products":
        return renderProductsTab()
      case "categories":
        return renderCategoriesTab()
      case "product-categories":
        return renderProductCategoriesTab()
      case "location-management":
        return renderLocationManagementTab()
      default:
        return renderTreatmentsTab()
    }
  }

  const getStatsForActiveTab = () => {
    switch (activeTab) {
      case "treatments":
        return {
          total: treatments.length,
          active: treatments.filter((t) => t.is_active).length,
          inactive: treatments.filter((t) => !t.is_active).length,
          average: treatments.length > 0 ? treatments.reduce((sum, t) => sum + t.base_price, 0) / treatments.length : 0,
        }
      case "add-ons":
        return {
          total: addons.length,
          active: addons.filter((a) => a.is_active).length,
          inactive: addons.filter((a) => !a.is_active).length,
          average: addons.length > 0 ? addons.reduce((sum, a) => sum + a.base_price, 0) / addons.length : 0,
        }
      case "packages":
        return {
          total: packagesData.length,
          active: packagesData.filter((p) => p.is_active).length,
          inactive: packagesData.filter((p) => !p.is_active).length,
          average:
            packagesData.length > 0 ? packagesData.reduce((sum, p) => sum + p.total_price, 0) / packagesData.length : 0,
        }
      case "products":
        return {
          total: products.length,
          active: products.filter((p) => p.is_active).length,
          inactive: products.filter((p) => !p.is_active).length,
          average:
            products.length > 0 ? products.reduce((sum, p) => sum + p.base_retail_price, 0) / products.length : 0,
        }
      case "categories":
        return {
          total: categories.length,
          active: categories.filter((c) => c.is_active).length,
          inactive: categories.filter((c) => !c.is_active).length,
          average: 0,
        }
      case "product-categories":
        return {
          total: productCategories.length,
          active: productCategories.filter((c) => c.is_active).length,
          inactive: productCategories.filter((c) => !c.is_active).length,
          average: 0,
        }
      case "location-management":
        return {
          total: locations.length,
          active: locations.filter((l) => l.is_active).length,
          inactive: locations.filter((l) => !l.is_active).length,
          average: 0,
        }
      default:
        return { total: 0, active: 0, inactive: 0, average: 0 }
    }
  }

  const stats = getStatsForActiveTab()

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
            <p className="text-muted-foreground">Loading data...</p>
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
            <h1 className="text-3xl font-bold tracking-tight">Products & Services</h1>
            <p className="text-muted-foreground">Manage your spa treatments, services, and packages</p>
          </div>
          <Button className="w-full sm:w-auto" onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add {tabOptions.find((tab) => tab.id === activeTab)?.label.slice(0, -1) || "Item"}
          </Button>
        </div>

        {/* Mobile Tab Selector */}
        <div className="block lg:hidden">
          <Select value={activeTab} onValueChange={setActiveTab}>
            <SelectTrigger className="w-full">
              <div className="flex items-center gap-2">
                {(() => {
                  const currentTab = tabOptions.find((tab) => tab.id === activeTab)
                  const Icon = currentTab?.icon || PackageIcon
                  return (
                    <>
                      <Icon className="h-4 w-4" />
                      <span>{currentTab?.label || "Select Tab"}</span>
                    </>
                  )
                })()}
              </div>
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={4}>
              {tabOptions.map((tab) => {
                const Icon = tab.icon
                return (
                  <SelectItem key={tab.id} value={tab.id}>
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
            <TabsList className="grid w-full grid-cols-7">
              {tabOptions.map((tab) => {
                const Icon = tab.icon
                return (
                  <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-2 text-xs xl:text-sm">
                    <Icon className="h-4 w-4" />
                    <span className="hidden xl:inline">{tab.label}</span>
                  </TabsTrigger>
                )
              })}
            </TabsList>
          </Tabs>
        </div>

        {/* Stats Cards - Only show for non-package tabs */}
        {activeTab !== "packages" && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total {tabOptions.find((tab) => tab.id === activeTab)?.label}
                </CardTitle>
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
                <CardTitle className="text-sm font-medium">Active Items</CardTitle>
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
                <div className="text-2xl font-bold">{stats.average > 0 ? formatPrice(stats.average) : "—"}</div>
                <p className="text-xs text-muted-foreground">Per item</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Inactive Items</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.inactive}</div>
                <p className="text-xs text-muted-foreground">Not currently available</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tab Content */}
        {error ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-destructive mb-4">{error}</p>
              <Button onClick={fetchAllData}>Try Again</Button>
            </CardContent>
          </Card>
        ) : (
          renderTabContent()
        )}

        {/* Create/Edit Dialog - Only show for non-package tabs */}
        {activeTab !== "packages" && (
          <Dialog
            open={createDialogOpen || editDialogOpen}
            onOpenChange={(open) => {
              if (!open) {
                setCreateDialogOpen(false)
                setEditDialogOpen(false)
                setFormData({})
                setSelectedItem(null)
                setAlert(null) // Clear alerts when dialog closes
              }
            }}
          >
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {selectedItem ? "Edit" : "Create"}{" "}
                  {tabOptions.find((tab) => tab.id === activeTab)?.label.slice(0, -1)}
                </DialogTitle>
                <DialogDescription>
                  {selectedItem ? "Update the" : "Add a new"} {activeTab.replace("-", " ")} to your system.
                </DialogDescription>
              </DialogHeader>

              {/* Alert Component for Success/Error Messages */}
              {alert && (
                <Alert variant={alert.type === "error" ? "destructive" : "default"} className="mb-4">
                  {alert.type === "error" && <AlertCircle className="h-4 w-4" />}
                  {alert.type === "success" && <CheckCircle2 className="h-4 w-4" />}
                  {alert.type === "warning" && <AlertTriangle className="h-4 w-4" />}
                  {alert.type === "info" && <Info className="h-4 w-4" />}
                  <AlertTitle>{alert.title}</AlertTitle>
                  <AlertDescription>{alert.message}</AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                {renderFormFields()}
                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setCreateDialogOpen(false)
                      setEditDialogOpen(false)
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {selectedItem ? "Updating..." : "Creating..."}
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        {selectedItem ? "Update" : "Create"}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}

        {/* View Dialog - Only show for non-package tabs */}
        {activeTab !== "packages" && (
          <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>View {tabOptions.find((tab) => tab.id === activeTab)?.label.slice(0, -1)}</DialogTitle>
              </DialogHeader>
              {selectedItem && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Name</Label>
                      <p className="text-sm">{selectedItem.name}</p>
                    </div>
                    {selectedItem.description && (
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Description</Label>
                        <p className="text-sm">{selectedItem.description}</p>
                      </div>
                    )}
                  </div>
                  {(selectedItem.base_price || selectedItem.total_price || selectedItem.base_retail_price) && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Price</Label>
                      <p className="text-sm">
                        {formatPrice(
                          selectedItem.base_price || selectedItem.total_price || selectedItem.base_retail_price,
                        )}
                      </p>
                    </div>
                  )}
                  {selectedItem.duration && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Duration</Label>
                      <p className="text-sm">{formatDuration(selectedItem.duration)}</p>
                    </div>
                  )}
                  {selectedItem.consent_required && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Consent Required</Label>
                      <div className="mt-1">
                        <Badge variant="destructive" className="text-xs">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Yes
                        </Badge>
                      </div>
                      {selectedItem.consent_text && (
                        <div className="mt-2">
                          <Label className="text-sm font-medium text-muted-foreground">Consent Text</Label>
                          <p className="text-sm bg-muted p-2 rounded mt-1">{selectedItem.consent_text}</p>
                        </div>
                      )}
                    </div>
                  )}
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                    <div className="mt-1">
                      <Badge variant={selectedItem.is_active ? "default" : "secondary"}>
                        {selectedItem.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        )}

        {/* Delete Confirmation Dialog - Only show for non-package tabs */}
        {activeTab !== "packages" && (
          <AlertDialog
            open={deleteDialogOpen}
            onOpenChange={(open) => {
              setDeleteDialogOpen(open)
              if (!open) {
                setAlert(null) // Clear alerts when dialog closes
              }
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  {activeTab === "location-management"
                    ? `This will deactivate the location "${selectedItem?.name}". It will no longer be available for new appointments but historical data will be preserved.`
                    : `This action cannot be undone. This will permanently delete the ${activeTab.replace("-", " ")} "${selectedItem?.name}".`
                  }
                </AlertDialogDescription>
              </AlertDialogHeader>

              {/* Alert Component for Delete Errors */}
              {alert && alert.type === "error" && (
                <Alert variant="destructive" className="mb-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>{alert.title}</AlertTitle>
                  <AlertDescription>{alert.message}</AlertDescription>
                </Alert>
              )}

              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteConfirm}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Delete"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </DashboardLayout>
  )
}
