"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, Package, TrendingDown, RefreshCw } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "@/hooks/use-toast"

interface Product {
  id: string
  name: string
  brand?: string
  sku?: string
  base_retail_price: number
  size_volume?: string
  unit: string
  is_active: boolean
}

interface Location {
  id: string
  name: string
  city?: string
  state?: string
  is_active: boolean
}

interface ProductInventory {
  id: string
  product_id: string
  location_id: string
  current_stock: number
  reorder_level: number
  unit_cost: number
  location_price?: number
  last_restocked?: string
  created_at: string
  updated_at: string
  product?: Product
  location?: Location
}

interface StockAdjustment {
  id: string
  product_id: string
  location_id: string
  adjustment_type: "increase" | "decrease" | "restock" | "correction"
  quantity_change: number
  previous_stock: number
  new_stock: number
  reason?: string
  adjusted_by: string
  created_at: string
  product?: Product
  location?: Location
}

export default function TestInventoryPage() {
  const [inventory, setInventory] = useState<ProductInventory[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
  const [selectedProduct, setSelectedProduct] = useState<string>("all")
  const [adjustmentType, setAdjustmentType] = useState<"increase" | "decrease" | "restock" | "correction">("increase")
  const [adjustmentQuantity, setAdjustmentQuantity] = useState<number>(0)
  const [adjustmentReason, setAdjustmentReason] = useState<string>("")

  // Load initial data
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      await Promise.all([loadInventory(), loadProducts(), loadLocations(), loadAdjustments()])
      toast({
        title: "Success",
        description: "Data loaded successfully",
      })
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const loadInventory = async () => {
    try {
      const response = await fetch("/api/products/inventory")
      if (!response.ok) throw new Error("Failed to fetch inventory")
      const data = await response.json()
      setInventory(data || [])
    } catch (error) {
      console.error("Error loading inventory:", error)
      setInventory([])
    }
  }

  const loadProducts = async () => {
    try {
      const response = await fetch("/api/products")
      if (!response.ok) throw new Error("Failed to fetch products")
      const data = await response.json()
      setProducts(data || [])
    } catch (error) {
      console.error("Error loading products:", error)
      setProducts([])
    }
  }

  const loadLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      if (!response.ok) throw new Error("Failed to fetch locations")
      const data = await response.json()
      setLocations(data || [])
    } catch (error) {
      console.error("Error loading locations:", error)
      setLocations([])
    }
  }

  const loadAdjustments = async () => {
    try {
      const response = await fetch("/api/products/stock-adjustments")
      if (!response.ok) throw new Error("Failed to fetch adjustments")
      const data = await response.json()
      setAdjustments(data || [])
    } catch (error) {
      console.error("Error loading adjustments:", error)
      setAdjustments([])
    }
  }

  const handleStockAdjustment = async () => {
    if (!selectedLocation || !selectedProduct || adjustmentQuantity === 0) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      const response = await fetch("/api/products/stock-adjustments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          product_id: selectedProduct,
          location_id: selectedLocation,
          adjustment_type: adjustmentType,
          quantity_change: adjustmentQuantity,
          reason: adjustmentReason || undefined,
          adjusted_by: "test-user",
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to adjust stock")
      }

      const result = await response.json()
      toast({
        title: "Success",
        description: `Stock adjusted successfully. New stock: ${result.new_stock}`,
      })

      // Reset form
      setSelectedProduct("all")
      setAdjustmentQuantity(0)
      setAdjustmentReason("")

      // Reload data
      await Promise.all([loadInventory(), loadAdjustments()])
    } catch (error) {
      console.error("Error adjusting stock:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to adjust stock",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const getStockStatus = (current: number, reorder: number) => {
    if (current === 0) return { status: "Out of Stock", color: "destructive" as const }
    if (current <= reorder) return { status: "Low Stock", color: "secondary" as const }
    return { status: "In Stock", color: "default" as const }
  }

  const filteredInventory =
    selectedLocation === "all" ? inventory : inventory.filter((item) => item.location_id === selectedLocation)

  const lowStockItems = inventory.filter((item) => item.current_stock <= item.reorder_level)
  const outOfStockItems = inventory.filter((item) => item.current_stock === 0)

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Inventory Test System</h1>
          <p className="text-muted-foreground">Test and manage product inventory across locations</p>
        </div>
        <Button onClick={loadData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh Data
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products.length}</div>
            <p className="text-xs text-muted-foreground">Active products</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory Records</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inventory.length}</div>
            <p className="text-xs text-muted-foreground">Across all locations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <TrendingDown className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{lowStockItems.length}</div>
            <p className="text-xs text-muted-foreground">Need restocking</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{outOfStockItems.length}</div>
            <p className="text-xs text-muted-foreground">Urgent attention needed</p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {outOfStockItems.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {outOfStockItems.length} product{outOfStockItems.length > 1 ? "s are" : " is"} out of stock and need
            immediate restocking.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="inventory" className="space-y-4">
        <TabsList>
          <TabsTrigger value="inventory">Current Inventory</TabsTrigger>
          <TabsTrigger value="adjustments">Stock Adjustments</TabsTrigger>
          <TabsTrigger value="history">Transaction History</TabsTrigger>
        </TabsList>

        <TabsContent value="inventory" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Current Inventory</CardTitle>
              <CardDescription>View and manage current stock levels across all locations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-4">
                <div className="flex-1">
                  <Label htmlFor="location-filter">Filter by Location</Label>
                  <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                    <SelectTrigger>
                      <SelectValue placeholder="All locations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All locations</SelectItem>
                      {locations.map((location) => (
                        <SelectItem key={location.id} value={location.id}>
                          {location.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Current Stock</TableHead>
                      <TableHead>Reorder Level</TableHead>
                      <TableHead>Unit Cost</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Last Restocked</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInventory.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No inventory records found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredInventory.map((item) => {
                        const stockStatus = getStockStatus(item.current_stock, item.reorder_level)
                        return (
                          <TableRow key={item.id}>
                            <TableCell>
                              <div>
                                <div className="font-medium">{item.product?.name || "Unknown Product"}</div>
                                {item.product?.sku && (
                                  <div className="text-sm text-muted-foreground">SKU: {item.product.sku}</div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>{item.location?.name || "Unknown Location"}</TableCell>
                            <TableCell className="font-mono">{item.current_stock}</TableCell>
                            <TableCell className="font-mono">{item.reorder_level}</TableCell>
                            <TableCell className="font-mono">${item.unit_cost.toFixed(2)}</TableCell>
                            <TableCell>
                              <Badge variant={stockStatus.color}>{stockStatus.status}</Badge>
                            </TableCell>
                            <TableCell>
                              {item.last_restocked ? new Date(item.last_restocked).toLocaleDateString() : "Never"}
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="adjustments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Stock Adjustments</CardTitle>
              <CardDescription>Adjust stock levels for products at specific locations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="adjustment-location">Location</Label>
                  <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All locations</SelectItem>
                      {locations.map((location) => (
                        <SelectItem key={location.id} value={location.id}>
                          {location.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adjustment-product">Product</Label>
                  <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All products</SelectItem>
                      {products.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name} {product.sku && `(${product.sku})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adjustment-type">Adjustment Type</Label>
                  <Select value={adjustmentType} onValueChange={(value: any) => setAdjustmentType(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="increase">Increase Stock</SelectItem>
                      <SelectItem value="decrease">Decrease Stock</SelectItem>
                      <SelectItem value="restock">Restock</SelectItem>
                      <SelectItem value="correction">Correction</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adjustment-quantity">Quantity</Label>
                  <Input
                    id="adjustment-quantity"
                    type="number"
                    value={adjustmentQuantity}
                    onChange={(e) => setAdjustmentQuantity(Number.parseInt(e.target.value) || 0)}
                    placeholder="Enter quantity"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adjustment-reason">Reason (Optional)</Label>
                <Input
                  id="adjustment-reason"
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder="Enter reason for adjustment"
                />
              </div>

              <Button onClick={handleStockAdjustment} disabled={loading} className="w-full">
                {loading ? "Processing..." : "Apply Stock Adjustment"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>Recent stock adjustments and changes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Change</TableHead>
                      <TableHead>Previous</TableHead>
                      <TableHead>New Stock</TableHead>
                      <TableHead>Reason</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {adjustments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          No adjustments found
                        </TableCell>
                      </TableRow>
                    ) : (
                      adjustments.slice(0, 20).map((adjustment) => (
                        <TableRow key={adjustment.id}>
                          <TableCell>{new Date(adjustment.created_at).toLocaleDateString()}</TableCell>
                          <TableCell>{adjustment.product?.name || "Unknown"}</TableCell>
                          <TableCell>{adjustment.location?.name || "Unknown"}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{adjustment.adjustment_type}</Badge>
                          </TableCell>
                          <TableCell className="font-mono">
                            {adjustment.adjustment_type === "increase" ? "+" : ""}
                            {adjustment.quantity_change}
                          </TableCell>
                          <TableCell className="font-mono">{adjustment.previous_stock}</TableCell>
                          <TableCell className="font-mono">{adjustment.new_stock}</TableCell>
                          <TableCell>{adjustment.reason || "-"}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
