"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AlertCircle, Package, TrendingUp, TrendingDown, RotateCcw } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface Location {
  id: string
  name: string
  slug: string
}

interface Product {
  id: string
  name: string
  sku: string
  brand: string
  size_volume: string
  unit: string
  base_retail_price: number
  product_categories: {
    name: string
    color: string
  }
}

interface InventoryItem {
  id: string
  product_id: string
  location_id: string
  current_stock: number
  reorder_level: number
  unit_cost: number
  location_price: number
  stock_status: "in_stock" | "low_stock" | "out_of_stock"
  product: Product
  location: Location
}

interface Transaction {
  id: string
  product_id: string
  location_id: string
  transaction_type: string
  quantity_change: number
  quantity_after: number
  reason: string
  notes: string
  created_at: string
  products: {
    name: string
    sku: string
  }
  locations: {
    name: string
  }
}

export default function TestInventoryPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocationId, setSelectedLocationId] = useState<string>("")
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [adjustmentLoading, setAdjustmentLoading] = useState(false)

  // Adjustment form state
  const [selectedProductId, setSelectedProductId] = useState<string>("")
  const [adjustmentType, setAdjustmentType] = useState<"increase" | "decrease" | "set">("increase")
  const [quantity, setQuantity] = useState<number>(1)
  const [reason, setReason] = useState<string>("")
  const [notes, setNotes] = useState<string>("")

  // Debug state
  const [debugInfo, setDebugInfo] = useState<any>({})

  useEffect(() => {
    loadLocations()
  }, [])

  useEffect(() => {
    if (selectedLocationId) {
      loadInventory()
      loadTransactions()
    }
  }, [selectedLocationId])

  const loadLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data = await response.json()
      setLocations(data || [])
      setDebugInfo((prev) => ({ ...prev, locations: data }))

      if (data && data.length > 0) {
        setSelectedLocationId(data[0].id)
      }
    } catch (error) {
      console.error("Error loading locations:", error)
      toast({
        title: "Error",
        description: "Failed to load locations",
        variant: "destructive",
      })
      setDebugInfo((prev) => ({ ...prev, locationError: error.message }))
    } finally {
      setLoading(false)
    }
  }

  const loadInventory = async () => {
    if (!selectedLocationId) return

    try {
      const response = await fetch(`/api/products/inventory?locationId=${selectedLocationId}`)
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data = await response.json()
      setInventory(data || [])
      setDebugInfo((prev) => ({ ...prev, inventory: data }))
    } catch (error) {
      console.error("Error loading inventory:", error)
      toast({
        title: "Error",
        description: "Failed to load inventory",
        variant: "destructive",
      })
      setDebugInfo((prev) => ({ ...prev, inventoryError: error.message }))
    }
  }

  const loadTransactions = async () => {
    if (!selectedLocationId) return

    try {
      const response = await fetch(`/api/products/stock-adjustments?locationId=${selectedLocationId}&limit=20`)
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data = await response.json()
      setTransactions(data || [])
      setDebugInfo((prev) => ({ ...prev, transactions: data }))
    } catch (error) {
      console.error("Error loading transactions:", error)
      toast({
        title: "Error",
        description: "Failed to load transactions",
        variant: "destructive",
      })
      setDebugInfo((prev) => ({ ...prev, transactionError: error.message }))
    }
  }

  const handleStockAdjustment = async () => {
    if (!selectedProductId || !selectedLocationId || quantity <= 0) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setAdjustmentLoading(true)
    try {
      const response = await fetch("/api/products/inventory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          product_id: selectedProductId,
          location_id: selectedLocationId,
          adjustment_type: adjustmentType,
          quantity,
          reason,
          notes,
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
      setSelectedProductId("")
      setQuantity(1)
      setReason("")
      setNotes("")

      // Reload data
      await loadInventory()
      await loadTransactions()
    } catch (error) {
      console.error("Error updating inventory:", error)
      toast({
        title: "Error",
        description: `Error updating inventory: ${error.message}`,
        variant: "destructive",
      })
      setDebugInfo((prev) => ({ ...prev, adjustmentError: error.message }))
    } finally {
      setAdjustmentLoading(false)
    }
  }

  const getStockStatusBadge = (status: string) => {
    switch (status) {
      case "out_of_stock":
        return <Badge variant="destructive">Out of Stock</Badge>
      case "low_stock":
        return <Badge variant="secondary">Low Stock</Badge>
      case "in_stock":
        return <Badge variant="default">In Stock</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "adjustment":
        return <RotateCcw className="h-4 w-4" />
      case "sale":
        return <TrendingDown className="h-4 w-4" />
      case "restock":
        return <TrendingUp className="h-4 w-4" />
      default:
        return <Package className="h-4 w-4" />
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="grid gap-6">
          <div className="h-8 bg-gray-200 rounded animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Inventory Test System</h1>
        <p className="text-muted-foreground">Test and manage product inventory across locations</p>
      </div>

      {/* Location Selector */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Select Location</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a location" />
            </SelectTrigger>
            <SelectContent>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inventory.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Stock</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventory.filter((item) => item.stock_status === "in_stock").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
            <AlertCircle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventory.filter((item) => item.stock_status === "low_stock").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {inventory.filter((item) => item.stock_status === "out_of_stock").length}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="inventory" className="space-y-4">
        <TabsList>
          <TabsTrigger value="inventory">Current Inventory</TabsTrigger>
          <TabsTrigger value="adjust">Adjust Stock</TabsTrigger>
          <TabsTrigger value="history">Transaction History</TabsTrigger>
          <TabsTrigger value="debug">Debug Info</TabsTrigger>
        </TabsList>

        <TabsContent value="inventory">
          <Card>
            <CardHeader>
              <CardTitle>Current Inventory</CardTitle>
              <CardDescription>View current stock levels for all products at the selected location</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Brand</TableHead>
                      <TableHead>Current Stock</TableHead>
                      <TableHead>Reorder Level</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Unit Cost</TableHead>
                      <TableHead>Location Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inventory.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.product?.name || "Unknown Product"}</TableCell>
                        <TableCell>{item.product?.sku || "N/A"}</TableCell>
                        <TableCell>{item.product?.brand || "N/A"}</TableCell>
                        <TableCell>{item.current_stock}</TableCell>
                        <TableCell>{item.reorder_level}</TableCell>
                        <TableCell>{getStockStatusBadge(item.stock_status)}</TableCell>
                        <TableCell>${item.unit_cost?.toFixed(2) || "0.00"}</TableCell>
                        <TableCell>${item.location_price?.toFixed(2) || "0.00"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {inventory.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">No inventory found for this location</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="adjust">
          <Card>
            <CardHeader>
              <CardTitle>Adjust Stock Levels</CardTitle>
              <CardDescription>Increase, decrease, or set stock levels for products</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="product">Product</Label>
                  <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a product" />
                    </SelectTrigger>
                    <SelectContent>
                      {inventory.map((item) => (
                        <SelectItem key={item.product.id} value={item.product.id}>
                          {item.product.name} ({item.product.sku}) - Current: {item.current_stock}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adjustment-type">Adjustment Type</Label>
                  <Select
                    value={adjustmentType}
                    onValueChange={(value: "increase" | "decrease" | "set") => setAdjustmentType(value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="increase">Increase Stock</SelectItem>
                      <SelectItem value="decrease">Decrease Stock</SelectItem>
                      <SelectItem value="set">Set Stock Level</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number.parseInt(e.target.value) || 1)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason">Reason</Label>
                  <Input
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g., Restock, Damage, Sale"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional notes about this adjustment"
                />
              </div>

              <Button
                onClick={handleStockAdjustment}
                disabled={adjustmentLoading || !selectedProductId}
                className="w-full"
              >
                {adjustmentLoading ? "Adjusting..." : "Adjust Stock"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>Recent stock adjustments and transactions for this location</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Change</TableHead>
                      <TableHead>After</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell>{new Date(transaction.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{transaction.products?.name || "Unknown"}</div>
                            <div className="text-sm text-muted-foreground">{transaction.products?.sku || "N/A"}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getTransactionIcon(transaction.transaction_type)}
                            {transaction.transaction_type}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={transaction.quantity_change > 0 ? "text-green-600" : "text-red-600"}>
                            {transaction.quantity_change > 0 ? "+" : ""}
                            {transaction.quantity_change}
                          </span>
                        </TableCell>
                        <TableCell>{transaction.quantity_after}</TableCell>
                        <TableCell>{transaction.reason}</TableCell>
                        <TableCell>{transaction.notes}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {transactions.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">No transactions found for this location</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="debug">
          <Card>
            <CardHeader>
              <CardTitle>Debug Information</CardTitle>
              <CardDescription>Technical information for troubleshooting</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Selected Location ID:</h4>
                  <code className="bg-gray-100 p-2 rounded block">{selectedLocationId}</code>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">API Responses:</h4>
                  <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto max-h-96">
                    {JSON.stringify(debugInfo, null, 2)}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
