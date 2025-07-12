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
import { toast } from "sonner"
import { createClient } from "@/lib/supabase"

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
  const [loading, setLoading] = useState(false)
  const [dataLoading, setDataLoading] = useState(true)

  const [packageData, setPackageData] = useState({
    name: "",
    description: "",
    expires_months: 12,
  })

  const [packageItems, setPackageItems] = useState<PackageItem[]>([])
  const [selectedLocations, setSelectedLocations] = useState<string[]>([])
  const [customPrice, setCustomPrice] = useState("")

  // Load data on component mount
  useEffect(() => {
    loadInitialData()
  }, [])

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
        // Use fallback data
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
        // Use fallback data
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
        // Use fallback data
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

  // Calculate suggested price whenever items change
  const totalValue = packageItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const suggestedPrice = totalValue * 0.85 // 15% package discount
  const savings = totalValue - (Number.parseFloat(customPrice) || suggestedPrice)

  // Set suggested price as default when items change
  useEffect(() => {
    if (packageItems.length > 0 && !customPrice) {
      setCustomPrice(suggestedPrice.toFixed(2))
    }
  }, [suggestedPrice, packageItems.length])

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

  const validateForm = (): string | null => {
    if (!packageData.name.trim()) {
      return "Package name is required"
    }
    if (packageItems.length === 0) {
      return "Package must include at least one treatment or product"
    }
    if (!customPrice || Number.parseFloat(customPrice) <= 0) {
      return "Package price must be greater than 0"
    }
    if (selectedLocations.length === 0) {
      return "Package must be available at least one location"
    }
    if (packageData.expires_months < 1 || packageData.expires_months > 24) {
      return "Package expiration must be between 1 and 24 months"
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const validationError = validateForm()
    if (validationError) {
      toast.error(validationError)
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()

      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("User not authenticated")

      // Create the package
      const { data: packageRecord, error: packageError } = await supabase
        .from("packages")
        .insert({
          name: packageData.name.trim(),
          description: packageData.description.trim() || null,
          total_price: Number.parseFloat(customPrice),
          expires_months: packageData.expires_months,
          created_by: user.id,
        })
        .select()
        .single()

      if (packageError) throw packageError

      // Add treatments
      const treatmentItems = packageItems.filter((item) => item.type === "treatment")
      if (treatmentItems.length > 0) {
        const { error: treatmentsError } = await supabase.from("package_treatments").insert(
          treatmentItems.map((item) => ({
            package_id: packageRecord.id,
            treatment_id: item.id,
            quantity: item.quantity,
          })),
        )
        if (treatmentsError) throw treatmentsError
      }

      // Add products
      const productItems = packageItems.filter((item) => item.type === "product")
      if (productItems.length > 0) {
        const { error: productsError } = await supabase.from("package_products").insert(
          productItems.map((item) => ({
            package_id: packageRecord.id,
            product_id: item.id,
            quantity: item.quantity,
          })),
        )
        if (productsError) throw productsError
      }

      // Add location assignments
      if (selectedLocations.length > 0) {
        const { error: locationsError } = await supabase.from("package_locations").insert(
          selectedLocations.map((locationId) => ({
            package_id: packageRecord.id,
            location_id: locationId,
            assigned_by: user.id,
          })),
        )
        if (locationsError) throw locationsError
      }

      toast.success("Package created successfully!")

      // Reset form
      setPackageData({ name: "", description: "", expires_months: 12 })
      setPackageItems([])
      setSelectedLocations([])
      setCustomPrice("")
    } catch (error) {
      console.error("Error creating package:", error)
      toast.error("Failed to create package. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const treatmentItems = packageItems.filter((item) => item.type === "treatment")
  const productItems = packageItems.filter((item) => item.type === "product")

  if (dataLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Package className="h-6 w-6" />
          <h1 className="text-2xl font-bold">Create Treatment + Product Package</h1>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
            <p className="text-muted-foreground">Loading form data...</p>
          </div>
        </div>
      </div>
    )
  }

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
                        onChange={(e) => setCustomPrice(e.target.value)}
                        placeholder="0.00"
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
          <Button type="button" variant="outline" disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading || packageItems.length === 0 || selectedLocations.length === 0}>
            {loading ? "Creating..." : "Create Package"}
          </Button>
        </div>
      </form>
    </div>
  )
}
