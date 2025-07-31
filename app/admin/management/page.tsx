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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import {
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Activity,
  PackageIcon,
  Sparkles,
  Building,
  ShoppingBag,
  Minus,
  X,
  DollarSign,
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
} from "lucide-react"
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
  deleteProductCategory,
  type Product,
  type ProductCategory,
} from "@/lib/products"
import { getCategories, createCategory, updateCategory, deleteCategory, type Category } from "@/lib/categories"
import { getPromotions, createPromotion, updatePromotion, deletePromotion, type Promotion } from "@/lib/promotions"
import { getLocations, type Location } from "@/lib/locations"
import { DashboardLayout } from "@/components/dashboard-layout"

const tabOptions = [
  { id: "treatments", label: "Treatments", icon: Sparkles },
  { id: "add-ons", label: "Add-ons", icon: Plus },
  { id: "packages", label: "Packages", icon: PackageIcon },
  { id: "products", label: "Products", icon: Building },
  { id: "promotions", label: "Promotions", icon: DollarSign },
  { id: "categories", label: "Categories", icon: Activity },
  { id: "product-categories", label: "Product Cats", icon: Activity },
]

export default function ManagementPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [packagesData, setPackagesData] = useState<Package[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [productCategories, setProductCategories] = useState<ProductCategory[]>([])
  const [promotions, setPromotions] = useState<Promotion[]>([])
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
        getPromotions(),
        getLocations(),
      ])

      // Extract successful results
      const [
        treatmentsResult,
        addonsResult,
        packagesResult,
        productsResult,
        categoriesResult,
        productCategoriesResult,
        promotionsResult,
        locationsResult,
      ] = results

      setTreatments(treatmentsResult.status === "fulfilled" ? treatmentsResult.value : [])
      setAddons(addonsResult.status === "fulfilled" ? addonsResult.value : [])
      setPackagesData(packagesResult.status === "fulfilled" ? packagesResult.value : [])
      setProducts(productsResult.status === "fulfilled" ? productsResult.value : [])
      setCategories(categoriesResult.status === "fulfilled" ? categoriesResult.value || [] : [])
      setProductCategories(productCategoriesResult.status === "fulfilled" ? productCategoriesResult.value : [])
      setPromotions(promotionsResult.status === "fulfilled" ? promotionsResult.value : [])
      setLocations(locationsResult.status === "fulfilled" ? locationsResult.value.locations || [] : [])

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
      const currentSettings = prev.location_settings || []
      const existingSettingIndex = currentSettings.findIndex((ls: any) => ls.location_id === locationId)

      if (existingSettingIndex >= 0) {
        // Update existing setting
        const updatedSettings = [...currentSettings]
        updatedSettings[existingSettingIndex] = {
          ...updatedSettings[existingSettingIndex],
          [field]: value,
        }
        return {
          ...prev,
          location_settings: updatedSettings,
        }
      } else {
        // Create new setting
        const newSetting = {
          location_id: locationId,
          is_available: true,
          price: field === "price" ? value : null,
          duration_minutes: field === "duration_minutes" ? value : null,
        }
        return {
          ...prev,
          location_settings: [...currentSettings, newSetting],
        }
      }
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
        }
      case "add-ons":
        return {
          ...base,
          name: "",
          description: "",
          base_price: 0,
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
      case "promotions":
        return {
          ...base,
          name: "",
          description: "",
          treatment_id: "",
          is_first_time_only: true,
          max_uses_per_client: 1,
          expires_at: "",
          location_pricing: [],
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

  // Update the handleEdit function to properly load location settings
  const handleEdit = async (item: any) => {
    console.log("🔍 Editing item:", item)
    setSelectedItem(item)

    // For treatments, we need to load location settings
    if (activeTab === "treatments") {
      console.log("🔍 Item location settings:", item.location_settings)

      // Transform location_settings to the format expected by the form
      const locationSettings = (item.location_settings || []).map((ls: any) => ({
        location_id: ls.location_id,
        is_available: true, // If it exists in location_settings, it's available
        price: ls.price,
        duration_minutes: ls.duration || ls.duration_minutes,
      }))

      console.log("🔍 Transformed location settings:", locationSettings)

      const newFormData = {
        ...item,
        treatment_categories: item.treatment_categories || "",
        location_settings: locationSettings,
      }

      console.log("🔍 Setting form data:", newFormData)
      setFormData(newFormData)
    } else if (activeTab === "products") {
      setFormData({
        ...item,
        category_id: item.category_id || "",
      })
    } else if (activeTab === "packages") {
      // Transform the package data for editing
      console.log("🔍 Package item for editing:", item)
      console.log("🔍 Package locations:", item.locations)

      // Extract location prices from package locations
      const locationPrices: { [key: string]: number } = {}
      const locationIds: string[] = []

      if (item.locations) {
        item.locations.forEach((loc: any) => {
          console.log(`🔍 Processing location: ${loc.location_id}, custom_price: ${loc.custom_price}`)
          locationIds.push(loc.location_id)
          if (loc.custom_price !== null && loc.custom_price !== undefined) {
            locationPrices[loc.location_id] = loc.custom_price
          }
        })
      }

      console.log("🔍 Extracted location prices:", locationPrices)
      console.log("🔍 Extracted location IDs:", locationIds)

      setFormData({
        ...item,
        location_ids: locationIds,
        location_prices: locationPrices,
        selectedTreatments: item.treatments || [],
        selectedProducts: item.products || [],
      })
    } else if (activeTab === "add-ons") {
      console.log("🔍 Editing addon:", item)
      console.log("🔍 Addon associated_treatments:", item.associated_treatments)

      // Ensure associated_treatments is always an array and log it
      const associatedTreatments = Array.isArray(item.associated_treatments)
        ? item.associated_treatments
        : item.associated_treatments
          ? [item.associated_treatments]
          : []

      console.log("🔍 Processed associated_treatments:", associatedTreatments)
      console.log(
        "🔍 Available treatments:",
        treatments.map((t) => ({ id: t.id, name: t.name })),
      )

      setFormData({
        ...item,
        associated_treatments: associatedTreatments,
        consent_required: item.consent_required || false,
        consent_text: item.consent_text || "",
      })

      console.log("🔍 Final form data for addon:", {
        ...item,
        associated_treatments: associatedTreatments,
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

          const treatmentData = {
            ...formData,
          }

          console.log("🔄 Submitting treatment data:", treatmentData)

          result = isEditing
            ? await updateTreatment(selectedItem.id, treatmentData)
            : await createTreatment(treatmentData)
          break
        case "add-ons":
          console.log("🔄 Submitting addon data:", formData)

          const addonData = {
            ...formData,
            associated_treatments: formData.associated_treatments || [],
          }

          console.log("🔄 Final addon data:", addonData)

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
        case "promotions":
          console.log("🔄 Submitting promotion data:", formData)

          const promotionData = {
            name: formData.name,
            description: formData.description,
            treatment_id: formData.treatment_id,
            is_first_time_only: formData.is_first_time_only,
            max_uses_per_client: formData.max_uses_per_client,
            expires_at: formData.expires_at,
            location_pricing: formData.location_pricing || [],
          }

          console.log("🔄 Final promotion data:", promotionData)

          result = isEditing
            ? await updatePromotion(selectedItem.id, promotionData)
            : await createPromotion(promotionData)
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
        case "promotions":
          await deletePromotion(selectedItem.id)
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
                <Badge variant="outline" className="text-xs">
                  {location.city}, {location.state}
                </Badge>
                {isSelected && (
                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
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
                <Label htmlFor="base_price">Base Price *</Label>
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

            {/* Consent Section */}
            <div className="space-y-4 border-t pt-4">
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
                    placeholder="I understand that this treatment involves... Please confirm your consent."
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground">
                    This text will be shown to clients during booking and they must agree before proceeding.
                  </p>
                </div>
              )}
            </div>

            {/* Location Settings */}
            {locations.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Location Availability & Pricing</CardTitle>
                  <CardDescription>
                    Configure which locations offer this treatment and set custom pricing or duration if needed.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {locations
                    .filter((location) => location.is_active)
                    .map((location) => {
                      // Find existing location setting or create default
                      const existingSetting = (formData.location_settings || []).find(
                        (ls: any) => ls.location_id === location.id,
                      )
                      // If there's an existing setting, it means this location is enabled
                      const isEnabled = !!existingSetting
                      const customPrice = existingSetting?.price || null
                      const customDuration = existingSetting?.duration_minutes || null

                      console.log(`🔍 Location ${location.name}: enabled=${isEnabled}, setting=`, existingSetting)

                      return (
                        <div key={location.id} className="border rounded-lg p-4">
                          <div className="flex items-center space-x-2 mb-3">
                            <Checkbox
                              id={`treatment-loc-${location.id}`}
                              checked={isEnabled}
                              onCheckedChange={(checked) => {
                                console.log(`🔧 Location ${location.name} checked: ${checked}`)
                                const currentSettings = formData.location_settings || []
                                const otherSettings = currentSettings.filter(
                                  (ls: any) => ls.location_id !== location.id,
                                )

                                if (checked) {
                                  // Add or enable location
                                  const newSetting = {
                                    location_id: location.id,
                                    is_available: true,
                                    price: customPrice,
                                    duration_minutes: customDuration,
                                  }
                                  console.log(`🔧 Adding location setting:`, newSetting)
                                  setFormData({
                                    ...formData,
                                    location_settings: [...otherSettings, newSetting],
                                  })
                                } else {
                                  // Remove location setting
                                  console.log(`🔧 Removing location setting for ${location.name}`)
                                  setFormData({
                                    ...formData,
                                    location_settings: otherSettings,
                                  })
                                }
                              }}
                            />
                            <Label htmlFor={`treatment-loc-${location.id}`} className="font-medium">
                              {location.name}
                            </Label>
                            <Badge variant="outline" className="text-xs">
                              {location.city}, {location.state}
                            </Badge>
                            {isEnabled && (
                              <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                                Available
                              </Badge>
                            )}
                          </div>

                          {isEnabled && (
                            <div className="ml-6 grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="space-y-2">
                                <Label className="text-sm">Custom Price (optional)</Label>
                                <div className="relative">
                                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                  <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder={`Base: ${formatPrice(formData.base_price || 0)}`}
                                    value={customPrice || ""}
                                    onChange={(e) => {
                                      const newPrice = e.target.value ? Number.parseFloat(e.target.value) : null
                                      handleLocationSettingChange(location.id, "price", newPrice)
                                    }}
                                    className="pl-10"
                                  />
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  Leave empty to use base price (${formData.base_price || 0})
                                </p>
                              </div>

                              <div className="space-y-2">
                                <Label className="text-sm">Custom Duration (optional)</Label>
                                <div className="relative">
                                  <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                  <Input
                                    type="number"
                                    min="0"
                                    placeholder={`Base: ${formData.duration || 0} min`}
                                    value={customDuration || ""}
                                    onChange={(e) => {
                                      const newDuration = e.target.value ? Number.parseInt(e.target.value) : null
                                      handleLocationSettingChange(location.id, "duration_minutes", newDuration)
                                    }}
                                    className="pl-10"
                                  />
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  Leave empty to use base duration ({formData.duration || 0} min)
                                </p>
                              </div>

                              {/* Show effective pricing */}
                              <div className="md:col-span-2 mt-2 p-2 bg-muted rounded text-sm">
                                <div className="flex justify-between items-center">
                                  <span>Effective Price:</span>
                                  <span className="font-medium">
                                    {formatPrice(customPrice || formData.base_price || 0)}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center">
                                  <span>Effective Duration:</span>
                                  <span className="font-medium">
                                    {customDuration || formData.duration || 0} minutes
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}

                  {locations.filter((l) => l.is_active).length === 0 && (
                    <div className="text-center py-4 text-muted-foreground">
                      <Building className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No active locations found. Please activate locations first.</p>
                    </div>
                  )}

                  {/* Summary */}
                  {(formData.location_settings || []).length > 0 && (
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="text-sm font-medium text-blue-900 mb-1">Availability Summary</div>
                      <div className="text-xs text-blue-700">
                        This treatment will be available at {(formData.location_settings || []).length} location
                        {(formData.location_settings || []).length !== 1 ? "s" : ""}.
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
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
                  {treatments.length === 0 && (
                    <div className="text-center py-4 text-muted-foreground">
                      No treatments available. Create treatments first to associate them with add-ons.
                    </div>
                  )}
                </div>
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
                  onChange={(checked) => setFormData({ ...formData, is_active: checked })}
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
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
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
      case "promotions":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Promotion Name *</Label>
                <Input
                  id="name"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="treatment_id">Treatment *</Label>
                <Select
                  value={formData.treatment_id || ""}
                  onValueChange={(value) => {
                    // Clear location pricing when treatment changes
                    setFormData({
                      ...formData,
                      treatment_id: value,
                      location_pricing: [], // Reset locations when treatment changes
                    })
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select treatment" />
                  </SelectTrigger>
                  <SelectContent>
                    {treatments.map((treatment) => (
                      <SelectItem key={treatment.id} value={treatment.id}>
                        {treatment.name} - {formatPrice(treatment.base_price)}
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
                rows={3}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="max_uses_per_client">Max Uses Per Client</Label>
                <Input
                  id="max_uses_per_client"
                  type="number"
                  min="1"
                  value={formData.max_uses_per_client ?? ""}
                  onChange={(e) =>
                    setFormData({ ...formData, max_uses_per_client: Number.parseInt(e.target.value) || 1 })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expires_at">Expires On (Optional)</Label>
                <Input
                  id="expires_at"
                  type="date"
                  value={formData.expires_at ? formData.expires_at.split("T")[0] : ""}
                  onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                />
              </div>
              <div className="flex items-center space-x-2 pt-8">
                <Switch
                  id="is_first_time_only"
                  checked={formData.is_first_time_only ?? true}
                  onChange={(checked) => setFormData({ ...formData, is_first_time_only: checked })}
                />
                <Label htmlFor="is_first_time_only">First-time clients only</Label>
              </div>
            </div>

            {/* Location Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>Location Pricing</CardTitle>
                <CardDescription>Set promotional prices for locations that offer this treatment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Add Location</Label>
                  <Select
                    onValueChange={(locationId) => {
                      const currentPricing = formData.location_pricing || []
                      if (currentPricing.find((lp) => lp.location_id === locationId)) return

                      setFormData({
                        ...formData,
                        location_pricing: [...currentPricing, { location_id: locationId, promotional_price: 0 }],
                      })
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select location to add..." />
                    </SelectTrigger>
                    <SelectContent>
                      {formData.treatment_id ? (
                        (() => {
                          // Get the selected treatment
                          const selectedTreatment = treatments.find((t) => t.id === formData.treatment_id)

                          // Filter locations that are:
                          // 1. Active
                          // 2. Not already added to pricing
                          // 3. Offer the selected treatment (based on treatment's location_settings)
                          const availableLocations = locations.filter((location) => {
                            // Must be active
                            if (!location.is_active) return false

                            // Must not already be in pricing
                            if ((formData.location_pricing || []).find((lp) => lp.location_id === location.id))
                              return false

                            // Check if this location offers the selected treatment
                            if (selectedTreatment?.location_settings) {
                              const locationSetting = selectedTreatment.location_settings.find(
                                (ls: any) => ls.location_id === location.id,
                              )
                              // Location must have settings for this treatment and be enabled
                              return locationSetting && locationSetting.is_enabled !== false
                            }

                            // If no location settings exist, assume all active locations offer the treatment
                            return true
                          })

                          if (availableLocations.length === 0) {
                            return (
                              <SelectItem value="no-locations" disabled>
                                No active locations offer this treatment
                              </SelectItem>
                            )
                          }

                          return availableLocations.map((location) => (
                            <SelectItem key={location.id} value={location.id}>
                              {location.name} - {location.city}, {location.state}
                            </SelectItem>
                          ))
                        })()
                      ) : (
                        <SelectItem value="no-treatment" disabled>
                          Select a treatment first
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  {!formData.treatment_id && (
                    <p className="text-xs text-muted-foreground">
                      Please select a treatment first to see available locations
                    </p>
                  )}
                  {formData.treatment_id && locations.filter((l) => l.is_active).length === 0 && (
                    <p className="text-xs text-destructive">
                      No active locations found. Please activate locations first.
                    </p>
                  )}
                </div>

                {(formData.location_pricing || []).map((lp) => {
                  const location = locations.find((l) => l.id === lp.location_id)
                  const selectedTreatment = treatments.find((t) => t.id === formData.treatment_id)

                  // Get the regular price for this treatment at this location
                  let regularPrice = selectedTreatment?.base_price || 0
                  if (selectedTreatment?.location_settings) {
                    const locationSetting = selectedTreatment.location_settings.find(
                      (ls: any) => ls.location_id === lp.location_id,
                    )
                    if (locationSetting?.custom_price) {
                      regularPrice = locationSetting.custom_price
                    }
                  }

                  return (
                    <div key={lp.location_id} className="flex items-center gap-4 p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{location?.name || "Unknown Location"}</div>
                        <div className="text-sm text-muted-foreground">
                          {location?.city}, {location?.state}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Regular price: {formatPrice(regularPrice)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max={regularPrice} // Don't allow promotional price higher than regular
                          value={lp.promotional_price}
                          onChange={(e) => {
                            const newPrice = Number.parseFloat(e.target.value) || 0
                            setFormData({
                              ...formData,
                              location_pricing: (formData.location_pricing || []).map((pricing) =>
                                pricing.location_id === lp.location_id
                                  ? { ...pricing, promotional_price: newPrice }
                                  : pricing,
                              ),
                            })
                          }}
                          className="w-24"
                          placeholder="0.00"
                        />
                      </div>
                      <div className="text-sm text-green-600 font-medium min-w-[80px]">
                        {lp.promotional_price > 0 && regularPrice > 0 ? (
                          <span>
                            Save {formatPrice(regularPrice - lp.promotional_price)}
                            <br />
                            <span className="text-xs">
                              ({Math.round(((regularPrice - lp.promotional_price) / regularPrice) * 100)}% off)
                            </span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">Set price</span>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            location_pricing: (formData.location_pricing || []).filter(
                              (pricing) => pricing.location_id !== lp.location_id,
                            ),
                          })
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )
                })}

                {(formData.location_pricing || []).length === 0 && (
                  <div className="text-center py-4 text-muted-foreground">
                    <Building className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>
                      {formData.treatment_id
                        ? "Add at least one location with promotional pricing"
                        : "Select a treatment first to add locations"}
                    </p>
                  </div>
                )}

                {/* Summary of promotion coverage */}
                {formData.treatment_id && (formData.location_pricing || []).length > 0 && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="text-sm font-medium text-blue-900 mb-1">Promotion Summary</div>
                    <div className="text-xs text-blue-700">
                      This promotion will be available at {(formData.location_pricing || []).length} location
                      {(formData.location_pricing || []).length !== 1 ? "s" : ""} for the treatment "
                      {treatments.find((t) => t.id === formData.treatment_id)?.name}".
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )
    }
  }

  const renderAddonsTab = () => {
    const filteredAddons = addons.filter((addon) => {
      const searchTermLower = searchTerm.toLowerCase()
      return (
        addon.name.toLowerCase().includes(searchTermLower) || addon.description?.toLowerCase().includes(searchTermLower)
      )
    })

    return (
      <div className="space-y-6">
        <div className="relative">
          <Input
            type="search"
            placeholder="Search add-ons..."
            className="max-w-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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
                        <TableCell>{formatPrice(addon.base_price || 0)}</TableCell>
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

  const renderTabContent = () => {
    switch (activeTab) {
      case "treatments":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Input
                  placeholder="Search treatments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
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
                    {treatments
                      .filter((treatment) => {
                        const matchesSearch =
                          treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())
                        const matchesCategory =
                          selectedCategory === "all" || treatment.treatment_categories === selectedCategory
                        return matchesSearch && matchesCategory
                      })
                      .map((treatment) => {
                        const locationCount = treatment.location_settings?.length || 0

                        return (
                          <TableRow key={treatment.id}>
                            <TableCell>
                              <div>
                                <div className="font-medium">{treatment.name}</div>
                                {treatment.description && (
                                  <div className="text-sm text-muted-foreground line-clamp-1">
                                    {treatment.description}
                                  </div>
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
                              <div className="flex items-center gap-1">
                                <Building className="h-3 w-3" />
                                <span className="text-sm">
                                  {locationCount > 0 ? (
                                    <span className="text-green-600 font-medium">
                                      {locationCount} location{locationCount > 1 ? "s" : ""}
                                    </span>
                                  ) : (
                                    <span className="text-muted-foreground">No locations</span>
                                  )}
                                </span>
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
                      })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )
      case "add-ons":
        return renderAddonsTab()
      case "packages":
        return (
          <div className="space-y-6">
            <div className="relative">
              <Input
                placeholder="Search packages..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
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
                    {packagesData
                      .filter(
                        (pkg) =>
                          pkg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          pkg.description?.toLowerCase().includes(searchTerm.toLowerCase()),
                      )
                      .map((pkg) => {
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
                      })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )
      case "products":
        return (
          <div className="space-y-6">
            <div className="relative">
              <Input
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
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
                    {products
                      .filter(
                        (product) =>
                          product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          product.brand?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          product.sku?.toLowerCase().includes(searchTerm.toLowerCase()),
                      )
                      .map((product) => (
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
                      ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )
      case "categories":
        return (
          <div className="space-y-6">
            <div className="relative">
              <Input
                placeholder="Search categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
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
                    {categories
                      .filter(
                        (category) =>
                          category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          category.description?.toLowerCase().includes(searchTerm.toLowerCase()),
                      )
                      .map((category) => (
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
                      ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )
      case "product-categories":
        return (
          <div className="space-y-6">
            <div className="relative">
              <Input
                placeholder="Search product categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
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
                    {productCategories
                      .filter(
                        (category) =>
                          category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          category.description?.toLowerCase().includes(searchTerm.toLowerCase()),
                      )
                      .map((category) => (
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
                      ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )
      case "promotions":
        return (
          <div className="space-y-6">
            <div className="relative">
              <Input
                placeholder="Search promotions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Promotion</TableHead>
                      <TableHead>Treatment</TableHead>
                      <TableHead>Locations</TableHead>
                      <TableHead>Restrictions</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-[70px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {promotions
                      .filter(
                        (promotion) =>
                          promotion.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          promotion.treatment?.name.toLowerCase().includes(searchTerm.toLowerCase()),
                      )
                      .map((promotion) => (
                        <TableRow key={promotion.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{promotion.name}</div>
                              {promotion.description && (
                                <div className="text-sm text-muted-foreground line-clamp-1">
                                  {promotion.description}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {promotion.treatment && (
                              <div>
                                <div className="font-medium">{promotion.treatment.name}</div>
                                <div className="text-sm text-muted-foreground">
                                  Regular: {formatPrice(promotion.treatment.base_price)}
                                </div>
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              {promotion.location_pricing?.slice(0, 2).map((lp) => (
                                <div key={lp.id} className="flex items-center gap-2">
                                  <Building className="h-3 w-3" />
                                  <span className="text-sm">
                                    {lp.location?.name}: {formatPrice(lp.promotional_price)}
                                  </span>
                                </div>
                              ))}
                              {(promotion.location_pricing?.length || 0) > 2 && (
                                <div className="text-xs text-muted-foreground">
                                  +{(promotion.location_pricing?.length || 0) - 2} more
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              {promotion.is_first_time_only && (
                                <Badge variant="outline" className="text-xs">
                                  First-time only
                                </Badge>
                              )}
                              <div className="text-xs text-muted-foreground">
                                Max {promotion.max_uses_per_client} use{promotion.max_uses_per_client > 1 ? "s" : ""}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {promotion.expires_at ? (
                              <div className="text-sm">{new Date(promotion.expires_at).toLocaleDateString()}</div>
                            ) : (
                              <div className="text-sm text-muted-foreground">No expiration</div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={promotion.is_active ? "default" : "secondary"}>
                              {promotion.is_active ? "Active" : "Inactive"}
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
                                <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(promotion)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive cursor-pointer"
                                  onClick={() => handleDelete(promotion)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )
      default:
        return null
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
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

        <div className="flex flex-wrap gap-2 border-b">
          {tabOptions.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                  activeTab === tab.id
                    ? "bg-background text-foreground border-b-2 border-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden md:inline">{tab.label}</span>
              </button>
            )
          })}
        </div>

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

        {/* Create/Edit Dialog */}
        {(createDialogOpen || editDialogOpen) && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-background rounded-lg shadow-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b">
                <h2 className="text-lg font-semibold">
                  {selectedItem ? "Edit" : "Create"}{" "}
                  {tabOptions.find((tab) => tab.id === activeTab)?.label.slice(0, -1)}
                </h2>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {renderFormFields()}
                <div className="flex justify-end space-x-2 pt-4 border-t">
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
                    {isSubmitting ? "Saving..." : selectedItem ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Dialog */}
        {deleteDialogOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-background rounded-lg shadow-lg max-w-md w-full">
              <div className="p-6">
                <h2 className="text-lg font-semibold mb-2">Are you sure?</h2>
                <p className="text-muted-foreground mb-4">
                  This action cannot be undone and will permanently delete "{selectedItem?.name}".
                </p>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="destructive" onClick={handleDeleteConfirm} disabled={isSubmitting}>
                    {isSubmitting ? "Deleting..." : "Delete"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
