"use client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Package, DollarSign, Tag, Building, Calendar, CheckCircle, XCircle } from "lucide-react"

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
  created_at: string
  updated_at: string
  product_categories?: {
    id: string
    name: string
    color: string
  }
  product_inventory?: Array<{
    id: string
    location_id: string
    current_stock: number
    reorder_level: number
    unit_cost?: number
    location_price?: number
    locations?: {
      id: string
      name: string
      slug: string
    }
  }>
}

interface ProductDetailsViewProps {
  product: Product
}

export function ProductDetailsView({ product }: ProductDetailsViewProps) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const totalStock = product.product_inventory?.reduce((sum, inv) => sum + inv.current_stock, 0) || 0
  const totalLocations = product.product_inventory?.length || 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-4">
          <Package className="h-12 w-12 text-muted-foreground" />
          <div>
            <h2 className="text-2xl font-bold">{product.name}</h2>
            <p className="text-muted-foreground">
              {product.brand && `${product.brand} • `}
              SKU: {product.sku}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant={product.is_active ? "default" : "secondary"}>
            {product.is_active ? (
              <>
                <CheckCircle className="w-3 h-3 mr-1" />
                Active
              </>
            ) : (
              <>
                <XCircle className="w-3 h-3 mr-1" />
                Inactive
              </>
            )}
          </Badge>
          {product.is_taxable && <Badge variant="outline">Taxable</Badge>}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Product Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Tag className="h-5 w-5 mr-2" />
              Product Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Name</label>
              <p className="text-sm">{product.name}</p>
            </div>

            {product.description && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Description</label>
                <p className="text-sm">{product.description}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">SKU</label>
                <p className="text-sm font-mono">{product.sku}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Unit</label>
                <p className="text-sm capitalize">{product.unit}</p>
              </div>
            </div>

            {(product.brand || product.size_volume) && (
              <div className="grid grid-cols-2 gap-4">
                {product.brand && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Brand</label>
                    <p className="text-sm">{product.brand}</p>
                  </div>
                )}
                {product.size_volume && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Size/Volume</label>
                    <p className="text-sm">{product.size_volume}</p>
                  </div>
                )}
              </div>
            )}

            {product.product_categories && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Category</label>
                <div className="flex items-center space-x-2 mt-1">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: product.product_categories.color }} />
                  <span className="text-sm">{product.product_categories.name}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pricing & Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <DollarSign className="h-5 w-5 mr-2" />
              Pricing & Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Base Retail Price</label>
              <p className="text-2xl font-bold">{formatPrice(product.base_retail_price)}</p>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Status</label>
                <div className="mt-1">
                  <Badge variant={product.is_active ? "default" : "secondary"}>
                    {product.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Tax Status</label>
                <div className="mt-1">
                  <Badge variant={product.is_taxable ? "default" : "outline"}>
                    {product.is_taxable ? "Taxable" : "Tax-Free"}
                  </Badge>
                </div>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Total Stock</label>
                <p className="text-lg font-semibold">{totalStock} units</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Locations</label>
                <p className="text-lg font-semibold">{totalLocations} locations</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Inventory by Location */}
      {product.product_inventory && product.product_inventory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Building className="h-5 w-5 mr-2" />
              Inventory by Location
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {product.product_inventory.map((inventory) => (
                <div key={inventory.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">{inventory.locations?.name || "Unknown Location"}</h4>
                    <p className="text-sm text-muted-foreground">Reorder level: {inventory.reorder_level} units</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold">{inventory.current_stock} units</p>
                    {inventory.location_price && (
                      <p className="text-sm text-muted-foreground">{formatPrice(inventory.location_price)}</p>
                    )}
                    <Badge
                      variant={
                        inventory.current_stock === 0
                          ? "destructive"
                          : inventory.current_stock <= inventory.reorder_level
                            ? "secondary"
                            : "default"
                      }
                      className="mt-1"
                    >
                      {inventory.current_stock === 0
                        ? "Out of Stock"
                        : inventory.current_stock <= inventory.reorder_level
                          ? "Low Stock"
                          : "In Stock"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Timestamps */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Timestamps
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Created</label>
              <p className="text-sm">{formatDate(product.created_at)}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Last Updated</label>
              <p className="text-sm">{formatDate(product.updated_at)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
