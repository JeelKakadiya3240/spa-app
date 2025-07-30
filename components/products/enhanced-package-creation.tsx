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
import { Plus, Minus, X, Package, Scissors } from "lucide-react"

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

export default function EnhancedPackageCreation() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [packageData, setPackageData] = useState({
    name: "",
    description: "",
    expires_months: 12,
    is_active: true,
  })
  const [packageItems, setPackageItems] = useState<PackageItem[]>([])
  const [selectedLocations, setSelectedLocations] = useState<string[]>([])
  const [suggestedPrice, setSuggestedPrice] = useState(0)
  const [customPrice, setCustomPrice] = useState("0.00")

  // Mock data - replace with actual API calls
  useEffect(() => {
    const mockTreatments: Treatment[] = [
      { id: "treat-1", name: "Vitamin C Facial", base_price: 85, duration: 60 },
      { id: "treat-2", name: "Hydrating Treatment", base_price: 75, duration: 45 },
      { id: "treat-3", name: "Deep Cleansing Facial", base_price: 95, duration: 75 },
    ]

    const mockProducts: Product[] = [
      { id: "prod-1", name: "Vitamin C Serum", brand: "SkinCare Pro", base_retail_price: 45, size_volume: "30ml" },
      { id: "prod-2", name: "Daily Moisturizer", brand: "HydraGlow", base_retail_price: 32, size_volume: "50ml" },
      { id: "prod-3", name: "Gentle Cleanser", brand: "PureSkin", base_retail_price: 28, size_volume: "150ml" },
    ]

    const mockLocations: Location[] = [
      { id: "loc-1", name: "Downtown Spa" },
      { id: "loc-2", name: "Uptown Spa" },
      { id: "loc-3", name: "Mall Spa" },
    ]

    setTreatments(mockTreatments)
    setProducts(mockProducts)
    setLocations(mockLocations)
  }, [])

  // Calculate suggested price
  useEffect(() => {
    const totalValue = packageItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const discountedPrice = totalValue * 0.85 // 15% package discount
    setSuggestedPrice(discountedPrice)
    if (!customPrice || customPrice === "0.00") {
      setCustomPrice(discountedPrice.toFixed(2))
    }
  }, [packageItems])

  const addTreatment = (treatmentId: string) => {
    const treatment = treatments.find((t) => t.id === treatmentId)
    if (!treatment) return

    const existingItem = packageItems.find((item) => item.id === treatmentId && item.type === "treatment")
    if (existingItem) {
      setPackageItems((prev) =>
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
      setPackageItems((prev) => [...prev, newItem])
    }
  }

  const addProduct = (productId: string) => {
    const product = products.find((p) => p.id === productId)
    if (!product) return

    const existingItem = packageItems.find((item) => item.id === productId && item.type === "product")
    if (existingItem) {
      setPackageItems((prev) =>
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
      setPackageItems((prev) => [...prev, newItem])
    }
  }

  const updateItemQuantity = (itemId: string, type: "treatment" | "product", change: number) => {
    setPackageItems(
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
    setPackageItems((prev) => prev.filter((item) => !(item.id === itemId && item.type === type)))
  }

  const handleLocationToggle = (locationId: string, checked: boolean) => {
    if (checked) {
      setSelectedLocations((prev) => [...prev, locationId])
    } else {
      setSelectedLocations((prev) => prev.filter((id) => id !== locationId))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const packagePayload = {
      ...packageData,
      total_price: Number.parseFloat(customPrice),
      treatments: packageItems.filter((item) => item.type === "treatment"),
      products: packageItems.filter((item) => item.type === "product"),
      locations: selectedLocations,
    }

    console.log("Creating package:", packagePayload)
    // TODO: Implement API call to create package
    alert("Package created successfully!")
  }

  const totalValue = packageItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const savings = totalValue - Number.parseFloat(customPrice || "0")
  const treatmentItems = packageItems.filter((item) => item.type === "treatment")
  const productItems = packageItems.filter((item) => item.type === "product")

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Package className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Create Treatment + Product Package</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Package Information */}
        <Card>
          <CardHeader>
            <CardTitle>Package Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Package Name *</Label>
                <Input
                  id="name"
                  value={packageData.name}
                  onChange={(e) => setPackageData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Ultimate Glow Package"
                  required
                />
              </div>
              <div>
                <Label htmlFor="expires">Expires After (months) *</Label>
                <Input
                  id="expires"
                  type="number"
                  min="1"
                  max="24"
                  value={packageData.expires_months}
                  onChange={(e) =>
                    setPackageData((prev) => ({ ...prev, expires_months: Number.parseInt(e.target.value) || 12 }))
                  }
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={packageData.description}
                onChange={(e) => setPackageData((prev) => ({ ...prev, description: e.target.value }))}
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
                  <div key={`treatment-${item.id}`} className="flex items-center justify-between p-3 border rounded-lg">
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
                      <Button type="button" size="sm" variant="ghost" onClick={() => removeItem(item.id, "treatment")}>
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
              <Package className="h-5 w-5" />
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
                  <div key={`product-${item.id}`} className="flex items-center justify-between p-3 border rounded-lg">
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
                      <Button type="button" size="sm" variant="ghost" onClick={() => removeItem(item.id, "product")}>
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
        {packageItems.length > 0 && (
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
                      <span>${totalValue.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Suggested Package Price:</span>
                      <span className="text-green-600">${suggestedPrice.toFixed(2)}</span>
                    </div>
                    <Separator />
                    <div>
                      <Label htmlFor="custom_price">Package Price *</Label>
                      <Input
                        id="custom_price"
                        type="number"
                        step="0.01"
                        min="0"
                        value={customPrice}
                        onChange={(e) => setCustomPrice(e.target.value || "0.00")}
                        required
                      />
                    </div>
                    {savings > 0 && (
                      <div className="text-sm text-green-600">
                        Customer saves: ${savings.toFixed(2)} ({((savings / totalValue) * 100).toFixed(0)}%)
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
                    id={`location-${location.id}`}
                    checked={selectedLocations.includes(location.id)}
                    onCheckedChange={(checked) => handleLocationToggle(location.id, checked as boolean)}
                  />
                  <Label htmlFor={`location-${location.id}`}>{location.name}</Label>
                </div>
              ))}
            </div>

            {selectedLocations.length > 0 && (
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-1">Package will be available at:</p>
                <div className="flex flex-wrap gap-1">
                  {selectedLocations.map((locationId) => {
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

        {/* Submit Button */}
        <div className="flex justify-end space-x-2">
          <Button type="button" variant="outline">
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={
              packageItems.length === 0 || selectedLocations.length === 0 || !customPrice || customPrice === "0.00"
            }
          >
            Create Package
          </Button>
        </div>
      </form>
    </div>
  )
}
