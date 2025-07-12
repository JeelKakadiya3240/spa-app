"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Loader2, Save } from "lucide-react"

interface Product {
  id: string
  name: string
  description?: string
  sku: string
  category_id?: string
  base_retail_price: number
  brand?: string
  size_volume?: string
  unit: string
  is_taxable: boolean
  is_active: boolean
  product_categories?: {
    id: string
    name: string
    color: string
  }
}

interface ProductCategory {
  id: string
  name: string
}

interface ProductEditFormProps {
  product: Product
  onSubmit: (data: any) => Promise<void>
  isSubmitting?: boolean
}

export function ProductEditForm({ product, onSubmit, isSubmitting = false }: ProductEditFormProps) {
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [formData, setFormData] = useState({
    name: product.name,
    description: product.description || "",
    sku: product.sku,
    category_id: product.category_id || "none",
    base_retail_price: product.base_retail_price.toString(),
    brand: product.brand || "",
    size_volume: product.size_volume || "",
    unit: product.unit,
    is_taxable: product.is_taxable,
    is_active: product.is_active,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const response = await fetch("/api/products/categories")
      const data = await response.json()
      if (data.success) {
        setCategories(data.data)
      }
    } catch (error) {
      console.error("Error fetching categories:", error)
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = "Product name is required"
    }

    if (!formData.sku.trim()) {
      newErrors.sku = "SKU is required"
    }

    if (!formData.base_retail_price || Number.parseFloat(formData.base_retail_price) < 0) {
      newErrors.base_retail_price = "Valid price is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    const submitData = {
      name: formData.name.trim(),
      description: formData.description.trim() || null,
      sku: formData.sku.trim(),
      category_id: formData.category_id === "none" ? null : formData.category_id,
      base_retail_price: Number.parseFloat(formData.base_retail_price),
      brand: formData.brand.trim() || null,
      size_volume: formData.size_volume.trim() || null,
      unit: formData.unit,
      is_taxable: formData.is_taxable,
      is_active: formData.is_active,
    }

    await onSubmit(submitData)
  }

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
                className={errors.name ? "border-red-500" : ""}
              />
              {errors.name && <p className="text-sm text-red-500 mt-1">{errors.name}</p>}
            </div>
            <div>
              <Label htmlFor="sku">SKU *</Label>
              <Input
                id="sku"
                value={formData.sku}
                onChange={(e) => setFormData((prev) => ({ ...prev, sku: e.target.value }))}
                placeholder="e.g., VCS-001"
                className={errors.sku ? "border-red-500" : ""}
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
            />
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
              />
            </div>
            <div>
              <Label htmlFor="size">Size/Volume</Label>
              <Input
                id="size"
                value={formData.size_volume}
                onChange={(e) => setFormData((prev) => ({ ...prev, size_volume: e.target.value }))}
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
            </div>
          </div>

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

      <div className="flex justify-end space-x-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Updating...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Update Product
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
