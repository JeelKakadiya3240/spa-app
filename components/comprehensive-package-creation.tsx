"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Minus, PackageIcon, DollarSign, AlertTriangle, CheckCircle } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import {
  getAvailableTreatments,
  getAvailableProducts,
  getActiveLocations,
  createPackage,
  updatePackage,
  validatePackageAtLocations,
  getLocationAvailability,
  calculatePackageValue,
  type Treatment,
  type Product,
  type Location,
  type CreatePackageData,
  type ValidationResult,
  type LocationAvailability,
} from "@/lib/comprehensive-packages"

interface TreatmentItem {
  treatment_id: string
  quantity: number
  treatment?: Treatment
}

interface ProductItem {
  product_id: string
  quantity: number
  product?: Product
}

interface ComprehensivePackageCreationProps {
  existingPackage?: any
  onSuccess?: (packageData: any) => void
  onCancel?: () => void
}

export default function ComprehensivePackageCreation({
  existingPackage,
  onSuccess,
  onCancel,
}: ComprehensivePackageCreationProps) {
  // Form state
  const [packageName, setPackageName] = useState(existingPackage?.name || "")
  const [packageDescription, setPackageDescription] = useState(existingPackage?.description || "")
  const [packagePrice, setPackagePrice] = useState(existingPackage?.total_price || 0)
  const [expiresMonths, setExpiresMonths] = useState(existingPackage?.expires_months || 12)

  // Items state
  const [treatmentItems, setTreatmentItems] = useState<TreatmentItem[]>([])
  const [productItems, setProductItems] = useState<ProductItem[]>([])
  const [selectedLocations, setSelectedLocations] = useState<string[]>([])
  const [locationPrices, setLocationPrices] = useState<{ [locationId: string]: number }>({})

  // Data state
  const [availableTreatments, setAvailableTreatments] = useState<Treatment[]>([])
  const [availableProducts, setAvailableProducts] = useState<Product[]>([])
  const [activeLocations, setActiveLocations] = useState<Location[]>([])

  // UI state
  const [isLoading, setIsLoading] = useState(false)
  const [isValidating, setIsValidating] = useState(false)
  const [validation, setValidation] = useState<ValidationResult | null>(null)
  const [locationAvailability, setLocationAvailability] = useState<LocationAvailability[]>([])
  const [showValidation, setShowValidation] = useState(false)
  const [activeTab, setActiveTab] = useState("basic")

  // Load initial data
  useEffect(() => {
    loadInitialData()
  }, [])

  // Load existing package data
  useEffect(() => {
    if (existingPackage) {
      loadExistingPackageData()
    }
  }, [existingPackage])

  const loadInitialData = async () => {
    try {
      setIsLoading(true)
      const [treatments, products, locations] = await Promise.all([
        getAvailableTreatments(),
        getAvailableProducts(),
        getActiveLocations(),
      ])

      setAvailableTreatments(treatments)
      setAvailableProducts(products)
      setActiveLocations(locations)
    } catch (error) {
      console.error("Error loading initial data:", error)
      toast({
        title: "Error",
        description: "Failed to load package creation data",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loadExistingPackageData = () => {
    if (!existingPackage) return

    // Load treatments
    const treatments =
      existingPackage.treatments?.map((pt) => ({
        treatment_id: pt.treatment_id,
        quantity: pt.quantity,
        treatment: pt.treatment,
      })) || []
    setTreatmentItems(treatments)

    // Load products
    const products =
      existingPackage.products?.map((pp) => ({
        product_id: pp.product_id,
        quantity: pp.quantity,
        product: pp.product,
      })) || []
    setProductItems(products)

    // Load locations
    const locations = existingPackage.locations?.map((pl) => pl.location_id) || []
    setSelectedLocations(locations)

    // Load location prices
    const prices: { [locationId: string]: number } = {}
    existingPackage.locations?.forEach((pl) => {
      if (pl.custom_price) {
        prices[pl.location_id] = pl.custom_price
      }
    })
    setLocationPrices(prices)
  }

  const addTreatmentItem = () => {
    setTreatmentItems([...treatmentItems, { treatment_id: "", quantity: 1 }])
  }

  const removeTreatmentItem = (index: number) => {
    setTreatmentItems(treatmentItems.filter((_, i) => i !== index))
  }

  const updateTreatmentItem = (index: number, field: keyof TreatmentItem, value: any) => {
    const updated = [...treatmentItems]
    updated[index] = { ...updated[index], [field]: value }

    // If treatment_id changed, find and attach treatment data
    if (field === "treatment_id") {
      const treatment = availableTreatments.find((t) => t.id === value)
      updated[index].treatment = treatment
    }

    setTreatmentItems(updated)
  }

  const addProductItem = () => {
    setProductItems([...productItems, { product_id: "", quantity: 1 }])
  }

  const removeProductItem = (index: number) => {
    setProductItems(productItems.filter((_, i) => i !== index))
  }

  const updateProductItem = (index: number, field: keyof ProductItem, value: any) => {
    const updated = [...productItems]
    updated[index] = { ...updated[index], [field]: value }

    // If product_id changed, find and attach product data
    if (field === "product_id") {
      const product = availableProducts.find((p) => p.id === value)
      updated[index].product = product
    }

    setProductItems(updated)
  }

  const toggleLocation = (locationId: string) => {
    if (selectedLocations.includes(locationId)) {
      setSelectedLocations(selectedLocations.filter((id) => id !== locationId))
      // Remove custom price when location is deselected
      const newPrices = { ...locationPrices }
      delete newPrices[locationId]
      setLocationPrices(newPrices)
    } else {
      setSelectedLocations([...selectedLocations, locationId])
    }
  }

  const updateLocationPrice = (locationId: string, price: number) => {
    setLocationPrices({
      ...locationPrices,
      [locationId]: price,
    })
  }

  const validatePackage = async () => {
    if (selectedLocations.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please select at least one location",
        variant: "destructive",
      })
      return
    }

    setIsValidating(true)
    try {
      const packageData: CreatePackageData = {
        name: packageName,
        description: packageDescription,
        total_price: packagePrice,
        expires_months: expiresMonths,
        treatments: treatmentItems.filter((item) => item.treatment_id),
        products: productItems.filter((item) => item.product_id),
        locations: selectedLocations,
        location_prices: locationPrices,
      }

      const [validationResult, availability] = await Promise.all([
        validatePackageAtLocations(packageData, selectedLocations),
        getLocationAvailability(packageData, selectedLocations),
      ])

      setValidation(validationResult)
      setLocationAvailability(availability)
      setShowValidation(true)
    } catch (error) {
      console.error("Error validating package:", error)
      toast({
        title: "Validation Error",
        description: "Failed to validate package",
        variant: "destructive",
      })
    } finally {
      setIsValidating(false)
    }
  }

  const calculateTotals = async () => {
    try {
      const result = await calculatePackageValue(treatmentItems, productItems)
      return result
    } catch (error) {
      console.error("Error calculating totals:", error)
      return { treatmentTotal: 0, productTotal: 0, individualTotal: 0 }
    }
  }

  const [totals, setTotals] = useState({ treatmentTotal: 0, productTotal: 0, individualTotal: 0 })

  useEffect(() => {
    calculateTotals().then(setTotals)
  }, [treatmentItems, productItems])

  const handleSubmit = async () => {
    if (!validation?.isValid) {
      toast({
        title: "Validation Required",
        description: "Please validate the package before saving",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    try {
      const packageData: CreatePackageData = {
        name: packageName,
        description: packageDescription,
        total_price: packagePrice,
        expires_months: expiresMonths,
        treatments: treatmentItems.filter((item) => item.treatment_id),
        products: productItems.filter((item) => item.product_id),
        locations: selectedLocations,
        location_prices: locationPrices,
      }

      let result: any
      if (existingPackage) {
        result = await updatePackage(existingPackage.id, packageData)
        toast({
          title: "Success",
          description: "Package updated successfully",
        })
      } else {
        result = await createPackage(packageData)
        toast({
          title: "Success",
          description: "Package created successfully",
        })
      }

      onSuccess?.(result)
    } catch (error) {
      console.error("Error saving package:", error)
      toast({
        title: "Error",
        description: "Failed to save package",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading && !existingPackage) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Loading package creation form...</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PackageIcon className="h-5 w-5" />
            {existingPackage ? "Edit Package" : "Create New Package"}
          </CardTitle>
          <CardDescription>
            {existingPackage
              ? "Update package details, treatments, products, and locations"
              : "Create a comprehensive package with treatments, products, and location availability"}
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="treatments">Treatments</TabsTrigger>
          <TabsTrigger value="products">Products</TabsTrigger>
          <TabsTrigger value="locations">Locations</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Package Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Package Name</Label>
                  <Input
                    id="name"
                    value={packageName}
                    onChange={(e) => setPackageName(e.target.value)}
                    placeholder="Enter package name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="price">Package Price ($)</Label>
                  <Input
                    id="price"
                    type="number"
                    value={packagePrice}
                    onChange={(e) => setPackagePrice(Number(e.target.value))}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={packageDescription}
                  onChange={(e) => setPackageDescription(e.target.value)}
                  placeholder="Enter package description"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="expires">Expires After (Months)</Label>
                <Select value={expiresMonths.toString()} onValueChange={(value) => setExpiresMonths(Number(value))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3">3 Months</SelectItem>
                    <SelectItem value="6">6 Months</SelectItem>
                    <SelectItem value="12">12 Months</SelectItem>
                    <SelectItem value="24">24 Months</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="treatments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Treatments
                <Button onClick={addTreatmentItem} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Treatment
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {treatmentItems.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  No treatments added yet. Click "Add Treatment" to get started.
                </div>
              ) : (
                treatmentItems.map((item, index) => (
                  <div key={index} className="flex items-center gap-4 p-4 border rounded-lg">
                    <div className="flex-1">
                      <Select
                        value={item.treatment_id}
                        onValueChange={(value) => updateTreatmentItem(index, "treatment_id", value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select treatment" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableTreatments.map((treatment) => (
                            <SelectItem key={treatment.id} value={treatment.id}>
                              {treatment.name} - ${treatment.base_price}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-24">
                      <Input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateTreatmentItem(index, "quantity", Number(e.target.value))}
                        min="1"
                        placeholder="Qty"
                      />
                    </div>
                    {item.treatment && (
                      <div className="text-sm text-muted-foreground">
                        ${(item.treatment.base_price * item.quantity).toFixed(2)}
                      </div>
                    )}
                    <Button variant="outline" size="sm" onClick={() => removeTreatmentItem(index)}>
                      <Minus className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Products
                <Button onClick={addProductItem} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Product
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {productItems.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  No products added yet. Click "Add Product" to get started.
                </div>
              ) : (
                productItems.map((item, index) => (
                  <div key={index} className="flex items-center gap-4 p-4 border rounded-lg">
                    <div className="flex-1">
                      <Select
                        value={item.product_id}
                        onValueChange={(value) => updateProductItem(index, "product_id", value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableProducts.map((product) => (
                            <SelectItem key={product.id} value={product.id}>
                              {product.name} {product.brand && `(${product.brand})`} - ${product.base_retail_price}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-24">
                      <Input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateProductItem(index, "quantity", Number(e.target.value))}
                        min="1"
                        placeholder="Qty"
                      />
                    </div>
                    {item.product && (
                      <div className="text-sm text-muted-foreground">
                        ${(item.product.base_retail_price * item.quantity).toFixed(2)}
                      </div>
                    )}
                    <Button variant="outline" size="sm" onClick={() => removeProductItem(index)}>
                      <Minus className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="locations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Location Availability</CardTitle>
              <CardDescription>Select which locations this package will be available at</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeLocations.map((location) => (
                <div key={location.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={selectedLocations.includes(location.id)}
                      onCheckedChange={() => toggleLocation(location.id)}
                    />
                    <div>
                      <div className="font-medium">{location.name}</div>
                      {location.address && <div className="text-sm text-muted-foreground">{location.address}</div>}
                    </div>
                  </div>
                  {selectedLocations.includes(location.id) && (
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`price-${location.id}`} className="text-sm">
                        Custom Price:
                      </Label>
                      <Input
                        id={`price-${location.id}`}
                        type="number"
                        value={locationPrices[location.id] || ""}
                        onChange={(e) => updateLocationPrice(location.id, Number(e.target.value))}
                        placeholder={`$${packagePrice}`}
                        className="w-24"
                        min="0"
                        step="0.01"
                      />
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Package Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Package Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-blue-600">${totals.treatmentTotal.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Treatment Value</div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">${totals.productTotal.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Product Value</div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-purple-600">${totals.individualTotal.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Individual Total</div>
            </div>
          </div>

          <Separator className="my-4" />

          <div className="flex justify-between items-center">
            <div className="text-lg font-semibold">Package Price: ${packagePrice.toFixed(2)}</div>
            <div className="text-lg font-semibold">
              Savings: ${Math.max(0, totals.individualTotal - packagePrice).toFixed(2)}
              {totals.individualTotal > packagePrice && (
                <span className="text-green-600 ml-2">
                  ({(((totals.individualTotal - packagePrice) / totals.individualTotal) * 100).toFixed(1)}% off)
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Validation Results */}
      {showValidation && validation && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {validation.isValid ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-red-600" />
              )}
              Validation Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {validation.errors.length > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div className="font-semibold mb-2">Errors:</div>
                  <ul className="list-disc list-inside space-y-1">
                    {validation.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {validation.warnings.length > 0 && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <div className="font-semibold mb-2">Warnings:</div>
                  <ul className="list-disc list-inside space-y-1">
                    {validation.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {validation.isValid && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>Package validation passed! Ready to save.</AlertDescription>
              </Alert>
            )}

            {/* Location Availability */}
            {locationAvailability.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-semibold">Location Availability:</h4>
                {locationAvailability.map((location) => (
                  <Card key={location.location_id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{location.location_name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {location.missing_treatments.length > 0 && (
                        <div className="flex items-center gap-2">
                          <Badge variant="destructive">Missing Treatments</Badge>
                          <span className="text-sm">{location.missing_treatments.length} treatments not available</span>
                        </div>
                      )}
                      {location.missing_products.length > 0 && (
                        <div className="flex items-center gap-2">
                          <Badge variant="destructive">Missing Products</Badge>
                          <span className="text-sm">{location.missing_products.length} products not available</span>
                        </div>
                      )}
                      {location.low_stock_products.length > 0 && (
                        <div className="space-y-1">
                          <Badge variant="outline">Low Stock</Badge>
                          {location.low_stock_products.map((product) => (
                            <div key={product.product_id} className="text-sm text-muted-foreground ml-2">
                              {product.product_name}: {product.current_stock} available, {product.required_quantity}{" "}
                              required
                            </div>
                          ))}
                        </div>
                      )}
                      {location.missing_treatments.length === 0 &&
                        location.missing_products.length === 0 &&
                        location.low_stock_products.length === 0 && (
                          <div className="flex items-center gap-2">
                            <Badge variant="default">All Available</Badge>
                            <span className="text-sm text-green-600">All items available at this location</span>
                          </div>
                        )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex justify-between">
        <div className="space-x-2">
          <Button variant="outline" onClick={validatePackage} disabled={isValidating}>
            {isValidating ? "Validating..." : "Validate Package"}
          </Button>
        </div>

        <div className="space-x-2">
          {onCancel && (
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button onClick={handleSubmit} disabled={isLoading || !validation?.isValid}>
            {isLoading ? "Saving..." : existingPackage ? "Update Package" : "Create Package"}
          </Button>
        </div>
      </div>
    </div>
  )
}
