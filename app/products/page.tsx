"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProductCreationForm } from "@/components/products/product-creation-form"
import { InventoryDashboard } from "@/components/products/inventory-dashboard"
import { ProductCategoriesManagement } from "@/components/products/product-categories-management"
import { ProductListManagement } from "@/components/products/product-list-management"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Plus, Package, BarChart3, Tags, List } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

interface Location {
  id: string
  name: string
  slug: string
  is_active: boolean
}

export default function ProductsPage() {
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    // Get current location from localStorage or fetch from API
    const locationId = localStorage.getItem("currentLocationId")
    if (locationId) {
      // In a real app, you'd fetch the location details
      // For now, we'll use a mock location
      setCurrentLocation({
        id: locationId,
        name: "Main Location",
        slug: "main-location",
        is_active: true,
      })
    }
  }, [])

  const handleProductCreated = () => {
    setIsCreateDialogOpen(false)
    setRefreshTrigger((prev) => prev + 1)
  }

  const handleStockAdjustment = async (inventoryId: string, adjustment: number, type: string, notes?: string) => {
    try {
      const response = await fetch("/api/products/inventory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inventory_id: inventoryId,
          adjustment_type: type,
          quantity: adjustment,
          reason: type,
          notes,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to adjust stock")
      }

      // Trigger refresh
      setRefreshTrigger((prev) => prev + 1)
    } catch (error) {
      console.error("Error adjusting stock:", error)
      throw error
    }
  }

  if (!currentLocation) {
    return (
      <DashboardLayout>
        <div className="flex h-[400px] items-center justify-center">
          <div className="text-center">
            <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Location Selected</h3>
            <p className="text-muted-foreground">Please select a location from the sidebar to manage products.</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Product Management</h1>
            <p className="text-muted-foreground">
              Manage your products, inventory, and categories for{" "}
              <Badge variant="outline">{currentLocation.name}</Badge>
            </p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Product</DialogTitle>
              </DialogHeader>
              <ProductCreationForm currentLocationId={currentLocation.id} onProductCreated={handleProductCreated} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="inventory" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="inventory" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Inventory
            </TabsTrigger>
            <TabsTrigger value="products" className="flex items-center gap-2">
              <List className="h-4 w-4" />
              Products
            </TabsTrigger>
            <TabsTrigger value="categories" className="flex items-center gap-2">
              <Tags className="h-4 w-4" />
              Categories
            </TabsTrigger>
            <TabsTrigger value="create" className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Product
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="space-y-6">
            <InventoryDashboard
              currentLocationId={currentLocation.id}
              locationName={currentLocation.name}
              onStockAdjustment={handleStockAdjustment}
              key={refreshTrigger}
            />
          </TabsContent>

          <TabsContent value="products" className="space-y-6">
            <ProductListManagement
              currentLocationId={currentLocation.id}
              locationName={currentLocation.name}
              key={refreshTrigger}
            />
          </TabsContent>

          <TabsContent value="categories" className="space-y-6">
            <ProductCategoriesManagement key={refreshTrigger} />
          </TabsContent>

          <TabsContent value="create" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Create New Product</CardTitle>
                <CardDescription>
                  Add a new product to your inventory with location-specific pricing and stock levels.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ProductCreationForm
                  currentLocationId={currentLocation.id}
                  onProductCreated={() => setRefreshTrigger((prev) => prev + 1)}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
