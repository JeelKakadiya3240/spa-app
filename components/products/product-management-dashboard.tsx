"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog"
import { ProductCreationForm } from "./product-creation-form"
import { ProductListManagement } from "./product-list-management"
import { ProductEditForm } from "./product-edit-form"
import { ProductDetailsView } from "./product-details-view"
import { toast } from "@/hooks/use-toast"
import { Package, Plus, List, BarChart3, Settings, AlertTriangle, CheckCircle, XCircle } from "lucide-react"

interface Product {
  id: string
  name: string
  sku: string
  brand?: string
  base_retail_price: number
  unit: string
  is_active: boolean
  is_taxable: boolean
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
    location_price: number
    locations: {
      id: string
      name: string
      slug: string
    }
  }>
}

interface ProductManagementDashboardProps {
  onProductChange?: () => void
}

export function ProductManagementDashboard({ onProductChange }: ProductManagementDashboardProps = {}) {
  const [activeTab, setActiveTab] = useState("list")
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  // Error dialog state
  const [errorDialog, setErrorDialog] = useState<{
    open: boolean
    title: string
    description: string
    type: 'error' | 'warning' | 'success'
  }>({
    open: false,
    title: '',
    description: '',
    type: 'error'
  })

  // Helper function to show error dialogs
  const showErrorDialog = (title: string, description: string, type: 'error' | 'warning' | 'success' = 'error') => {
    setErrorDialog({
      open: true,
      title,
      description,
      type
    })
  }

  const closeErrorDialog = () => {
    setErrorDialog(prev => ({ ...prev, open: false }))
  }

  const handleCreateProduct = async (productData: any) => {
    setIsSubmitting(true)
    try {
      console.log("🚀 Creating product with data:", productData)

      const response = await fetch("/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(productData),
      })

      console.log("📡 Raw Response:", {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      })

      let data
      let responseText = ""
      try {
        responseText = await response.text()
        console.log("📄 Raw response text:", responseText)

        if (!responseText) {
          throw new Error("Empty response from server")
        }

        data = JSON.parse(responseText)
        console.log("📡 Parsed Response Data:", data)
      } catch (parseError) {
        console.log("📡 Failed to parse response as JSON:", parseError)
        console.log("📡 Response text was:", responseText)
        throw new Error("Invalid response from server")
      }

      if (!response.ok) {
        console.log("📡 API Response (not ok):", {
          status: response.status,
          statusText: response.statusText,
          data,
          responseText: responseText.substring(0, 500) // First 500 chars for debugging
        })

        // Handle specific error types with user-friendly messages
        if (data?.errorCode === 'DUPLICATE_SKU') {
          showErrorDialog(
            "Duplicate SKU Error",
            "A product with this SKU already exists. Please use a different SKU and try again.",
            'warning'
          )
          return
        } else if (data?.errorCode === 'PERMISSION_DENIED') {
          showErrorDialog(
            "Permission Denied",
            "You don't have permission to create products. Please contact your administrator for access.",
            'error'
          )
          return
        } else {
          showErrorDialog(
            "Product Creation Failed",
            data?.error || `Server error (${response.status}): ${response.statusText}`,
            'error'
          )
          return
        }
      }

      console.log("✅ Product created successfully:", data.data)

      showErrorDialog(
        "Product Created Successfully",
        `Product "${productData.name}" has been created successfully. You can now find it in the product list.`,
        'success'
      )

      setCreateDialogOpen(false)
      // Refresh the list by switching tabs and triggering refresh
      setActiveTab("list")

      // Add a small delay to ensure database transaction is complete
      setTimeout(() => {
        console.log("🔄 Triggering refresh...")
        setRefreshTrigger(prev => prev + 1)
        // Notify parent component about the change
        onProductChange?.()
      }, 500)
    } catch (error) {
      console.log("📡 Error creating product:", error)
      showErrorDialog(
        "Unexpected Error",
        error instanceof Error ? error.message : "An unexpected error occurred while creating the product. Please try again.",
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditProduct = async (productData: any) => {
    if (!selectedProduct) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/products/${selectedProduct.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(productData),
      })

      const data = await response.json()

      if (!response.ok) {
        showErrorDialog(
          "Update Failed",
          data.error || "Failed to update product. Please try again.",
          'error'
        )
        return
      }

      showErrorDialog(
        "Product Updated Successfully",
        `Product "${productData.name || selectedProduct.name}" has been updated successfully.`,
        'success'
      )

      setEditDialogOpen(false)
      setSelectedProduct(null)
      // Refresh the list
      setActiveTab("list")

      // Add a small delay to ensure database transaction is complete
      setTimeout(() => {
        setRefreshTrigger(prev => prev + 1)
        // Notify parent component about the change
        onProductChange?.()
      }, 500)
    } catch (error) {
      console.log("📡 Error updating product:", error)
      showErrorDialog(
        "Update Error",
        error instanceof Error ? error.message : "An unexpected error occurred while updating the product.",
        'error'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleViewProduct = (product: Product) => {
    setSelectedProduct(product)
    setViewDialogOpen(true)
  }

  const handleEditProductClick = (product: Product) => {
    setSelectedProduct(product)
    setEditDialogOpen(true)
  }

  const handleCreateNewClick = () => {
    setCreateDialogOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Product Management</h1>
          <p className="text-muted-foreground">Manage your product catalog, inventory, and pricing</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="list" className="flex items-center space-x-2">
            <List className="h-4 w-4" />
            <span>Product List</span>
          </TabsTrigger>
          <TabsTrigger value="create" className="flex items-center space-x-2">
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center space-x-2">
            <BarChart3 className="h-4 w-4" />
            <span>Analytics</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center space-x-2">
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-4">
          <ProductListManagement
            onEdit={handleEditProductClick}
            onView={handleViewProduct}
            onCreateNew={handleCreateNewClick}
            refreshTrigger={refreshTrigger}
          />
        </TabsContent>

        <TabsContent value="create" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="mr-2 h-5 w-5" />
                Create New Product
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ProductCreationForm onSubmit={handleCreateProduct} isSubmitting={isSubmitting} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Products</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">-</div>
                <p className="text-xs text-muted-foreground">Loading...</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Products</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">-</div>
                <p className="text-xs text-muted-foreground">Loading...</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">-</div>
                <p className="text-xs text-muted-foreground">Loading...</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Value</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">-</div>
                <p className="text-xs text-muted-foreground">Loading...</p>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Product Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Analytics dashboard coming soon...</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Product Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Product settings coming soon...</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Product Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Product</DialogTitle>
          </DialogHeader>
          <ProductCreationForm onSubmit={handleCreateProduct} isSubmitting={isSubmitting} />
        </DialogContent>
      </Dialog>

      {/* Edit Product Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
          </DialogHeader>
          {selectedProduct && (
            <ProductEditForm product={selectedProduct} onSubmit={handleEditProduct} isSubmitting={isSubmitting} />
          )}
        </DialogContent>
      </Dialog>

      {/* View Product Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Product Details</DialogTitle>
          </DialogHeader>
          {selectedProduct && <ProductDetailsView product={selectedProduct} />}
        </DialogContent>
      </Dialog>

      {/* Error/Success Alert Dialog */}
      <AlertDialog open={errorDialog.open} onOpenChange={closeErrorDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {errorDialog.type === 'success' && <CheckCircle className="h-5 w-5 text-green-600" />}
              {errorDialog.type === 'warning' && <AlertTriangle className="h-5 w-5 text-yellow-600" />}
              {errorDialog.type === 'error' && <XCircle className="h-5 w-5 text-red-600" />}
              {errorDialog.title}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {errorDialog.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={closeErrorDialog}>
              {errorDialog.type === 'success' ? 'Continue' : 'OK'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
