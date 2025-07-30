"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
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
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Activity,
  PackageIcon,
  Sparkles,
  Save,
  Loader2,
  Building,
  MapPin,
  CheckCircle,
  AlertCircle,
  ShoppingBag,
  Minus,
  X,
  DollarSign,
  Calendar,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { toast } from "@/hooks/use-toast"

import { createTreatment, updateTreatment, deleteTreatment, type Treatment, getTreatments } from "@/lib/treatments"
import {
  getTreatmentAddons,
  createTreatmentAddon,
  updateTreatmentAddon,
  deleteTreatmentAddon,
  type TreatmentAddon,
} from "@/lib/treatment-addons"
import { getPackages, createPackage, updatePackage, deletePackage, type Package } from "@/lib/packages"
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductCategories,
  createProductCategory,
  updateProductCategory,
  type Product,
  type ProductCategory,
} from "@/lib/products"
import { getLocations, createLocation, updateLocation, deleteLocation, type Location } from "@/lib/locations"
import { getCategories, createCategory, updateCategory, deleteCategory, type Category } from "@/lib/categories"

const tabOptions = [
  { id: "treatments", label: "Treatments", icon: Sparkles },
  { id: "add-ons", label: "Add-ons", icon: Plus },
  { id: "packages", label: "Packages", icon: PackageIcon },
  { id: "products", label: "Products", icon: Building },
  { id: "categories", label: "Categories", icon: Activity },
  { id: "product-categories", label: "Product Cats", icon: Activity },
  { id: "location-management", label: "Locations", icon: Building },
]

export default function ManagementPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [packagesData, setPackagesData] = useState<Package[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [productCategories, setProductCategories] = useState<ProductCategory[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [activeTab, setActiveTab] = useState("treatments")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
    fetchAllData()
  }, [])

  const fetchAllData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      // Fetch data with error handling for each service
      const results = await Promise.allSettled([
        getTreatments(),
        getTreatmentAddons(),
        getPackages(),
        getProducts(),
        getCategories(),
        getProductCategories(),
        getLocations().then((res) => res.locations || []),
      ])

      // Extract successful results
      const [
        treatmentsResult,
        addonsResult,
        packagesResult,
        productsResult,
        categoriesResult,
        productCategoriesResult,
        locationsResult,
      ] = results

      setTreatments(treatmentsResult.status === "fulfilled" ? treatmentsResult.value : [])
      setAddons(addonsResult.status === "fulfilled" ? addonsResult.value : [])
      setPackagesData(packagesResult.status === "fulfilled" ? packagesResult.value : [])
      setProducts(productsResult.status === "fulfilled" ? productsResult.value : [])
      setCategories(categoriesResult.status === "fulfilled" ? categoriesResult.value || [] : [])
      setProductCategories(productCategoriesResult.status === "fulfilled" ? productCategoriesResult.value : [])
      setLocations(locationsResult.status === "fulfilled" ? locationsResult.value : [])

      // Log any failures but don't fail the whole operation
      results.forEach((result, index) => {
        if (result.status === "rejected") {
          console.warn(`Failed to fetch data for index ${index}:`, result.reason)
        }
      })
    } catch (err) {
      console.error("Error fetching data:", err)
      setError("Failed to load some data. Some features may be limited.")
    } finally {
      setIsLoading(false)
    }
  }

  const formatPrice = (price: number) => {
    if (!price) return "$0.00"
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const formatDuration = (minutes: number) => {
    if (!minutes) return "—"
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
    }
    return `${mins}m`
  }

  const handleLocationSettingChange = (locationId: string, field: string, value: any) => {
    console.log(`🔧 Changing location setting: ${locationId}, ${field} = ${value}`)
    setFormData((prev: any) => {
      const newFormData = {
        ...prev,
        locationSettings:
          prev.locationSettings?.map((setting: any) =>
            setting.location_id === locationId ? { ...setting, [field]: value } : setting,
          ) || [],
      }
      console.log("🔧 Updated form data:", newFormData)
      return newFormData
    })
  }

  // Package-specific helper functions
  const addTreatmentToPackage = (treatmentId: string) => {
    const selectedTreatments = formData.selectedTreatments || []
    if (selectedTreatments.find((t: any) => t.treatment_id === treatmentId)) return

    setFormData({
      ...formData,
      selectedTreatments: [...selectedTreatments, { treatment_id: treatmentId, quantity: 1 }],
    })
  }

  const updateTreatmentQuantity = (treatmentId: string, quantity: number) => {
    const selectedTreatments = formData.selectedTreatments || []
    if (quantity <= 0) {
      setFormData({
        ...formData,
        selectedTreatments: selectedTreatments.filter((t: any) => t.treatment_id !== treatmentId),
      })
      return
    }

    setFormData({
      ...formData,
      selectedTreatments: selectedTreatments.map((t: any) => (t.treatment_id === treatmentId ? { ...t, quantity } : t)),
    })
  }

  const removeTreatmentFromPackage = (treatmentId: string) => {
    const selectedTreatments = formData.selectedTreatments || []
    setFormData({
      ...formData,
      selectedTreatments: selectedTreatments.filter((t: any) => t.treatment_id !== treatmentId),
    })
  }

  const addProductToPackage = (productId: string) => {
    const selectedProducts = formData.selectedProducts || []
    if (selectedProducts.find((p: any) => p.product_id === productId)) return

    setFormData({
      ...formData,
      selectedProducts: [...selectedProducts, { product_id: productId, quantity: 1 }],
    })
  }

  const updateProductQuantity = (productId: string, quantity: number) => {
    const selectedProducts = formData.selectedProducts || []
    if (quantity <= 0) {
      setFormData({
        ...formData,
        selectedProducts: selectedProducts.filter((p: any) => p.product_id !== productId),
      })
      return
    }

    setFormData({
      ...formData,
      selectedProducts: selectedProducts.map((p: any) => (p.product_id === productId ? { ...p, quantity } : p)),
    })
  }

  const removeProductFromPackage = (productId: string) => {
    const selectedProducts = formData.selectedProducts || []
    setFormData({
      ...formData,
      selectedProducts: selectedProducts.filter((p: any) => p.product_id !== productId),
    })
  }

  const calculatePackagePricing = () => {
    const selectedTreatments = formData.selectedTreatments || []
    const selectedProducts = formData.selectedProducts || []

    let treatmentTotal = 0
    let productTotal = 0

    selectedTreatments.forEach((st: any) => {
      const treatment = treatments.find((t) => t.id === st.treatment_id)
      if (treatment) {
        treatmentTotal += treatment.base_price * st.quantity
      }
    })

    selectedProducts.forEach((sp: any) => {
      const product = products.find((p) => p.id === sp.product_id)
      if (product) {
        productTotal += product.base_retail_price * sp.quantity
      }
    })

    const individualTotal = treatmentTotal + productTotal
    const packagePrice = formData.total_price || 0
    const savings = Math.max(0, individualTotal - packagePrice)
    const savingsPercentage = individualTotal > 0 ? Math.round((savings / individualTotal) * 100) : 0

    return {
      treatmentTotal,
      productTotal,
      individualTotal,
      packagePrice,
      savings,
      savingsPercentage,
    }
  }

  const getPackageTypeDescription = () => {
    const selectedTreatments = formData.selectedTreatments || []
    const selectedProducts = formData.selectedProducts || []
    const hasServices = selectedTreatments.length > 0
    const hasProducts = selectedProducts.length > 0

    if (hasServices && hasProducts) {
      return "Complete Package (Services + Products)"
    } else if (hasServices) {
      return "Service Package (Treatments Only)"
    } else if (hasProducts) {
      return "Product Package (Products Only)"
    }
    return "Empty Package"
  }

  const getDefaultFormData = () => {
    const base = { is_active: true }
    const locationSettings = locations.map((loc) => ({
      location_id: loc.id,
      is_available: false,
      price: null,
      duration: null,
      initial_stock: 0,
      reorder_level: 5,
      location_price: null,
    }))

    switch (activeTab) {
      case "treatments":
        return {
          ...base,
          name: "",
          description: "",
          base_price: 0,
          duration: 60,
          treatment_categories: "",
          consent_required: false,
          consent_text: "",
          locationSettings,
        }
      case "add-ons":
        return {
          ...base,
          name: "",
          description: "",
          base_price: 0,
          price: 0,
          duration: 30,
          associated_treatments: [],
          consent_required: false,
          consent_text: "",
        }
      case "packages":
        return {
          ...base,
          name: "",
          description: "",
          total_price: 0,
          expires_months: 6,
          location_ids: [],
          location_prices: {},
          selectedTreatments: [],
          selectedProducts: [],
        }
      case "products":
        return {
          ...base,
          name: "",
          brand: "",
          category_id: "",
          base_retail_price: 0,
          description: "",
          sku: "",
          size_volume: "",
          unit: "piece",
          locationSettings,
        }
      case "categories":
        return {
          ...base,
          name: "",
          description: "",
          color: "#3b82f6",
          icon: "",
        }
      case "product-categories":
        return {
          ...base,
          name: "",
          description: "",
          color: "#3b82f6",
        }
      default:
        return base
    }
  }

  const handleCreate = () => {
    setSelectedItem(null)
    setFormData(getDefaultFormData())
    setCreateDialogOpen(true)
  }

  const handleEdit = async (item: any) => {
    console.log("🔍 Editing item:", item)
    setSelectedItem(item)

    // For treatments, we need to load location settings
    if (activeTab === "treatments") {
      console.log("🔍 Item location settings:", item.location_settings)

      const locationSettings = locations.map((loc) => {
        // Find existing location setting for this treatment and location
        const existingSetting = item.location_settings?.find((ls: any) => ls.location_id === loc.id)
        console.log(`🔍 Location ${loc.name} (${loc.id}): existing setting =`, existingSetting)

        return {
          location_id: loc.id,
          is_available: !!existingSetting, // Convert to boolean
          price: existingSetting?.price || null,
          duration: existingSetting?.duration || null,
          initial_stock: 0,
          reorder_level: 5,
          location_price: null,
        }
      })

      console.log("🔍 Prepared location settings:", locationSettings)

      const newFormData = {
        ...item,
        locationSettings,
        treatment_categories: item.treatment_categories || "",
      }

      console.log("🔍 Setting form data:", newFormData)
      setFormData(newFormData)
    } else if (activeTab === "products") {
      const locationSettings = locations.map((loc) => {
        // Find existing inventory for this product and location
        const existingInventory = item.location_inventory?.find((inv: any) => inv.location_id === loc.id)

        return {
          location_id: loc.id,
          is_available: !!existingInventory,
          price: null,
          duration: null,
          initial_stock: existingInventory?.current_stock || 0,
          reorder_level: existingInventory?.reorder_level || 5,
          location_price: existingInventory?.location_price || null,
        }
      })

      setFormData({
        ...item,
        locationSettings,
        category_id: item.category_id || "",
      })
    } else if (activeTab === "packages") {
      // Transform the package data for editing
      console.log("🔍 Package item for editing:", item)
      console.log("🔍 Package locations:", item.locations)

      // Extract location prices from package locations
      const locationPrices: { [key: string]: number } = {}
      if (item.locations) {
        item.locations.forEach((loc: any) => {
          console.log(`🔍 Processing location: ${loc.location_id}, custom_price: ${loc.custom_price}`)
          if (loc.custom_price !== null && loc.custom_price !== undefined) {
            locationPrices[loc.location_id] = loc.custom_price
          }
        })
      }

      console.log("🔍 Extracted location prices:", locationPrices)

      setFormData({
        ...item,
        location_ids: item.location_ids || [],
        location_prices: locationPrices,
        selectedTreatments: item.treatments || [],
        selectedProducts: item.products || [],
      })
    } else if (activeTab === "add-ons") {
      setFormData({
        ...item,
        associated_treatments: item.associated_treatments || [],
        consent_required: item.consent_required || false,
        consent_text: item.consent_text || "",
      })
    } else {
      setFormData({ ...item })
    }

    setEditDialogOpen(true)
  }

  const handleView = (item: any) => {
    setSelectedItem(item)
    setViewDialogOpen(true)
  }

  const handleDelete = (item: any) => {
    setSelectedItem(item)
    setDeleteDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const isEditing = !!selectedItem
      let result

      switch (activeTab) {
        case "treatments":
          // Debug: Log the form data before processing
          console.log("🔍 Form data before processing:", formData)
          console.log("🔍 Location settings:", formData.locationSettings)

          // Filter out only the available locations
          const availableLocationSettings =
            formData.locationSettings?.filter((setting: any) => {
              console.log(
                `🔍 Checking setting for location ${setting.location_id}: available = ${setting.is_available}`,
              )
              return setting.is_available === true
            }) || []

          console.log("🔍 Filtered available location settings:", availableLocationSettings)

          const treatmentData = {
            ...formData,
            // Make sure we pass the location settings correctly
            locationSettings: availableLocationSettings,
          }

          console.log("🔄 Submitting treatment data:", treatmentData)

          result = isEditing
            ? await updateTreatment(selectedItem.id, treatmentData)
            : await createTreatment(treatmentData)
          break
        case "add-ons":
          const addonData = {
            ...formData,
            price: formData.base_price, // Map base_price to price for addons
            associated_treatments: formData.associated_treatments || [],
          }
          result = isEditing
            ? await updateTreatmentAddon(selectedItem.id, addonData)
            : await createTreatmentAddon(addonData)
          break
        case "packages":
          console.log("🔄 Submitting package data:", formData)

          const packageData = {
            name: formData.name,
            description: formData.description,
            total_price: formData.total_price,
            expires_months: formData.expires_months,
            location_ids: formData.location_ids || [],
            location_prices: formData.location_prices || {},
            treatments: formData.selectedTreatments || [],
            products: formData.selectedProducts || [],
            is_active: formData.is_active,
          }

          console.log("🔄 Final package data:", packageData)

          result = isEditing ? await updatePackage(selectedItem.id, packageData) : await createPackage(packageData)
          break
        case "products":
          const productData = {
            ...formData,
            location_inventory:
              formData.locationSettings
                ?.filter((s: any) => s.is_available)
                .map((s: any) => ({
                  location_id: s.location_id,
                  current_stock: s.initial_stock,
                  reorder_level: s.reorder_level,
                  location_price: s.location_price,
                })) || [],
          }
          result = isEditing ? await updateProduct(selectedItem.id, productData) : await createProduct(productData)
          break
        case "categories":
          result = isEditing ? await updateCategory(selectedItem.id, formData) : await createCategory(formData)
          break
        case "product-categories":
          result = isEditing
            ? await updateProductCategory(selectedItem.id, formData)
            : await createProductCategory(formData)
          break
        case "location-management":
          result = isEditing ? await updateLocation(selectedItem.id, formData) : await createLocation(formData)
          break
      }

      toast({ title: "Success", description: `Item ${isEditing ? "updated" : "created"} successfully` })
      setCreateDialogOpen(false)
      setEditDialogOpen(false)
      await fetchAllData()
    } catch (error: any) {
      console.error("Error saving item:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save item",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedItem) return
    setIsSubmitting(true)
    try {
      switch (activeTab) {
        case "treatments":
          await deleteTreatment(selectedItem.id)
          break
        case "add-ons":
          await deleteTreatmentAddon(selectedItem.id)
          break
        case "packages":
          await deletePackage(selectedItem.id)
          break
        case "products":
          await deleteProduct(selectedItem.id)
          break
        case "categories":
          await deleteCategory(selectedItem.id)
          break
        case "product-categories":
          await deleteProductCategory(selectedItem.id)
          break
        case "location-management":
          await deleteLocation(selectedItem.id)
          break
      }
      toast({ title: "Success", description: "Item deleted successfully" })
      setDeleteDialogOpen(false)
      await fetchAllData()
    } catch (error: any) {
      console.error("Error deleting item:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to delete item",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderLocationSettings = () => (
    <Card>
      <CardHeader>
        <CardTitle>Location Availability</CardTitle>
        <CardDescription>Select where this item is available and set location-specific details.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 max-h-64 overflow-y-auto">
        {locations.map((location) => {
          const setting = formData.locationSettings?.find((ls: any) => ls.location_id === location.id)
          if (!setting) return null

          console.log(`🔍 Rendering location ${location.name}: setting =`, setting)

          return (
            <div key={location.id} className="border rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-3">
                <Checkbox
                  id={`loc-${location.id}`}
                  checked={setting.is_available}
                  onCheckedChange={(checked) => {
                    console.log(`🔧 Checkbox changed for ${location.name}: ${checked}`)
                    handleLocationSettingChange(location.id, "is_available", checked)
                  }}
                />
                <Label htmlFor={`loc-${location.id}`} className="font-medium">
                  {location.name}
                </Label>
                <span className="text-xs text-muted-foreground">
                  (Currently: {setting.is_available ? "Available" : "Not Available"})
                </span>
              </div>
              {setting.is_available && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 ml-6">
                  {activeTab === "treatments" && (
                    <>
                      <div>
                        <Label className="text-sm">Custom Price (optional)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder={`Default: ${formatPrice(formData.base_price || 0)}`}
                          value={setting.price ?? ""}
                          onChange={(e) =>
                            handleLocationSettingChange(
                              location.id,
                              "price",
                              e.target.value ? Number.parseFloat(e.target.value) : null,
                            )
                          }
                        />
                      </div>
                      <div>
                        <Label className="text-sm">Custom Duration (optional)</Label>
                        <Input
                          type="number"
                          placeholder={`Default: ${formData.duration || 0} min`}
                          value={setting.duration ?? ""}
                          onChange={(e) =>
                            handleLocationSettingChange(
                              location.id,
                              "duration",
                              e.target.value ? Number.parseInt(e.target.value) : null,
                            )
                          }
                        />
                      </div>
                    </>
                  )}
                  {activeTab === "products" && (
                    <>
                      <div>
                        <Label className="text-sm">Initial Stock</Label>
                        <Input
                          type="number"
                          min="0"
                          value={setting.initial_stock}
                          onChange={(e) =>
                            handleLocationSettingChange(
                              location.id,
                              "initial_stock",
                              e.target.value ? Number.parseInt(e.target.value) : 0,
                            )
                          }
                        />
                      </div>
                      <div>
                        <Label className="text-sm">Reorder Level</Label>
                        <Input
                          type="number"
                          min="0"
                          value={setting.reorder_level}
                          onChange={(e) =>
                            handleLocationSettingChange(
                              location.id,
                              "reorder_level",
                              e.target.value ? Number.parseInt(e.target.value) : 0,
                            )
                          }
                        />
                      </div>
                      <div className="col-span-2">
                        <Label className="text-sm">Location Price (optional)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder={`Default: ${formatPrice(formData.base_retail_price || 0)}`}
                          value={setting.location_price ?? ""}
                          onChange={(e) =>
                            handleLocationSettingChange(
                              location.id,
                              "location_price",
                              e.target.value ? Number.parseFloat(e.target.value) : null,
                            )
                          }
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )

  const renderPackageLocationSettings = () => (
    <Card>
      <CardHeader>
        <CardTitle>Location Availability & Pricing</CardTitle>
        <CardDescription>
          Select which locations will offer this package and set custom pricing if needed.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {locations.map((location) => {
          const isSelected = formData.location_ids?.includes(location.id)
          const locationPrice = formData.location_prices?.[location.id] || null

          return (
            <div key={location.id} className="border rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-3">
                <Checkbox
                  id={`pkg-loc-${location.id}`}
                  checked={isSelected}
                  onCheckedChange={(checked) => {
                    const currentIds = formData.location_ids || []
                    const currentPrices = formData.location_prices || {}

                    if (checked) {
                      // Add location
                      const newIds = [...currentIds, location.id]
                      setFormData({
                        ...formData,
                        location_ids: newIds,
                        location_prices: currentPrices,
                      })
                    } else {
                      // Remove location and its price
                      const newIds = currentIds.filter((id: string) => id !== location.id)
                      const newPrices = { ...currentPrices }
                      delete newPrices[location.id]
                      setFormData({
                        ...formData,
                        location_ids: newIds,
                        location_prices: newPrices,
                      })
                    }
                  }}
                />
                <Label htmlFor={`pkg-loc-${location.id}`} className="font-medium">
                  {location.name}
                </Label>
                {isSelected && (
                  <Badge variant="outline" className="text-xs">
                    Selected
                  </Badge>
                )}
              </div>

              {isSelected && (
                <div className="ml-6 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-sm">Custom Price (optional)</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder={`Default: ${formatPrice(formData.total_price || 0)}`}
                        value={locationPrice || ""}
                        onChange={(e) => {
                          const newPrice = e.target.value ? Number.parseFloat(e.target.value) : null
                          const currentPrices = formData.location_prices || {}
                          const newPrices = { ...currentPrices }

                          if (newPrice !== null) {
                            newPrices[location.id] = newPrice
                          } else {
                            delete newPrices[location.id]
                          }

                          console.log(`🔧 Setting custom price for ${location.name}: ${newPrice}`)
                          console.log(`🔧 Updated location prices:`, newPrices)

                          setFormData({
                            ...formData,
                            location_prices: newPrices,
                          })
                        }}
                        className="pl-10"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Leave empty to use the default package price</p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">Effective Price</Label>
                    <div className="p-2 bg-muted rounded text-sm font-medium">
                      {formatPrice(locationPrice || formData.total_price || 0)}
                    </div>
                    <p className="text-xs text-muted-foreground">{locationPrice ? "Custom price" : "Default price"}</p>
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {formData.location_ids?.length === 0 && (
          <div className="text-center py-4 text-muted-foreground">
            <MapPin className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>Select at least one location for this package</p>
          </div>
        )}
      </CardContent>
    </Card>
  )

  const renderPackageTreatmentsSection = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          Treatments & Services
        </CardTitle>
        <CardDescription>Add spa treatments and services to your package (optional)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Add Treatment</Label>
          <Select
            onValueChange={(value) => {
              addTreatmentToPackage(value)
              // Reset the select value to show placeholder again
              const selectElement = document.querySelector("[data-treatment-select]") as HTMLSelectElement
              if (selectElement) {
                selectElement.value = ""
              }
            }}
          >
            <SelectTrigger data-treatment-select>
              <SelectValue placeholder="Select a treatment to add..." />
            </SelectTrigger>
            <SelectContent>
              {treatments
                .filter((t) => !(formData.selectedTreatments || []).find((st: any) => st.treatment_id === t.id))
                .map((treatment) => (
                  <SelectItem key={treatment.id} value={treatment.id}>
                    {treatment.name} - ${treatment.base_price} ({treatment.duration} min)
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        {(formData.selectedTreatments || []).length > 0 && (
          <div className="space-y-2">
            <Label>Selected Treatments</Label>
            <div className="space-y-2">
              {(formData.selectedTreatments || []).map((st: any) => {
                const treatment = treatments.find((t) => t.id === st.treatment_id)
                if (!treatment) return null

                return (
                  <div key={st.treatment_id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium">{treatment.name}</div>
                      <div className="text-sm text-muted-foreground">
                        ${treatment.base_price} × {st.quantity} = ${(treatment.base_price * st.quantity).toFixed(2)}
                        <span className="ml-2">({treatment.duration} min each)</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault()
                          updateTreatmentQuantity(st.treatment_id, st.quantity - 1)
                        }}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-8 text-center">{st.quantity}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault()
                          updateTreatmentQuantity(st.treatment_id, st.quantity + 1)
                        }}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault()
                          removeTreatmentFromPackage(st.treatment_id)
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )

  const renderPackageProductsSection = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5" />
          Products & Retail Items
        </CardTitle>
        <CardDescription>Add retail products to your package (optional)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Add Product</Label>
          <Select
            onValueChange={(value) => {
              addProductToPackage(value)
              // Reset the select value to show placeholder again
              const selectElement = document.querySelector("[data-product-select]") as HTMLSelectElement
              if (selectElement) {
                selectElement.value = ""
              }
            }}
          >
            <SelectTrigger data-product-select>
              <SelectValue placeholder="Select a product to add..." />
            </SelectTrigger>
            <SelectContent>
              {products
                .filter((p) => !(formData.selectedProducts || []).find((sp: any) => sp.product_id === p.id))
                .map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name} - ${product.base_retail_price}
                    {product.size_volume && ` (${product.size_volume})`}
                    {product.brand && ` - ${product.brand}`}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        {(formData.selectedProducts || []).length > 0 && (
          <div className="space-y-2">
            <Label>Selected Products</Label>
            <div className="space-y-2">
              {(formData.selectedProducts || []).map((sp: any) => {
                const product = products.find((p) => p.id === sp.product_id)
                if (!product) return null

                return (
                  <div key={sp.product_id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium">{product.name}</div>
                      <div className="text-sm text-muted-foreground">
                        ${product.base_retail_price} × {sp.quantity} = $
                        {(product.base_retail_price * sp.quantity).toFixed(2)}
                        {product.brand && <span className="ml-2">by {product.brand}</span>}
                        {product.size_volume && <span className="ml-2">({product.size_volume})</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault()
                          updateProductQuantity(sp.product_id, sp.quantity - 1)
                        }}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-8 text-center">{sp.quantity}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault()
                          updateProductQuantity(sp.product_id, sp.quantity + 1)
                        }}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault()
                          removeProductFromPackage(sp.product_id)
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )

  const renderPackagePricingSection = () => {
    const pricing = calculatePackagePricing()
    const selectedTreatments = formData.selectedTreatments || []
    const selectedProducts = formData.selectedProducts || []

    if (selectedTreatments.length === 0 && selectedProducts.length === 0) {
      return null
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Pricing Summary</CardTitle>
          <CardDescription>{getPackageTypeDescription()}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold">${pricing.individualTotal.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Individual Total</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold">${pricing.packagePrice.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Package Price</div>
            </div>
            <div className="text-center p-4 border rounded-lg bg-green-50">
              <div className="text-2xl font-bold text-green-600">${pricing.savings.toFixed(2)}</div>
              <div className="text-sm text-green-600">Savings ({pricing.savingsPercentage}%)</div>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {pricing.treatmentTotal > 0 && (
              <div className="flex justify-between">
                <span>Treatments Total:</span>
                <span className="font-medium">${pricing.treatmentTotal.toFixed(2)}</span>
              </div>
            )}
            {pricing.productTotal > 0 && (
              <div className="flex justify-between">
                <span>Products Total:</span>
                <span className="font-medium">${pricing.productTotal.toFixed(2)}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    )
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
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="base_price">Price *</Label>
                <Input
                  id="base_price"
                  type="number"
                  step="0.01"
                  value={formData.base_price ?? ""}
                  onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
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
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes) *</Label>
                <Input
                  id="duration"
                  type="number"
                  value={formData.duration ?? ""}
                  onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="treatment_categories">Category</Label>
                <Select
                  value={formData.treatment_categories || "none"}
                  onValueChange={(value) =>
                    setFormData({ ...formData, treatment_categories: value === "none" ? null : value })
                  }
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
            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
            {locations.length > 0 && renderLocationSettings()}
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
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="base_price">Price *</Label>
                <Input
                  id="base_price"
                  type="number"
                  step="0.01"
                  value={formData.base_price ?? ""}
                  onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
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
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="duration">Duration (minutes) *</Label>
              <Input
                id="duration"
                type="number"
                value={formData.duration ?? ""}
                onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                required
              />
            </div>

            {/* Treatment Association Section */}
            <Card>
              <CardHeader>
                <CardTitle>Treatment Association</CardTitle>
                <CardDescription>
                  Select which treatments this add-on can be used with. Leave empty for all treatments.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-48 overflow-y-auto">
                  {treatments.map((treatment) => (
                    <div key={treatment.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`addon-treatment-${treatment.id}`}
                        checked={formData.associated_treatments?.includes(treatment.id) || false}
                        onCheckedChange={(checked) => {
                          const currentTreatments = formData.associated_treatments || []
                          const newTreatments = checked
                            ? [...currentTreatments, treatment.id]
                            : currentTreatments.filter((id: string) => id !== treatment.id)
                          setFormData({ ...formData, associated_treatments: newTreatments })
                        }}
                      />
                      <Label htmlFor={`addon-treatment-${treatment.id}`} className="text-sm">
                        {treatment.name}
                      </Label>
                    </div>
                  ))}
                </div>
                {treatments.length === 0 && (
                  <div className="text-center py-4 text-muted-foreground">
                    No treatments available. Create treatments first to associate them with add-ons.
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex items-center space-x-2">
              <Switch
                id="consent_required"
                checked={formData.consent_required || false}
                onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
              />
              <Label htmlFor="consent_required">Requires Special Consent</Label>
            </div>

            {formData.consent_required && (
              <div className="space-y-2">
                <Label htmlFor="consent_text">Consent Text</Label>
                <Textarea
                  id="consent_text"
                  value={formData.consent_text || ""}
                  onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                  placeholder="I understand that this add-on involves... Please confirm your consent."
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  This text will be shown to clients during booking and they must agree before proceeding.
                </p>
              </div>
            )}

            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </>
        )
      case "packages":
        return (
          <>
            {/* Package Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Package Name *</Label>
                <Input
                  id="name"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="total_price">Package Price *</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="total_price"
                    type="number"
                    step="0.01"
                    value={formData.total_price ?? ""}
                    onChange={(e) => setFormData({ ...formData, total_price: Number.parseFloat(e.target.value) || 0 })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expires_months">Expires After (Months) *</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="expires_months"
                    type="number"
                    min="1"
                    max="60"
                    value={formData.expires_months ?? ""}
                    onChange={(e) => setFormData({ ...formData, expires_months: Number.parseInt(e.target.value) || 0 })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2 pt-8">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>

            {/* Package Type Indicator */}
            {((formData.selectedTreatments || []).length > 0 || (formData.selectedProducts || []).length > 0) && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{getPackageTypeDescription()}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {(formData.selectedTreatments || []).length} treatment
                    {(formData.selectedTreatments || []).length !== 1 ? "s" : ""} +{" "}
                    {(formData.selectedProducts || []).length} product
                    {(formData.selectedProducts || []).length !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            )}

            {/* Treatments Section */}
            {renderPackageTreatmentsSection()}

            {/* Products Section */}
            {renderPackageProductsSection()}

            {/* Pricing Summary */}
            {renderPackagePricingSection()}

            {/* Location Settings */}
            {locations.length > 0 && renderPackageLocationSettings()}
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
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="brand">Brand</Label>
                <Input
                  id="brand"
                  value={formData.brand || ""}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="base_retail_price">Base Price *</Label>
                <Input
                  id="base_retail_price"
                  type="number"
                  step="0.01"
                  value={formData.base_retail_price ?? ""}
                  onChange={(e) =>
                    setFormData({ ...formData, base_retail_price: Number.parseFloat(e.target.value) || 0 })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sku">SKU</Label>
                <Input
                  id="sku"
                  value={formData.sku || ""}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="size_volume">Size/Volume</Label>
                <Input
                  id="size_volume"
                  value={formData.size_volume || ""}
                  onChange={(e) => setFormData({ ...formData, size_volume: e.target.value })}
                  placeholder="e.g., 50ml, 100g, Large"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit</Label>
                <Select
                  value={formData.unit || "piece"}
                  onValueChange={(value) => setFormData({ ...formData, unit: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="piece">Piece</SelectItem>
                    <SelectItem value="bottle">Bottle</SelectItem>
                    <SelectItem value="tube">Tube</SelectItem>
                    <SelectItem value="jar">Jar</SelectItem>
                    <SelectItem value="box">Box</SelectItem>
                    <SelectItem value="pack">Pack</SelectItem>
                    <SelectItem value="ml">ML</SelectItem>
                    <SelectItem value="oz">OZ</SelectItem>
                    <SelectItem value="g">Grams</SelectItem>
                    <SelectItem value="kg">Kilograms</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="category_id">Category</Label>
                <Select
                  value={formData.category_id || "none"}
                  onValueChange={(value) => setFormData({ ...formData, category_id: value === "none" ? null : value })}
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
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
            {locations.length > 0 && renderLocationSettings()}
          </>
        )
      case "categories":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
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
              <Label htmlFor="icon">Icon (optional)</Label>
              <Input
                id="icon"
                value={formData.icon || ""}
                onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                placeholder="e.g., ✨"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </>
        )
      case "product-categories":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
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
            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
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
      const matchesSearch =
        treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = selectedCategory === "all" || treatment.treatment_categories === selectedCategory
      return matchesSearch && matchesCategory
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
                  <TableHead>Locations</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTreatments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="text-muted-foreground">No treatments found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTreatments.map((treatment) => {
                    // Get assigned locations for this treatment
                    const assignedLocations = treatment.location_settings?.filter((ls) => ls.is_available) || []
                    const locationNames = assignedLocations.map((ls) => {
                      const location = locations.find((loc) => loc.id === ls.location_id)
                      return location ? location.name : "Unknown"
                    })

                    return (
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
                          <div className="flex flex-col gap-1">
                            {assignedLocations.length === 0 ? (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <AlertCircle className="h-3 w-3" />
                                <span className="text-xs">No locations</span>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-1 text-green-600">
                                  <CheckCircle className="h-3 w-3" />
                                  <span className="text-xs font-medium">
                                    {assignedLocations.length} location{assignedLocations.length > 1 ? "s" : ""}
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {locationNames.slice(0, 2).map((name, index) => (
                                    <Badge key={index} variant="outline" className="text-xs px-1 py-0">
                                      <MapPin className="h-2 w-2 mr-1" />
                                      {name}
                                    </Badge>
                                  ))}
                                  {locationNames.length > 2 && (
                                    <Badge variant="outline" className="text-xs px-1 py-0">
                                      +{locationNames.length - 2} more
                                    </Badge>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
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
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderAddonsTab = () => {
    const filteredAddons = addons.filter(
      (addon) =>
        addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        addon.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search add-ons..."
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
                  <TableHead>Duration</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Associated Treatments</TableHead>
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
                  filteredAddons.map((addon) => {
                    // Get associated treatments for this addon
                    const associatedTreatments = addon.associated_treatments || []
                    const treatmentNames = associatedTreatments
                      .map((treatmentId: string) => {
                        const treatment = treatments.find((t) => t.id === treatmentId)
                        return treatment ? treatment.name : "Unknown"
                      })
                      .filter((name) => name !== "Unknown")

                    return (
                      <TableRow key={addon.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{addon.name}</div>
                            {addon.description && (
                              <div className="text-sm text-muted-foreground line-clamp-1">{addon.description}</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{formatDuration(addon.duration)}</TableCell>
                        <TableCell>{formatPrice(addon.base_price || addon.price || 0)}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            {associatedTreatments.length === 0 ? (
                              <div className="flex items-center gap-1 text-blue-600">
                                <Sparkles className="h-3 w-3" />
                                <span className="text-xs font-medium">All treatments</span>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-1 text-green-600">
                                  <CheckCircle className="h-3 w-3" />
                                  <span className="text-xs font-medium">
                                    {associatedTreatments.length} treatment{associatedTreatments.length > 1 ? "s" : ""}
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {treatmentNames.slice(0, 2).map((name, index) => (
                                    <Badge key={index} variant="outline" className="text-xs px-1 py-0">
                                      <Sparkles className="h-2 w-2 mr-1" />
                                      {name}
                                    </Badge>
                                  ))}
                                  {treatmentNames.length > 2 && (
                                    <Badge variant="outline" className="text-xs px-1 py-0">
                                      +{treatmentNames.length - 2} more
                                    </Badge>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {addon.consent_required ? (
                            <Badge variant="destructive" className="text-xs">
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
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderPackagesTab = () => {
    const filteredPackages = packagesData.filter(
      (pkg) =>
        pkg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pkg.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search packages..."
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
                  <TableHead>Type</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPackages.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="text-muted-foreground">No packages found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPackages.map((pkg) => {
                    const treatmentCount = pkg.treatments?.length || 0
                    const productCount = pkg.products?.length || 0
                    const packageType =
                      treatmentCount > 0 && productCount > 0
                        ? "Complete"
                        : treatmentCount > 0
                          ? "Service"
                          : productCount > 0
                            ? "Product"
                            : "Empty"

                    return (
                      <TableRow key={pkg.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{pkg.name}</div>
                            {pkg.description && (
                              <div className="text-sm text-muted-foreground line-clamp-1">{pkg.description}</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`text-xs ${
                              packageType === "Complete"
                                ? "border-purple-200 text-purple-700 bg-purple-50"
                                : packageType === "Service"
                                  ? "border-blue-200 text-blue-700 bg-blue-50"
                                  : packageType === "Product"
                                    ? "border-green-200 text-green-700 bg-green-50"
                                    : "border-gray-200 text-gray-700 bg-gray-50"
                            }`}
                          >
                            {packageType === "Complete" && <PackageIcon className="h-3 w-3 mr-1" />}
                            {packageType === "Service" && <Sparkles className="h-3 w-3 mr-1" />}
                            {packageType === "Product" && <ShoppingBag className="h-3 w-3 mr-1" />}
                            {packageType}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatPrice(pkg.total_price)}</TableCell>
                        <TableCell>{pkg.expires_months} months</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {treatmentCount > 0 && (
                              <div className="flex items-center gap-1">
                                <Sparkles className="h-3 w-3" />
                                <span>
                                  {treatmentCount} treatment{treatmentCount > 1 ? "s" : ""}
                                </span>
                              </div>
                            )}
                            {productCount > 0 && (
                              <div className="flex items-center gap-1">
                                <ShoppingBag className="h-3 w-3" />
                                <span>
                                  {productCount} product{productCount > 1 ? "s" : ""}
                                </span>
                              </div>
                            )}
                            {treatmentCount === 0 && productCount === 0 && (
                              <span className="text-muted-foreground">No items</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={pkg.is_active ? "default" : "secondary"}>
                            {pkg.is_active ? "Active" : "Inactive"}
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
                              <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(pkg)}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive cursor-pointer"
                                onClick={() => handleDelete(pkg)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderProductsTab = () => {
    const filteredProducts = products.filter(
      (product) =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.brand?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.sku?.toLowerCase().includes(searchTerm.toLowerCase()),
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
                  <TableHead>Brand</TableHead>
                  <TableHead>Size</TableHead>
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
                          <div className="text-sm text-muted-foreground">{product.sku}</div>
                        </div>
                      </TableCell>
                      <TableCell>{product.brand}</TableCell>
                      <TableCell>
                        {product.size_volume ? `${product.size_volume} ${product.unit}` : `${product.unit}`}
                      </TableCell>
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
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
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

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 sm:grid-cols-7">
            {tabOptions.map((tab) => {
              const Icon = tab.icon
              return (
                <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-2 text-xs xl:text-sm">
                  <Icon className="h-4 w-4" />
                  <span className="hidden md:inline">{tab.label}</span>
                </TabsTrigger>
              )
            })}
          </TabsList>
        </Tabs>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-destructive mb-4">{error}</p>
              <Button onClick={fetchAllData}>Try Again</Button>
            </CardContent>
          </Card>
        ) : (
          renderTabContent()
        )}

        <Dialog
          open={createDialogOpen || editDialogOpen}
          onOpenChange={(open) => {
            if (!open) {
              setCreateDialogOpen(false)
              setEditDialogOpen(false)
            }
          }}
        >
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {selectedItem ? "Edit" : "Create"} {tabOptions.find((tab) => tab.id === activeTab)?.label.slice(0, -1)}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 pt-4">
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
                  {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  {selectedItem ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone and will permanently delete "{selectedItem?.name}".
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={isSubmitting}
              >
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  )
}
