"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Plus, Minus, Loader2, Save, AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface Location {
  id: string
  name: string
  slug: string
}

interface ProductCategory {
  id: string
  name: string
  color: string
}

interface LocationInventory {
  location_id: string
  is_available: boolean
  initial_stock: number
  reorder_level: number
  location_price: number
}

interface ProductCreationFormProps {
  onSubmit: (productData: any) => Promise<void>
  isSubmitting?: boolean
}

export function ProductCreationForm({ onSubmit, isSubmitting = false }: ProductCreationFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    brand: "",
    category_id: "",
    base_retail_price: "0.00",
    description: "",
    sku: "",
    size_volume: "",
    unit: "each",
    is_taxable: true,
    is_active: true,
  })

  const [locationInventory, setLocationInventory] = useState<LocationInventory[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [successMessage, setSuccessMessage] = useState<string>("")

  useEffect(() => {
    const fetchData = async () => {
      setIsLoadingData(true)
      try {
        const [locationsResponse, categoriesResponse] = await Promise.all([
          fetch("/api/locations"),
          fetch("/api/products/categories"),
        ])

        const [locationsData, categoriesData] = await Promise.all([locationsResponse.json(), categoriesResponse.json()])

        if (locationsData.success) {
          setLocations(locationsData.data)
          setLocationInventory(
            locationsData.data.map((location: Location) => ({
              location_id: location.id,
              is_available: false,
              initial_stock: 0,
              reorder_level: 5,
              location_price: 0,
            })),
          )
        }

        if (categoriesData.success) {
          setCategories(categoriesData.data)
        }
      } catch (error) {
        console.log("📡 Error fetching data:", error)
        setErrors({ general: "Failed to load form data. Please refresh the page." })
      } finally {
        setIsLoadingData(false)
      }
    }
    fetchData()
  }, [])

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = "Product name is required"
    } else if (formData.name.trim().length > 255) {
      newErrors.name = "Product name must be less than 255 characters"
    }

    if (!formData.sku.trim()) {
      newErrors.sku = "SKU is required"
    } else if (formData.sku.trim().length > 100) {
      newErrors.sku = "SKU must be less than 100 characters"
    }

    const price = Number.parseFloat(formData.base_retail_price)
    if (isNaN(price) || price < 0) {
      newErrors.base_retail_price = "Valid price is required (must be 0 or greater)"
    } else if (price > 999999.99) {
      newErrors.base_retail_price = "Price cannot exceed $999,999.99"
    }

    if (!formData.unit.trim()) {
      newErrors.unit = "Unit is required"
    }

    const selectedLocations = locationInventory.filter((item) => item.is_available)
    if (selectedLocations.length === 0) {
      newErrors.locations = "At least one location must be selected"
    }

    // Validate location inventory
    for (const inv of selectedLocations) {
      if (inv.initial_stock < 0) {
        newErrors.locations = "Initial stock cannot be negative"
        break
      }
      if (inv.reorder_level < 0) {
        newErrors.locations = "Reorder level cannot be negative"
        break
      }
      if (inv.location_price < 0) {
        newErrors.locations = "Location price cannot be negative"
        break
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    setLocationInventory((prev) =>
      prev.map((item) =>
        item.location_id === locationId
          ? {
              ...item,
              is_available: checked,
              location_price:
                checked && item.location_price === 0
                  ? Number.parseFloat(formData.base_retail_price || "0") || 0
                  : item.location_price,
            }
          : item,
      ),
    )
  }

  const handleLocationInventoryChange = (locationId: string, field: keyof LocationInventory, value: number) => {
    setLocationInventory((prev) =>
      prev.map((item) => (item.location_id === locationId ? { ...item, [field]: value } : item)),
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    try {
      const productData = {
        name: formData.name.trim(),
        brand: formData.brand.trim() || undefined,
        category_id: formData.category_id || undefined,
        base_retail_price: Number.parseFloat(formData.base_retail_price),
        description: formData.description.trim() || undefined,
        sku: formData.sku.trim().toUpperCase(),
        size_volume: formData.size_volume.trim() || undefined,
        unit: formData.unit,
        is_taxable: formData.is_taxable,
        is_active: formData.is_active,
        location_inventory: locationInventory
          .filter((item) => item.is_available)
          .map((item) => ({
            location_id: item.location_id,
            initial_stock: item.initial_stock,
            reorder_level: item.reorder_level,
            location_price: item.location_price,
          })),
      }

      await onSubmit(productData)

      // Reset form on success
      setFormData({
        name: "",
        brand: "",
        category_id: "",
        base_retail_price: "0.00",
        description: "",
        sku: "",
        size_volume: "",
        unit: "each",
        is_taxable: true,
        is_active: true,
      })
      setLocationInventory(
        locations.map((location) => ({
          location_id: location.id,
          is_available: false,
          initial_stock: 0,
          reorder_level: 5,
          location_price: 0,
        })),
      )
      setErrors({})
      setSuccessMessage("")
    } catch (error) {
      console.log("📡 Error creating product:", error)

      // Handle specific error messages from the API
      if (error instanceof Error) {
        if (error.message.includes("duplicate") || error.message.includes("already exists")) {
          setErrors({
            sku: "This SKU already exists. Please use a different SKU.",
            general: "Please fix the errors above and try again."
          })
        } else if (error.message.includes("permission") || error.message.includes("access")) {
          setErrors({
            general: "You don't have permission to create products. Please contact your administrator."
          })
        } else {
          setErrors({
            general: error.message || "Failed to create product. Please try again."
          })
        }
      } else {
        setErrors({ general: "An unexpected error occurred. Please try again." })
      }
    }
  }

  const selectedLocations = locationInventory.filter((item) => item.is_available)

  if (isLoadingData) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading form data...</p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {successMessage && (
        <Alert variant="default" className="border-green-200 bg-green-50 text-green-800">
          <AlertCircle className="h-4 w-4 text-green-600" />
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      )}

      {errors.general && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{errors.general}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Product Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Product Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Vitamin C Serum"
                className={errors.name ? "border-red-500" : ""}
                maxLength={255}
              />
              {errors.name && <p className="text-sm text-red-500 mt-1">{errors.name}</p>}
            </div>
            <div>
              <Label htmlFor="sku">SKU *</Label>
              <Input
                id="sku"
                value={formData.sku}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, sku: e.target.value.toUpperCase() }))
                  // Clear SKU error when user starts typing
                  if (errors.sku) {
                    setErrors((prev) => ({ ...prev, sku: "" }))
                  }
                  // Clear general error if it was related to SKU
                  if (errors.general && errors.general.includes("fix the errors above")) {
                    setErrors((prev) => ({ ...prev, general: "" }))
                  }
                }}
                placeholder="e.g., VCS-001"
                className={errors.sku ? "border-red-500" : ""}
                maxLength={100}
              />
              {errors.sku && <p className="text-sm text-red-500 mt-1">{errors.sku}</p>}
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Product description..."
              rows={3}
              maxLength={1000}
            />
            <p className="text-xs text-muted-foreground mt-1">{formData.description.length}/1000 characters</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.category_id}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, category_id: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No category</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                        <span>{category.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="base_price">Base Retail Price *</Label>
              <Input
                id="base_price"
                type="number"
                step="0.01"
                min="0"
                max="999999.99"
                value={formData.base_retail_price}
                onChange={(e) => setFormData((prev) => ({ ...prev, base_retail_price: e.target.value }))}
                placeholder="0.00"
                className={errors.base_retail_price ? "border-red-500" : ""}
              />
              {errors.base_retail_price && <p className="text-sm text-red-500 mt-1">{errors.base_retail_price}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="brand">Brand</Label>
              <Input
                id="brand"
                value={formData.brand}
                onChange={(e) => setFormData((prev) => ({ ...prev, brand: e.target.value }))}
                placeholder="e.g., SkinCare Pro"
                maxLength={100}
              />
            </div>
            <div>
              <Label htmlFor="size">Size/Volume</Label>
              <Input
                id="size"
                value={formData.size_volume}
                onChange={(e) => setFormData((prev) => ({ ...prev, size_volume: e.target.value }))}
                placeholder="e.g., 30ml"
                maxLength={50}
              />
            </div>
            <div>
              <Label htmlFor="unit">Unit *</Label>
              <Select
                value={formData.unit}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, unit: value }))}
              >
                <SelectTrigger className={errors.unit ? "border-red-500" : ""}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="each">Each</SelectItem>
                  <SelectItem value="piece">Piece</SelectItem>
                  <SelectItem value="bottle">Bottle</SelectItem>
                  <SelectItem value="tube">Tube</SelectItem>
                  <SelectItem value="jar">Jar</SelectItem>
                  <SelectItem value="box">Box</SelectItem>
                  <SelectItem value="ml">ml</SelectItem>
                  <SelectItem value="g">g</SelectItem>
                  <SelectItem value="oz">oz</SelectItem>
                  <SelectItem value="lb">lb</SelectItem>
                </SelectContent>
              </Select>
              {errors.unit && <p className="text-sm text-red-500 mt-1">{errors.unit}</p>}
            </div>
          </div>

          <Separator />

          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <Switch
                id="is_taxable"
                checked={formData.is_taxable}
                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_taxable: checked }))}
              />
              <Label htmlFor="is_taxable">Taxable</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_active: checked }))}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Location Availability & Inventory</CardTitle>
          <p className="text-sm text-muted-foreground">
            Select which locations will carry this product and set initial stock levels
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {errors.locations && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{errors.locations}</AlertDescription>
            </Alert>
          )}

          {locations.map((location) => {
            const inventory = locationInventory.find((item) => item.location_id === location.id)!

            return (
              <div key={location.id} className="border rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-3">
                  <Checkbox
                    id={`location-${location.id}`}
                    checked={inventory.is_available}
                    onCheckedChange={(checked) => handleLocationToggle(location.id, checked as boolean)}
                  />
                  <Label htmlFor={`location-${location.id}`} className="font-medium">
                    {location.name}
                  </Label>
                  {inventory.is_available && <Badge variant="secondary">Available</Badge>}
                </div>

                {inventory.is_available && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 ml-6">
                    <div>
                      <Label className="text-sm">Initial Stock</Label>
                      <div className="flex items-center space-x-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleLocationInventoryChange(
                              location.id,
                              "initial_stock",
                              Math.max(0, inventory.initial_stock - 1),
                            )
                          }
                          disabled={inventory.initial_stock <= 0}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <Input
                          type="number"
                          min="0"
                          max="99999"
                          value={inventory.initial_stock}
                          onChange={(e) =>
                            handleLocationInventoryChange(
                              location.id,
                              "initial_stock",
                              Math.max(0, Number.parseInt(e.target.value) || 0),
                            )
                          }
                          className="text-center"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleLocationInventoryChange(location.id, "initial_stock", inventory.initial_stock + 1)
                          }
                          disabled={inventory.initial_stock >= 99999}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm">Reorder Level</Label>
                      <Input
                        type="number"
                        min="0"
                        max="9999"
                        value={inventory.reorder_level}
                        onChange={(e) =>
                          handleLocationInventoryChange(
                            location.id,
                            "reorder_level",
                            Math.max(0, Number.parseInt(e.target.value) || 0),
                          )
                        }
                      />
                    </div>
                    <div>
                      <Label className="text-sm">Location Price</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max="999999.99"
                        value={inventory.location_price || 0}
                        onChange={(e) =>
                          handleLocationInventoryChange(
                            location.id,
                            "location_price",
                            Math.max(0, Number.parseFloat(e.target.value) || 0),
                          )
                        }
                        placeholder={formData.base_retail_price || "0.00"}
                      />
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {selectedLocations.length > 0 && (
            <div className="mt-4 p-3 bg-muted rounded-lg">
              <p className="text-sm font-medium mb-2">Summary:</p>
              <p className="text-sm text-muted-foreground">
                Product will be available at {selectedLocations.length} location
                {selectedLocations.length !== 1 ? "s" : ""}:{" "}
                {selectedLocations
                  .map((item) => {
                    const location = locations.find((l) => l.id === item.location_id)
                    return location?.name
                  })
                  .join(", ")}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Total initial stock: {selectedLocations.reduce((sum, item) => sum + item.initial_stock, 0)} units
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end space-x-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Create Product
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
