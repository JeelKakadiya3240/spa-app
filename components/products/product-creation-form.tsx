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
import { Plus, Minus } from "lucide-react"
import { createProduct, getProductCategories, type CreateProductData } from "@/lib/products"
import { getLocations } from "@/lib/locations"

interface Location {
  id: string
  name: string
  slug: string
}

interface ProductCategory {
  id: string
  name: string
}

interface LocationInventory {
  location_id: string
  is_available: boolean
  initial_stock: number
  reorder_level: number
  location_price: number
}

interface ProductCreationFormProps {
  onSubmit?: (productData: any) => Promise<void>
}

export function ProductCreationForm({ onSubmit }: ProductCreationFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    brand: "",
    category_id: "",
    base_retail_price: "0.00",
    description: "",
    sku: "",
    size: "",
    unit: "piece",
  })

  const [locationInventory, setLocationInventory] = useState<LocationInventory[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [categories, setCategories] = useState<ProductCategory[]>([])

  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [locationsData, categoriesData] = await Promise.all([getLocations(), getProductCategories()])
        setLocations(locationsData)
        setCategories(categoriesData)
        setLocationInventory(
          locationsData.map((location) => ({
            location_id: location.id,
            is_available: false,
            initial_stock: 0,
            reorder_level: 5,
            location_price: 0,
          })),
        )
      } catch (error) {
        console.error("Error fetching data:", error)
      }
    }
    fetchData()
  }, [])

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
    setIsSubmitting(true)

    try {
      const productData: CreateProductData = {
        name: formData.name,
        brand: formData.brand || undefined,
        category_id: formData.category_id || undefined,
        base_retail_price: Number.parseFloat(formData.base_retail_price),
        description: formData.description || undefined,
        sku: formData.sku || undefined,
        size: formData.size || undefined,
        unit: formData.unit,
        location_inventory: locationInventory
          .filter((item) => item.is_available)
          .map((item) => ({
            location_id: item.location_id,
            initial_stock: item.initial_stock,
            reorder_level: item.reorder_level,
            location_price: item.location_price,
          })),
      }

      await createProduct(productData)
      onSubmit?.(productData)

      // Reset form
      setFormData({
        name: "",
        brand: "",
        category_id: "",
        base_retail_price: "0.00",
        description: "",
        sku: "",
        size: "",
        unit: "piece",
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
    } catch (error) {
      console.error("Error creating product:", error)
      alert("Failed to create product. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedLocations = locationInventory.filter((item) => item.is_available)

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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
                required
              />
            </div>
            <div>
              <Label htmlFor="brand">Brand</Label>
              <Input
                id="brand"
                value={formData.brand}
                onChange={(e) => setFormData((prev) => ({ ...prev, brand: e.target.value }))}
                placeholder="e.g., SkinCare Pro"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="category">Category *</Label>
              <Select
                value={formData.category_id}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, category_id: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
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
                value={formData.base_retail_price}
                onChange={(e) => setFormData((prev) => ({ ...prev, base_retail_price: e.target.value || "0.00" }))}
                placeholder="0.00"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="sku">SKU</Label>
              <Input
                id="sku"
                value={formData.sku}
                onChange={(e) => setFormData((prev) => ({ ...prev, sku: e.target.value }))}
                placeholder="e.g., VCS-001"
              />
            </div>
            <div>
              <Label htmlFor="size">Size</Label>
              <Input
                id="size"
                value={formData.size}
                onChange={(e) => setFormData((prev) => ({ ...prev, size: e.target.value }))}
                placeholder="e.g., 30ml"
              />
            </div>
            <div>
              <Label htmlFor="unit">Unit</Label>
              <Select
                value={formData.unit}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, unit: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="piece">Piece</SelectItem>
                  <SelectItem value="bottle">Bottle</SelectItem>
                  <SelectItem value="tube">Tube</SelectItem>
                  <SelectItem value="jar">Jar</SelectItem>
                  <SelectItem value="box">Box</SelectItem>
                </SelectContent>
              </Select>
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
            />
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
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <Input
                          type="number"
                          min="0"
                          value={inventory.initial_stock}
                          onChange={(e) =>
                            handleLocationInventoryChange(
                              location.id,
                              "initial_stock",
                              Number.parseInt(e.target.value) || 0,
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
                        value={inventory.reorder_level}
                        onChange={(e) =>
                          handleLocationInventoryChange(
                            location.id,
                            "reorder_level",
                            Number.parseInt(e.target.value) || 0,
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
                        value={inventory.location_price || 0}
                        onChange={(e) =>
                          handleLocationInventoryChange(
                            location.id,
                            "location_price",
                            Number.parseFloat(e.target.value || "0") || 0,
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
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline">
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting || selectedLocations.length === 0}>
          {isSubmitting ? "Creating..." : "Create Product"}
        </Button>
      </div>
    </form>
  )
}
