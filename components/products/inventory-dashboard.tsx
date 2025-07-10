"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Package, Plus, Minus, Edit, AlertTriangle, TrendingUp, TrendingDown } from "lucide-react"
import { getLocationInventory, adjustInventory } from "@/lib/products"

interface InventoryItem {
  id: string
  product_id: string
  current_stock: number
  reorder_level: number
  unit_cost?: number
  location_price?: number
  last_restocked?: string | null
  products?: {
    id: string
    name: string
    sku?: string
    brand?: string
    base_retail_price: number
    size_volume?: string
    unit?: string
    product_categories?: {
      id: string
      name: string
      color: string
    }
  }
  locations?: {
    id: string
    name: string
    slug: string
  }
}

interface InventoryDashboardProps {
  currentLocationId: string
  locationName: string
  onStockAdjustment?: (inventoryId: string, adjustment: number, type: string, notes?: string) => Promise<void>
}

export function InventoryDashboard({ currentLocationId, locationName, onStockAdjustment }: InventoryDashboardProps) {
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [filteredInventory, setFilteredInventory] = useState<InventoryItem[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [adjustmentDialog, setAdjustmentDialog] = useState<{
    isOpen: boolean
    item: InventoryItem | null
  }>({
    isOpen: false,
    item: null,
  })
  const [adjustmentForm, setAdjustmentForm] = useState({
    type: "manual",
    quantity: "",
    notes: "",
  })

  useEffect(() => {
    const fetchInventory = async () => {
      if (!currentLocationId) return

      setIsLoading(true)
      setError(null)

      try {
        console.log("Fetching inventory for location:", currentLocationId)
        const inventoryData = await getLocationInventory(currentLocationId)
        console.log("Inventory data received:", inventoryData.length, "items")
        setInventory(inventoryData)
      } catch (error) {
        console.error("Error fetching inventory:", error)
        setError(error instanceof Error ? error.message : "Failed to fetch inventory")
      } finally {
        setIsLoading(false)
      }
    }

    fetchInventory()
  }, [currentLocationId])

  // Filter inventory
  useEffect(() => {
    let filtered = inventory

    if (searchTerm) {
      filtered = filtered.filter(
        (item) =>
          item.products?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.products?.brand?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.products?.sku?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((item) => item.products?.product_categories?.name === categoryFilter)
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((item) => {
        const stockStatus = getStockStatus(item.current_stock, item.reorder_level)
        return stockStatus === statusFilter
      })
    }

    setFilteredInventory(filtered)
  }, [inventory, searchTerm, categoryFilter, statusFilter])

  const getStockStatus = (currentStock: number, reorderLevel: number) => {
    if (currentStock === 0) return "out_of_stock"
    if (currentStock <= reorderLevel) return "low_stock"
    return "in_stock"
  }

  const openAdjustmentDialog = (item: InventoryItem) => {
    setAdjustmentDialog({ isOpen: true, item })
    setAdjustmentForm({
      type: "manual",
      quantity: "",
      notes: "",
    })
  }

  const closeAdjustmentDialog = () => {
    setAdjustmentDialog({ isOpen: false, item: null })
    setAdjustmentForm({
      type: "manual",
      quantity: "",
      notes: "",
    })
  }

  const handleStockAdjustmentSubmit = async () => {
    if (!adjustmentDialog.item || !adjustmentForm.quantity) return

    try {
      const adjustment = Number.parseInt(adjustmentForm.quantity) || 0
      await adjustInventory(
        adjustmentDialog.item.id,
        adjustment,
        adjustmentForm.type,
        adjustmentForm.notes || undefined,
      )

      // Update local state
      setInventory((prev) =>
        prev.map((item) =>
          item.id === adjustmentDialog.item!.id
            ? {
                ...item,
                current_stock: Math.max(0, item.current_stock + adjustment),
                last_restocked: adjustment > 0 ? new Date().toISOString() : item.last_restocked,
              }
            : item,
        ),
      )

      closeAdjustmentDialog()
    } catch (error) {
      console.error("Error adjusting stock:", error)
      alert("Failed to adjust stock. Please try again.")
    }
  }

  const getStockStatusBadge = (currentStock: number, reorderLevel: number) => {
    const status = getStockStatus(currentStock, reorderLevel)
    switch (status) {
      case "out_of_stock":
        return <Badge variant="destructive">Out of Stock</Badge>
      case "low_stock":
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
            Low Stock
          </Badge>
        )
      case "in_stock":
        return <Badge variant="default">In Stock</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  const getStockIcon = (currentStock: number, reorderLevel: number) => {
    if (currentStock === 0) {
      return <AlertTriangle className="h-4 w-4 text-red-500" />
    } else if (currentStock <= reorderLevel) {
      return <TrendingDown className="h-4 w-4 text-yellow-500" />
    } else {
      return <TrendingUp className="h-4 w-4 text-green-500" />
    }
  }

  const categories = Array.from(
    new Set(inventory.map((item) => item.products?.product_categories?.name).filter(Boolean)),
  )
  const totalProducts = inventory.length
  const lowStockCount = inventory.filter(
    (item) => getStockStatus(item.current_stock, item.reorder_level) === "low_stock",
  ).length
  const outOfStockCount = inventory.filter(
    (item) => getStockStatus(item.current_stock, item.reorder_level) === "out_of_stock",
  ).length
  const totalValue = inventory.reduce((sum, item) => sum + item.current_stock * (item.unit_cost || 0), 0)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading inventory...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Error Loading Inventory</h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Inventory Dashboard</h2>
          <p className="text-muted-foreground">
            Current inventory for <span className="font-medium">{locationName}</span>
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Package className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Total Products</p>
                <p className="text-2xl font-bold">{totalProducts}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingDown className="h-4 w-4 text-yellow-500" />
              <div>
                <p className="text-sm font-medium">Low Stock</p>
                <p className="text-2xl font-bold text-yellow-600">{lowStockCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-sm font-medium">Out of Stock</p>
                <p className="text-2xl font-bold text-red-600">{outOfStockCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm font-medium">Total Value</p>
                <p className="text-2xl font-bold text-green-600">${totalValue.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category!}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="in_stock">In Stock</SelectItem>
                <SelectItem value="low_stock">Low Stock</SelectItem>
                <SelectItem value="out_of_stock">Out of Stock</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle>Current Inventory ({filteredInventory.length} products)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Current Stock</TableHead>
                  <TableHead>Reorder Level</TableHead>
                  <TableHead>Unit Cost</TableHead>
                  <TableHead>Retail Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Restocked</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInventory.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <Package className="h-8 w-8 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{item.products?.name || "Unknown Product"}</p>
                          <p className="text-sm text-muted-foreground">
                            {item.products?.brand && `${item.products.brand} • `}
                            {item.products?.sku || "No SKU"}
                          </p>
                          {item.products?.size_volume && item.products?.unit && (
                            <p className="text-xs text-muted-foreground">
                              {item.products.size_volume} {item.products.unit}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.products?.product_categories ? (
                        <div className="flex items-center space-x-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: item.products.product_categories.color }}
                          />
                          <span>{item.products.product_categories.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">No Category</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {getStockIcon(item.current_stock, item.reorder_level)}
                        <span className="font-medium">{item.current_stock}</span>
                      </div>
                    </TableCell>
                    <TableCell>{item.reorder_level}</TableCell>
                    <TableCell>${(item.unit_cost || 0).toFixed(2)}</TableCell>
                    <TableCell>${(item.location_price || item.products?.base_retail_price || 0).toFixed(2)}</TableCell>
                    <TableCell>{getStockStatusBadge(item.current_stock, item.reorder_level)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {item.last_restocked ? new Date(item.last_restocked).toLocaleDateString() : "Never"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => openAdjustmentDialog(item)}>
                        <Edit className="h-3 w-3 mr-1" />
                        Adjust
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredInventory.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              {inventory.length === 0
                ? "No inventory items found for this location."
                : "No inventory items found matching your criteria."}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stock Adjustment Dialog */}
      <Dialog open={adjustmentDialog.isOpen} onOpenChange={(open) => !open && closeAdjustmentDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust Stock - {adjustmentDialog.item?.products?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Current Stock</Label>
              <p className="text-2xl font-bold">{adjustmentDialog.item?.current_stock || 0}</p>
            </div>

            <div>
              <Label htmlFor="adjustment_type">Adjustment Type</Label>
              <Select
                value={adjustmentForm.type}
                onValueChange={(value) => setAdjustmentForm((prev) => ({ ...prev, type: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Manual Adjustment</SelectItem>
                  <SelectItem value="restock">Restock</SelectItem>
                  <SelectItem value="sale">Sale</SelectItem>
                  <SelectItem value="damage">Damage/Loss</SelectItem>
                  <SelectItem value="return">Return</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="quantity">Quantity Change</Label>
              <div className="flex items-center space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setAdjustmentForm((prev) => ({
                      ...prev,
                      quantity: String(Math.max(-999, (Number.parseInt(prev.quantity) || 0) - 1)),
                    }))
                  }
                >
                  <Minus className="h-3 w-3" />
                </Button>
                <Input
                  id="quantity"
                  type="number"
                  value={adjustmentForm.quantity}
                  onChange={(e) => setAdjustmentForm((prev) => ({ ...prev, quantity: e.target.value }))}
                  placeholder="0"
                  className="text-center"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setAdjustmentForm((prev) => ({
                      ...prev,
                      quantity: String((Number.parseInt(prev.quantity) || 0) + 1),
                    }))
                  }
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Use positive numbers to add stock, negative to remove
              </p>
            </div>

            <div>
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                value={adjustmentForm.notes}
                onChange={(e) => setAdjustmentForm((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Reason for adjustment..."
                rows={3}
              />
            </div>

            {adjustmentForm.quantity && adjustmentDialog.item && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium">Preview:</p>
                <p className="text-sm text-muted-foreground">
                  {adjustmentDialog.item.current_stock} →{" "}
                  {Math.max(0, adjustmentDialog.item.current_stock + (Number.parseInt(adjustmentForm.quantity) || 0))}
                </p>
              </div>
            )}

            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={closeAdjustmentDialog}>
                Cancel
              </Button>
              <Button onClick={handleStockAdjustmentSubmit} disabled={!adjustmentForm.quantity}>
                Apply Adjustment
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
