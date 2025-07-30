"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { AlertTriangle, Package, Plus, Minus, Search, Filter, DollarSign, AlertCircle, CheckCircle } from "lucide-react"

interface Product {
  id: string
  name: string
  sku: string
  brand: string | null
  size_volume: string
  unit: string
  base_retail_price: number
  is_active: boolean
}

interface ProductInventory {
  id: string
  product_id: string
  location_id: string
  current_stock: number
  last_restocked: string | null
  created_at: string
  updated_at: string
  product?: Product
  location?: {
    id: string
    name: string
  }
}

interface StockAdjustment {
  product_id: string
  location_id: string
  adjustment_type: "restock" | "sale" | "damage" | "transfer" | "correction"
  quantity_change: number
  reason: string
  reference_number?: string
}

interface InventoryDashboardProps {
  locationId?: string
  onLocationChange?: (locationId: string) => void
}

export function InventoryDashboard({ locationId, onLocationChange }: InventoryDashboardProps) {
  const [inventory, setInventory] = useState<ProductInventory[]>([])
  const [filteredInventory, setFilteredInventory] = useState<ProductInventory[]>([])
  const [locations, setLocations] = useState<Array<{ id: string; name: string }>>([])
  const [selectedLocation, setSelectedLocation] = useState<string>(locationId || "")
  const [searchTerm, setSearchTerm] = useState("")
  const [stockFilter, setStockFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Stock adjustment dialog state
  const [showAdjustmentDialog, setShowAdjustmentDialog] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<ProductInventory | null>(null)
  const [adjustmentData, setAdjustmentData] = useState<StockAdjustment>({
    product_id: "",
    location_id: "",
    adjustment_type: "restock",
    quantity_change: 0,
    reason: "",
    reference_number: "",
  })

  useEffect(() => {
    fetchLocations()
  }, [])

  useEffect(() => {
    if (selectedLocation) {
      fetchInventory()
    }
  }, [selectedLocation])

  useEffect(() => {
    filterInventory()
  }, [inventory, searchTerm, stockFilter])

  const fetchLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      if (!response.ok) throw new Error("Failed to fetch locations")
      const data = await response.json()
      setLocations(data)

      // Set first location as default if none selected
      if (!selectedLocation && data.length > 0) {
        setSelectedLocation(data[0].id)
      }
    } catch (error) {
      console.error("Error fetching locations:", error)
      setError("Failed to load locations")
    }
  }

  const fetchInventory = async () => {
    if (!selectedLocation) return

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/products/inventory?location_id=${selectedLocation}`)
      if (!response.ok) throw new Error("Failed to fetch inventory")
      const data = await response.json()
      setInventory(data)
    } catch (error) {
      console.error("Error fetching inventory:", error)
      setError("Failed to load inventory data")
    } finally {
      setIsLoading(false)
    }
  }

  const filterInventory = () => {
    let filtered = inventory

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (item) =>
          item.product?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.product?.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.product?.brand?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Stock level filter
    if (stockFilter !== "all") {
      filtered = filtered.filter((item) => {
        switch (stockFilter) {
          case "in-stock":
            return item.current_stock > 10
          case "low-stock":
            return item.current_stock > 0 && item.current_stock <= 10
          case "out-of-stock":
            return item.current_stock === 0
          default:
            return true
        }
      })
    }

    setFilteredInventory(filtered)
  }

  const handleLocationChange = (newLocationId: string) => {
    setSelectedLocation(newLocationId)
    onLocationChange?.(newLocationId)
  }

  const openAdjustmentDialog = (inventoryItem: ProductInventory) => {
    setSelectedProduct(inventoryItem)
    setAdjustmentData({
      product_id: inventoryItem.product_id,
      location_id: inventoryItem.location_id,
      adjustment_type: "restock",
      quantity_change: 0,
      reason: "",
      reference_number: "",
    })
    setShowAdjustmentDialog(true)
  }

  const handleStockAdjustment = async () => {
    if (!selectedProduct || adjustmentData.quantity_change === 0) return

    try {
      const response = await fetch("/api/products/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adjustmentData),
      })

      if (!response.ok) throw new Error("Failed to adjust stock")

      // Refresh inventory
      await fetchInventory()
      setShowAdjustmentDialog(false)
      setSelectedProduct(null)
    } catch (error) {
      console.error("Error adjusting stock:", error)
      alert("Failed to adjust stock")
    }
  }

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { status: "Out of Stock", color: "destructive", icon: AlertCircle }
    if (stock <= 10) return { status: "Low Stock", color: "warning", icon: AlertTriangle }
    return { status: "In Stock", color: "success", icon: CheckCircle }
  }

  const getInventoryStats = () => {
    const totalProducts = inventory.length
    const inStock = inventory.filter((item) => item.current_stock > 10).length
    const lowStock = inventory.filter((item) => item.current_stock > 0 && item.current_stock <= 10).length
    const outOfStock = inventory.filter((item) => item.current_stock === 0).length
    const totalValue = inventory.reduce(
      (sum, item) => sum + item.current_stock * (item.product?.base_retail_price || 0),
      0,
    )

    return { totalProducts, inStock, lowStock, outOfStock, totalValue }
  }

  const stats = getInventoryStats()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading inventory...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Inventory Dashboard</h2>
          <p className="text-muted-foreground">Monitor and manage product inventory levels</p>
        </div>
        <div className="flex items-center gap-4">
          <Select value={selectedLocation} onValueChange={handleLocationChange}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select location" />
            </SelectTrigger>
            <SelectContent>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProducts}</div>
            <p className="text-xs text-muted-foreground">Products tracked</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Stock</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.inStock}</div>
            <p className="text-xs text-muted-foreground">Well stocked</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.lowStock}</div>
            <p className="text-xs text-muted-foreground">Need restocking</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.outOfStock}</div>
            <p className="text-xs text-muted-foreground">Urgent restock</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
              }).format(stats.totalValue)}
            </div>
            <p className="text-xs text-muted-foreground">Inventory value</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={stockFilter} onValueChange={setStockFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stock Levels</SelectItem>
                <SelectItem value="in-stock">In Stock</SelectItem>
                <SelectItem value="low-stock">Low Stock</SelectItem>
                <SelectItem value="out-of-stock">Out of Stock</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle>Product Inventory ({filteredInventory.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="text-center py-8">
              <p className="text-destructive mb-4">{error}</p>
              <Button onClick={fetchInventory}>Try Again</Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Brand</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Current Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Unit Price</TableHead>
                    <TableHead>Total Value</TableHead>
                    <TableHead>Last Restocked</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInventory.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-8">
                        <div className="text-muted-foreground">
                          {inventory.length === 0 ? "No inventory data found" : "No products match your criteria"}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredInventory.map((item) => {
                      const stockStatus = getStockStatus(item.current_stock)
                      const StatusIcon = stockStatus.icon
                      const totalValue = item.current_stock * (item.product?.base_retail_price || 0)

                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{item.product?.name || "Unknown Product"}</div>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm">{item.product?.sku}</TableCell>
                          <TableCell>{item.product?.brand || "—"}</TableCell>
                          <TableCell>
                            {item.product?.size_volume} {item.product?.unit}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{item.current_stock}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                stockStatus.color === "destructive"
                                  ? "destructive"
                                  : stockStatus.color === "warning"
                                    ? "secondary"
                                    : "default"
                              }
                              className={
                                stockStatus.color === "warning"
                                  ? "bg-yellow-100 text-yellow-800 border-yellow-200"
                                  : stockStatus.color === "success"
                                    ? "bg-green-100 text-green-800 border-green-200"
                                    : ""
                              }
                            >
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {stockStatus.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Intl.NumberFormat("en-US", {
                              style: "currency",
                              currency: "USD",
                            }).format(item.product?.base_retail_price || 0)}
                          </TableCell>
                          <TableCell>
                            {new Intl.NumberFormat("en-US", {
                              style: "currency",
                              currency: "USD",
                            }).format(totalValue)}
                          </TableCell>
                          <TableCell>
                            {item.last_restocked ? new Date(item.last_restocked).toLocaleDateString() : "Never"}
                          </TableCell>
                          <TableCell>
                            <Button variant="outline" size="sm" onClick={() => openAdjustmentDialog(item)}>
                              Adjust
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stock Adjustment Dialog */}
      <Dialog open={showAdjustmentDialog} onOpenChange={setShowAdjustmentDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Adjust Stock Level</DialogTitle>
          </DialogHeader>
          {selectedProduct && (
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Product</Label>
                <p className="font-medium">{selectedProduct.product?.name}</p>
                <p className="text-sm text-muted-foreground">Current stock: {selectedProduct.current_stock}</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adjustment-type">Adjustment Type</Label>
                <Select
                  value={adjustmentData.adjustment_type}
                  onValueChange={(value: any) => setAdjustmentData({ ...adjustmentData, adjustment_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="restock">Restock</SelectItem>
                    <SelectItem value="sale">Sale</SelectItem>
                    <SelectItem value="damage">Damage/Loss</SelectItem>
                    <SelectItem value="transfer">Transfer</SelectItem>
                    <SelectItem value="correction">Correction</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity-change">Quantity Change</Label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setAdjustmentData({
                        ...adjustmentData,
                        quantity_change: Math.max(adjustmentData.quantity_change - 1, -selectedProduct.current_stock),
                      })
                    }
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <Input
                    type="number"
                    value={adjustmentData.quantity_change}
                    onChange={(e) =>
                      setAdjustmentData({
                        ...adjustmentData,
                        quantity_change: Number.parseInt(e.target.value) || 0,
                      })
                    }
                    className="text-center"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setAdjustmentData({
                        ...adjustmentData,
                        quantity_change: adjustmentData.quantity_change + 1,
                      })
                    }
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  New stock level: {selectedProduct.current_stock + adjustmentData.quantity_change}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Reason</Label>
                <Textarea
                  id="reason"
                  placeholder="Enter reason for adjustment..."
                  value={adjustmentData.reason}
                  onChange={(e) => setAdjustmentData({ ...adjustmentData, reason: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reference">Reference Number (Optional)</Label>
                <Input
                  id="reference"
                  placeholder="PO#, Invoice#, etc."
                  value={adjustmentData.reference_number}
                  onChange={(e) => setAdjustmentData({ ...adjustmentData, reference_number: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowAdjustmentDialog(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleStockAdjustment}
                  disabled={adjustmentData.quantity_change === 0 || !adjustmentData.reason.trim()}
                >
                  Apply Adjustment
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
