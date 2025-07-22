"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { Plus, Minus, X, Scissors, MapPin, Loader2, AlertTriangle, Edit, PackageIcon } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase"
import {
  type PackageType,
  type CreatePackageData,
  type UpdatePackageData,
  createPackage,
  updatePackage,
  deletePackage,
  assignPackageToLocation,
  removePackageFromLocation,
  calculatePackageValue,
} from "@/lib/comprehensive-packages"

interface Treatment {
  id: string
  name: string
  base_price: number
  duration: number
}

interface Product {
  id: string
  name: string
  brand: string
  base_retail_price: number
  size_volume: string
}

interface Location {
  id: string
  name: string
}

interface PackageItem {
  id: string
  type: "treatment" | "product"
  name: string
  price: number
  quantity: number
  details?: string
}

interface PackageActionDialogsProps {
  // Create Package Dialog
  showCreateDialog: boolean
  onCreateDialogChange: (open: boolean) => void

  // Edit Package Dialog
  showEditDialog: boolean
  onEditDialogChange: (open: boolean) => void
  selectedPackage: PackageType | null

  // Delete Package Dialog
  showDeleteDialog: boolean
  onDeleteDialogChange: (open: boolean) => void

  // Location Assignment Dialog
  showLocationDialog: boolean
  onLocationDialogChange: (open: boolean) => void

  // CRUD Handlers
  onCreatePackage?: (data: CreatePackageData) => Promise<{ success: boolean; data?: any; error?: string }>
  onUpdatePackage?: (id: string, data: UpdatePackageData) => Promise<{ success: boolean; data?: any; error?: string }>
  onDeletePackage?: (id: string) => Promise<{ success: boolean; data?: any; error?: string }>

  // Callbacks
  onSuccess?: () => void
}

export default function PackageActionDialogs({
  showCreateDialog,
  onCreateDialogChange,
  showEditDialog,
  onEditDialogChange,
  selectedPackage,
  showDeleteDialog,
  onDeleteDialogChange,
  showLocationDialog,
  onLocationDialogChange,
  onCreatePackage,
  onUpdatePackage,
  onDeletePackage,
  onSuccess,
}: PackageActionDialogsProps) {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(false)
  const [dataLoading, setDataLoading] = useState(true)

  // Create Package Form State
  const [createPackageData, setCreatePackageData] = useState({
    name: "",
    description: "",
    expires_months: 12,
  })
  const [createPackageItems, setCreatePackageItems] = useState<PackageItem[]>([])
  const [createSelectedLocations, setCreateSelectedLocations] = useState<string[]>([])
  const [createCustomPrice, setCreateCustomPrice] = useState("")

  // Edit Package Form State
  const [editPackageData, setEditPackageData] = useState({
    name: "",
    description: "",
    total_price: "",
    expires_months: 12,
    is_active: true,
  })

  // Location Assignment State
  const [locationAssignments, setLocationAssignments] = useState<Record<string, boolean>>({})

  // Load data on component mount
  useEffect(() => {
    loadInitialData()
  }, [])

  // Load package data when editing
  useEffect(() => {
    if (selectedPackage && showEditDialog) {
      setEditPackageData({
        name: selectedPackage.name,
        description: selectedPackage.description || "",
        total_price: selectedPackage.total_price.toString(),
        expires_months: selectedPackage.expires_months,
        is_active: selectedPackage.is_active,
      })
    }
  }, [selectedPackage, showEditDialog])

  // Load location assignments when dialog opens
  useEffect(() => {
    if (selectedPackage && showLocationDialog) {
      const assignments: Record<string, boolean> = {}
      locations.forEach((location) => {
        const packageLocation = selectedPackage.locations?.find((l) => l.location_id === location.id)
        assignments[location.id] = packageLocation?.is_active || false
      })
      setLocationAssignments(assignments)
    }
  }, [selectedPackage, showLocationDialog, locations])

  const loadInitialData = async () => {
    setDataLoading(true)
    try {
      const supabase = createClient()

      // Fetch treatments
      const { data: treatmentsData, error: treatmentsError } = await supabase
        .from("treatments")
        .select("id, name, base_price, duration")
        .eq("is_active", true)
        .order("name")

      if (treatmentsError) {
        console.error("Error fetching treatments:", treatmentsError)
        setTreatments([
          { id: "treat-1", name: "Vitamin C Facial", base_price: 85, duration: 60 },
          { id: "treat-2", name: "Hydrating Treatment", base_price: 75, duration: 45 },
          { id: "treat-3", name: "Deep Cleansing Facial", base_price: 95, duration: 75 },
          { id: "treat-4", name: "Anti-Aging Treatment", base_price: 120, duration: 90 },
          { id: "treat-5", name: "Acne Treatment", base_price: 80, duration: 60 },
        ])
      } else {
        setTreatments(treatmentsData || [])
      }

      // Fetch products
      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("id, name, brand, base_retail_price, size_volume")
        .eq("is_active", true)
        .order("name")

      if (productsError) {
        console.error("Error fetching products:", productsError)
        setProducts([
          { id: "prod-1", name: "Vitamin C Serum", brand: "SkinCare Pro", base_retail_price: 45, size_volume: "30ml" },
          { id: "prod-2", name: "Daily Moisturizer", brand: "HydraGlow", base_retail_price: 32, size_volume: "50ml" },
          { id: "prod-3", name: "Gentle Cleanser", brand: "PureSkin", base_retail_price: 28, size_volume: "150ml" },
          { id: "prod-4", name: "Night Cream", brand: "LuxeSkin", base_retail_price: 65, size_volume: "50ml" },
          { id: "prod-5", name: "Eye Cream", brand: "YouthGlow", base_retail_price: 55, size_volume: "15ml" },
        ])
      } else {
        setProducts(productsData || [])
      }

      // Fetch locations
      const { data: locationsData, error: locationsError } = await supabase
        .from("locations")
        .select("id, name")
        .eq("is_active", true)
        .order("name")

      if (locationsError) {
        console.error("Error fetching locations:", locationsError)
        setLocations([
          { id: "loc-1", name: "Downtown Spa" },
          { id: "loc-2", name: "Uptown Spa" },
          { id: "loc-3", name: "Mall Spa" },
          { id: "loc-4", name: "Wellness Center" },
        ])
      } else {
        setLocations(locationsData || [])
      }
    } catch (error) {
      console.error("Error loading initial data:", error)
      toast.error("Failed to load form data")
    } finally {
      setDataLoading(false)
    }
  }

  // Calculate pricing for create package
  const createTotalValue = createPackageItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const createSuggestedPrice = createTotalValue * 0.85 // 15% package discount
  const createSavings = createTotalValue - (Number.parseFloat(createCustomPrice) || createSuggestedPrice)

  // Set suggested price as default when items change
  useEffect(() => {
    if (createPackageItems.length > 0 && !createCustomPrice) {
      setCreateCustomPrice(createSuggestedPrice.toFixed(2))
    }
  }, [createSuggestedPrice, createPackageItems.length])

  // Package Item Management for Create Dialog
  const addTreatment = (treatmentId: string) => {
    const treatment = treatments.find((t) => t.id === treatmentId)
    if (!treatment) return

    const existingItem = createPackageItems.find((item) => item.id === treatmentId && item.type === "treatment")
    if (existingItem) {
      setCreatePackageItems((prev) =>
        prev.map((item) =>
          item.id === treatmentId && item.type === "treatment" ? { ...item, quantity: item.quantity + 1 } : item,
        ),
      )
    } else {
      const newItem: PackageItem = {
        id: treatmentId,
        type: "treatment",
        name: treatment.name,
        price: treatment.base_price,
        quantity: 1,
        details: `${treatment.duration} minutes`,
      }
      setCreatePackageItems((prev) => [...prev, newItem])
    }
  }

  const addProduct = (productId: string) => {
    const product = products.find((p) => p.id === productId)
    if (!product) return

    const existingItem = createPackageItems.find((item) => item.id === productId && item.type === "product")
    if (existingItem) {
      setCreatePackageItems((prev) =>
        prev.map((item) =>
          item.id === productId && item.type === "product" ? { ...item, quantity: item.quantity + 1 } : item,
        ),
      )
    } else {
      const newItem: PackageItem = {
        id: productId,
        type: "product",
        name: product.name,
        price: product.base_retail_price,
        quantity: 1,
        details: `${product.brand} • ${product.size_volume}`,
      }
      setCreatePackageItems((prev) => [...prev, newItem])
    }
  }

  const updateItemQuantity = (itemId: string, type: "treatment" | "product", change: number) => {
    setCreatePackageItems(
      (prev) =>
        prev
          .map((item) => {
            if (item.id === itemId && item.type === type) {
              const newQuantity = Math.max(0, item.quantity + change)
              return newQuantity === 0 ? null : { ...item, quantity: newQuantity }
            }
            return item
          })
          .filter(Boolean) as PackageItem[],
    )
  }

  const removeItem = (itemId: string, type: "treatment" | "product") => {
    setCreatePackageItems((prev) => prev.filter((item) => !(item.id === itemId && item.type === type)))
  }

  const handleCreateLocationToggle = (locationId: string, checked: boolean) => {
    if (checked) {
      setCreateSelectedLocations((prev) => [...prev, locationId])
    } else {
      setCreateSelectedLocations((prev) => prev.filter((id) => id !== locationId))
    }
  }

  const handleLocationAssignmentToggle = (locationId: string, checked: boolean) => {
    setLocationAssignments((prev) => ({
      ...prev,
      [locationId]: checked,
    }))
  }

  // Form Validation
  const validateCreateForm = (): string | null => {
    if (!createPackageData.name.trim()) {
      return "Package name is required"
    }
    if (createPackageItems.length === 0) {
      return "Package must include at least one treatment or product"
    }
    if (!createCustomPrice || Number.parseFloat(createCustomPrice) <= 0) {
      return "Package price must be greater than 0"
    }
    if (createSelectedLocations.length === 0) {
      return "Package must be available at least one location"
    }
    if (createPackageData.expires_months < 1 || createPackageData.expires_months > 24) {
      return "Package expiration must be between 1 and 24 months"
    }
    return null
  }

  const validateEditForm = (): string | null => {
    if (!editPackageData.name.trim()) {
      return "Package name is required"
    }
    if (!editPackageData.total_price || Number.parseFloat(editPackageData.total_price) <= 0) {
      return "Package price must be greater than 0"
    }
    if (editPackageData.expires_months < 1 || editPackageData.expires_months > 24) {
      return "Package expiration must be between 1 and 24 months"
    }
    return null
  }

  // Form Handlers
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const validationError = validateCreateForm()
    if (validationError) {
      toast.error(validationError)
      return
    }

    setLoading(true)

    try {
      const packageData: CreatePackageData = {
        name: createPackageData.name.trim(),
        description: createPackageData.description.trim() || undefined,
        total_price: Number.parseFloat(createCustomPrice),
        expires_months: createPackageData.expires_months,
        is_active: true,
      }

      // Use the provided handler or fallback to direct API call
      let result
      if (onCreatePackage) {
        result = await onCreatePackage(packageData)
      } else {
        const apiResult = await createPackage(packageData)
        result = {
          success: !apiResult.error,
          data: apiResult.data,
          error: apiResult.error?.message
        }
      }

      if (!result.success) {
        throw new Error(result.error || "Failed to create package")
      }

      toast.success("Package created successfully!")

      // Reset form
      setCreatePackageData({ name: "", description: "", expires_months: 12 })
      setCreatePackageItems([])
      setCreateSelectedLocations([])
      setCreateCustomPrice("")
      onCreateDialogChange(false)
      onSuccess?.()
    } catch (error) {
      console.error("Error creating package:", error)
      toast.error(error instanceof Error ? error.message : "Failed to create package")
    } finally {
      setLoading(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const validationError = validateEditForm()
    if (validationError) {
      toast.error(validationError)
      return
    }

    if (!selectedPackage) return

    setLoading(true)

    try {
      const updates: UpdatePackageData = {
        name: editPackageData.name.trim(),
        description: editPackageData.description.trim() || undefined,
        total_price: Number.parseFloat(editPackageData.total_price),
        expires_months: editPackageData.expires_months,
        is_active: editPackageData.is_active,
      }

      // Use the provided handler or fallback to direct API call
      let result
      if (onUpdatePackage) {
        result = await onUpdatePackage(selectedPackage.id, updates)
      } else {
        const apiResult = await updatePackage(selectedPackage.id, updates)
        result = {
          success: !apiResult.error,
          data: apiResult.data,
          error: apiResult.error?.message
        }
      }

      if (!result.success) {
        throw new Error(result.error || "Failed to update package")
      }

      toast.success("Package updated successfully!")
      onEditDialogChange(false)
      onSuccess?.()
    } catch (error) {
      console.error("Error updating package:", error)
      toast.error(error instanceof Error ? error.message : "Failed to update package")
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedPackage) return

    setLoading(true)

    try {
      // Use the provided handler or fallback to direct API call
      let result
      if (onDeletePackage) {
        result = await onDeletePackage(selectedPackage.id)
      } else {
        const apiResult = await deletePackage(selectedPackage.id)
        result = {
          success: !apiResult.error,
          data: apiResult.data,
          error: apiResult.error?.message
        }
      }

      if (!result.success) {
        throw new Error(result.error || "Failed to delete package")
      }

      toast.success("Package permanently deleted!")
      onDeleteDialogChange(false)
      onSuccess?.()
    } catch (error) {
      console.error("Error deleting package:", error)
      toast.error(error instanceof Error ? error.message : "Failed to delete package")
    } finally {
      setLoading(false)
    }
  }

  const handleLocationAssignmentSave = async () => {
    if (!selectedPackage) return

    setLoading(true)

    try {
      // Process location assignments
      for (const [locationId, isAssigned] of Object.entries(locationAssignments)) {
        const currentAssignment = selectedPackage.locations?.find((l) => l.location_id === locationId)
        const currentlyAssigned = currentAssignment?.is_active || false

        if (isAssigned && !currentlyAssigned) {
          // Assign to location
          await assignPackageToLocation(selectedPackage.id, locationId)
        } else if (!isAssigned && currentlyAssigned) {
          // Remove from location
          await removePackageFromLocation(selectedPackage.id, locationId)
        }
      }

      toast.success("Location assignments updated successfully!")
      onLocationDialogChange(false)
      onSuccess?.()
    } catch (error) {
      console.error("Error updating location assignments:", error)
      toast.error("Failed to update location assignments. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const treatmentItems = createPackageItems.filter((item) => item.type === "treatment")
  const productItems = createPackageItems.filter((item) => item.type === "product")

  if (dataLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Create Package Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={onCreateDialogChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Scissors className="h-5 w-5" />
              Create Treatment + Product Package
            </DialogTitle>
            <DialogDescription>Create a comprehensive package with treatments and products</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-6">
            {/* Package Information */}
            <Card>
              <CardHeader>
                <CardTitle>Package Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="create-name">Package Name *</Label>
                    <Input
                      id="create-name"
                      value={createPackageData.name}
                      onChange={(e) => setCreatePackageData((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Ultimate Glow Package"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="create-expires">Expires After (months) *</Label>
                    <Input
                      id="create-expires"
                      type="number"
                      min="1"
                      max="24"
                      value={createPackageData.expires_months}
                      onChange={(e) =>
                        setCreatePackageData((prev) => ({
                          ...prev,
                          expires_months: Number.parseInt(e.target.value) || 12,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="create-description">Description</Label>
                  <Textarea
                    id="create-description"
                    value={createPackageData.description}
                    onChange={(e) => setCreatePackageData((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Package description and benefits..."
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Add Treatments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Scissors className="h-5 w-5" />
                  Treatments
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Add Treatment</Label>
                  <Select onValueChange={addTreatment}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a treatment to add" />
                    </SelectTrigger>
                    <SelectContent>
                      {treatments.map((treatment) => (
                        <SelectItem key={treatment.id} value={treatment.id}>
                          {treatment.name} - ${treatment.base_price} ({treatment.duration} min)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {treatmentItems.length > 0 && (
                  <div className="space-y-2">
                    {treatmentItems.map((item) => (
                      <div
                        key={`treatment-${item.id}`}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div className="flex-1">
                          <div className="font-medium">{item.name}</div>
                          <div className="text-sm text-muted-foreground">{item.details}</div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium">${item.price.toFixed(2)} each</span>
                          <div className="flex items-center space-x-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => updateItemQuantity(item.id, "treatment", -1)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center">{item.quantity}</span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => updateItemQuantity(item.id, "treatment", 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => removeItem(item.id, "treatment")}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Add Products */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Scissors className="h-5 w-5" />
                  Products
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Add Product</Label>
                  <Select onValueChange={addProduct}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a product to add" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name} - ${product.base_retail_price} ({product.size_volume})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {productItems.length > 0 && (
                  <div className="space-y-2">
                    {productItems.map((item) => (
                      <div
                        key={`product-${item.id}`}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div className="flex-1">
                          <div className="font-medium">{item.name}</div>
                          <div className="text-sm text-muted-foreground">{item.details}</div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium">${item.price.toFixed(2)} each</span>
                          <div className="flex items-center space-x-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => updateItemQuantity(item.id, "product", -1)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center">{item.quantity}</span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => updateItemQuantity(item.id, "product", 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => removeItem(item.id, "product")}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Package Summary & Pricing */}
            {createPackageItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Package Summary & Pricing</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium mb-2">Package Contents</h4>
                      <div className="space-y-2">
                        {treatmentItems.length > 0 && (
                          <div>
                            <p className="text-sm font-medium text-muted-foreground">Treatments:</p>
                            {treatmentItems.map((item) => (
                              <div key={`summary-treatment-${item.id}`} className="text-sm">
                                • {item.quantity}x {item.name}
                              </div>
                            ))}
                          </div>
                        )}
                        {productItems.length > 0 && (
                          <div>
                            <p className="text-sm font-medium text-muted-foreground">Products:</p>
                            {productItems.map((item) => (
                              <div key={`summary-product-${item.id}`} className="text-sm">
                                • {item.quantity}x {item.name}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium mb-2">Pricing</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Individual Items Total:</span>
                          <span>${createTotalValue.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Suggested Package Price:</span>
                          <span className="text-green-600">${createSuggestedPrice.toFixed(2)}</span>
                        </div>
                        <Separator />
                        <div>
                          <Label htmlFor="create-custom-price">Package Price *</Label>
                          <Input
                            id="create-custom-price"
                            type="number"
                            step="0.01"
                            min="0"
                            value={createCustomPrice}
                            onChange={(e) => setCreateCustomPrice(e.target.value)}
                            placeholder="0.00"
                            required
                          />
                        </div>
                        {createSavings > 0 && (
                          <div className="text-sm text-green-600">
                            Customer saves: ${createSavings.toFixed(2)} (
                            {((createSavings / createTotalValue) * 100).toFixed(0)}%)
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Location Availability */}
            <Card>
              <CardHeader>
                <CardTitle>Location Availability</CardTitle>
                <p className="text-sm text-muted-foreground">Select which locations will offer this package</p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {locations.map((location) => (
                    <div key={location.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`create-location-${location.id}`}
                        checked={createSelectedLocations.includes(location.id)}
                        onCheckedChange={(checked) => handleCreateLocationToggle(location.id, checked as boolean)}
                      />
                      <Label htmlFor={`create-location-${location.id}`}>{location.name}</Label>
                    </div>
                  ))}
                </div>

                {createSelectedLocations.length > 0 && (
                  <div className="mt-4 p-3 bg-muted rounded-lg">
                    <p className="text-sm font-medium mb-1">Package will be available at:</p>
                    <div className="flex flex-wrap gap-1">
                      {createSelectedLocations.map((locationId) => {
                        const location = locations.find((l) => l.id === locationId)
                        return (
                          <Badge key={locationId} variant="secondary">
                            {location?.name}
                          </Badge>
                        )
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onCreateDialogChange(false)} disabled={loading}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || createPackageItems.length === 0 || createSelectedLocations.length === 0}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Package"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Package Dialog */}
      <Dialog open={showEditDialog} onOpenChange={onEditDialogChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Edit Package: {selectedPackage?.name}
            </DialogTitle>
            <DialogDescription>Update package details, contents, and settings</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-6">
            {/* Package Information */}
            <Card>
              <CardHeader>
                <CardTitle>Package Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-name">Package Name *</Label>
                    <Input
                      id="edit-name"
                      value={editPackageData.name}
                      onChange={(e) => setEditPackageData((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Package name"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-price">Total Price *</Label>
                    <Input
                      id="edit-price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={editPackageData.total_price}
                      onChange={(e) => setEditPackageData((prev) => ({ ...prev, total_price: e.target.value }))}
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="edit-description">Description</Label>
                  <Textarea
                    id="edit-description"
                    value={editPackageData.description}
                    onChange={(e) => setEditPackageData((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Package description and benefits..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-expires">Expires After (months) *</Label>
                    <Select
                      value={editPackageData.expires_months.toString()}
                      onValueChange={(value) =>
                        setEditPackageData((prev) => ({ ...prev, expires_months: Number.parseInt(value) }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 month</SelectItem>
                        <SelectItem value="3">3 months</SelectItem>
                        <SelectItem value="6">6 months</SelectItem>
                        <SelectItem value="12">12 months</SelectItem>
                        <SelectItem value="24">24 months</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center space-x-2 pt-8">
                    <Switch
                      id="edit-active"
                      checked={editPackageData.is_active}
                      onCheckedChange={(checked) => setEditPackageData((prev) => ({ ...prev, is_active: checked }))}
                    />
                    <Label htmlFor="edit-active">Package Active</Label>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Current Package Contents */}
            {selectedPackage && (
              <>
                {selectedPackage.treatments && selectedPackage.treatments.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Scissors className="h-5 w-5" />
                        Current Treatments
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedPackage.treatments.map((treatment) => (
                          <div
                            key={treatment.id}
                            className="flex items-center justify-between p-3 border rounded-lg bg-muted/50"
                          >
                            <div className="flex-1">
                              <div className="font-medium">{treatment.treatment?.name}</div>
                              <div className="text-sm text-muted-foreground">
                                ${treatment.treatment?.base_price} • {treatment.treatment?.duration} minutes
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-medium">
                                ${(treatment.treatment?.base_price * treatment.quantity).toFixed(2)}
                              </span>
                              <Badge variant="secondary">×{treatment.quantity}</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {selectedPackage.products && selectedPackage.products.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <PackageIcon className="h-5 w-5" />
                        Current Products
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedPackage.products.map((product) => (
                          <div
                            key={product.id}
                            className="flex items-center justify-between p-3 border rounded-lg bg-muted/50"
                          >
                            <div className="flex-1">
                              <div className="font-medium">{product.product?.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {product.product?.brand} • {product.product?.size_volume}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-medium">
                                ${(product.product?.base_retail_price * product.quantity).toFixed(2)}
                              </span>
                              <Badge variant="secondary">×{product.quantity}</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Package Value Analysis */}
                <Card>
                  <CardHeader>
                    <CardTitle>Package Value Analysis</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-2xl font-bold text-muted-foreground">
                          ${calculatePackageValue(selectedPackage).toFixed(2)}
                        </div>
                        <div className="text-sm text-muted-foreground">Individual Items Value</div>
                      </div>
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-2xl font-bold text-green-600">
                          ${Number.parseFloat(editPackageData.total_price || "0").toFixed(2)}
                        </div>
                        <div className="text-sm text-muted-foreground">Package Price</div>
                      </div>
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">
                          $
                          {Math.max(
                            0,
                            calculatePackageValue(selectedPackage) -
                              Number.parseFloat(editPackageData.total_price || "0"),
                          ).toFixed(2)}
                        </div>
                        <div className="text-sm text-muted-foreground">Customer Savings</div>
                        <div className="text-xs text-muted-foreground">
                          (
                          {Math.max(
                            0,
                            ((calculatePackageValue(selectedPackage) -
                              Number.parseFloat(editPackageData.total_price || "0")) /
                              calculatePackageValue(selectedPackage)) *
                              100,
                          ).toFixed(0)}
                          % off)
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Current Location Assignments */}
                {selectedPackage.locations && selectedPackage.locations.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <MapPin className="h-5 w-5" />
                        Current Location Assignments
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Use the Location Settings button in the main view to modify assignments
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {selectedPackage.locations
                          .filter((l) => l.is_active)
                          .map((location) => (
                            <Badge key={location.id} variant="outline" className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {location.location?.name}
                            </Badge>
                          ))}
                        {selectedPackage.locations.filter((l) => l.is_active).length === 0 && (
                          <span className="text-sm text-muted-foreground">No active location assignments</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onEditDialogChange(false)} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Package"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Package Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={onDeleteDialogChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Package
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the package "{selectedPackage?.name}"? This action cannot be undone and
              will affect any active client sessions using this package.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Package"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Location Assignment Dialog */}
      <Dialog open={showLocationDialog} onOpenChange={onLocationDialogChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Manage Location Assignments
            </DialogTitle>
            <DialogDescription>
              Choose which locations will offer the package "{selectedPackage?.name}"
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
              {locations.map((location) => (
                <div key={location.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">{location.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {locationAssignments[location.id] ? "Package available" : "Package not available"}
                    </div>
                  </div>
                  <Switch
                    checked={locationAssignments[location.id] || false}
                    onCheckedChange={(checked) => handleLocationAssignmentToggle(location.id, checked)}
                  />
                </div>
              ))}
            </div>

            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm font-medium mb-1">Current Assignments:</p>
              <div className="flex flex-wrap gap-1">
                {Object.entries(locationAssignments)
                  .filter(([_, isAssigned]) => isAssigned)
                  .map(([locationId]) => {
                    const location = locations.find((l) => l.id === locationId)
                    return (
                      <Badge key={locationId} variant="secondary">
                        {location?.name}
                      </Badge>
                    )
                  })}
                {Object.values(locationAssignments).every((assigned) => !assigned) && (
                  <span className="text-sm text-muted-foreground">No locations assigned</span>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onLocationDialogChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button onClick={handleLocationAssignmentSave} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Assignments"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
