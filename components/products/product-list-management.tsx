"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Search, Filter, Edit, Trash2, Package, MoreHorizontal } from "lucide-react"
import { getProducts, deleteProduct, updateProduct } from "@/lib/products"

interface Product {
  id: string
  name: string
  brand: string
  sku: string
  base_retail_price: number
  category_name: string
  category_color: string
  size_volume: string
  unit: string
  is_active: boolean
  total_stock: number
  locations_count: number
  created_at: string
}

interface ProductListManagementProps {
  onProductEdit?: (productId: string) => void
  onProductDelete?: (productId: string) => void
}

export function ProductListManagement({ onProductEdit, onProductDelete }: ProductListManagementProps) {
  const [products, setProducts] = useState<Product[]>([])
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([])
  const [selectedProducts, setSelectedProducts] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false)

  // Mock data - replace with actual API call
  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true)
      try {
        const productsData = await getProducts()

        // Transform the data to match our interface
        const transformedProducts: Product[] = productsData.map((product: any) => ({
          id: product.id,
          name: product.name,
          brand: product.brand || "",
          sku: product.sku || "",
          base_retail_price: product.base_retail_price,
          category_name: product.product_categories?.name || "Uncategorized",
          category_color: product.product_categories?.color || "#6b7280",
          size_volume: product.size_volume || "",
          unit: product.unit,
          is_active: product.is_active,
          total_stock: product.product_inventory?.reduce((sum: number, inv: any) => sum + inv.current_stock, 0) || 0,
          locations_count: product.product_inventory?.length || 0,
          created_at: product.created_at,
        }))

        setProducts(transformedProducts)
      } catch (error) {
        console.error("Error fetching products:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchProducts()
  }, [])

  // Filter products
  useEffect(() => {
    let filtered = products

    if (searchTerm) {
      filtered = filtered.filter(
        (product) =>
          product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          product.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
          product.sku.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((product) => product.category_name === categoryFilter)
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((product) => {
        switch (statusFilter) {
          case "active":
            return product.is_active
          case "inactive":
            return !product.is_active
          case "low_stock":
            return product.total_stock <= 10 && product.total_stock > 0
          case "out_of_stock":
            return product.total_stock === 0
          default:
            return true
        }
      })
    }

    setFilteredProducts(filtered)
  }, [products, searchTerm, categoryFilter, statusFilter])

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProducts(filteredProducts.map((p) => p.id))
    } else {
      setSelectedProducts([])
    }
  }

  const handleSelectProduct = (productId: string, checked: boolean) => {
    if (checked) {
      setSelectedProducts((prev) => [...prev, productId])
    } else {
      setSelectedProducts((prev) => prev.filter((id) => id !== productId))
    }
  }

  const handleBulkAction = async (action: string) => {
    if (selectedProducts.length === 0) return

    try {
      switch (action) {
        case "activate":
          await Promise.all(selectedProducts.map((id) => updateProduct(id, { is_active: true })))
          break
        case "deactivate":
          await Promise.all(selectedProducts.map((id) => updateProduct(id, { is_active: false })))
          break
        case "delete":
          if (confirm(`Are you sure you want to delete ${selectedProducts.length} products?`)) {
            await Promise.all(selectedProducts.map((id) => deleteProduct(id)))
          }
          break
      }

      // Refresh the products list
      const productsData = await getProducts()
      setProducts(productsData)
      setSelectedProducts([])
      setIsBulkDialogOpen(false)
    } catch (error) {
      console.error("Error performing bulk action:", error)
      alert("Failed to perform bulk action. Please try again.")
    }
  }

  const getStockStatus = (stock: number) => {
    if (stock === 0) return { label: "Out of Stock", variant: "destructive" as const }
    if (stock <= 10) return { label: "Low Stock", variant: "secondary" as const }
    return { label: "In Stock", variant: "default" as const }
  }

  const categories = Array.from(new Set(products.map((p) => p.category_name)))

  if (isLoading) {
    return <div>Loading products...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Product Management</h2>
          <p className="text-muted-foreground">Browse and manage all products</p>
        </div>
        {selectedProducts.length > 0 && (
          <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <MoreHorizontal className="h-4 w-4 mr-2" />
                Bulk Actions ({selectedProducts.length})
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Bulk Actions</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Perform actions on {selectedProducts.length} selected products
                </p>
                <div className="flex flex-col space-y-2">
                  <Button onClick={() => handleBulkAction("activate")} variant="outline">
                    Activate Selected Products
                  </Button>
                  <Button onClick={() => handleBulkAction("deactivate")} variant="outline">
                    Deactivate Selected Products
                  </Button>
                  <Button onClick={() => handleBulkAction("delete")} variant="destructive">
                    Delete Selected Products
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Products ({filteredProducts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="low_stock">Low Stock</SelectItem>
                <SelectItem value="out_of_stock">Out of Stock</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Products Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={filteredProducts.length > 0 && selectedProducts.length === filteredProducts.length}
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Locations</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => {
                  const stockStatus = getStockStatus(product.total_stock)

                  return (
                    <TableRow key={product.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedProducts.includes(product.id)}
                          onCheckedChange={(checked) => handleSelectProduct(product.id, checked as boolean)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <Package className="h-8 w-8 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{product.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {product.brand} • {product.sku}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {product.size_volume} {product.unit}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: product.category_color }} />
                          <span>{product.category_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">${product.base_retail_price.toFixed(2)}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">{product.total_stock}</span>
                          <Badge variant={stockStatus.variant} className="text-xs">
                            {stockStatus.label}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{product.locations_count} locations</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={product.is_active ? "default" : "secondary"}>
                          {product.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-1">
                          <Button size="sm" variant="ghost" onClick={() => onProductEdit?.(product.id)}>
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => onProductDelete?.(product.id)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">No products found matching your criteria.</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
