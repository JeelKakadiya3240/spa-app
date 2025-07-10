"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertTriangle, Package, MapPin, Clock, RefreshCw } from "lucide-react"

interface StockAlert {
  id: string
  product_id: string
  product_name: string
  product_brand: string
  product_sku: string
  location_id: string
  location_name: string
  current_stock: number
  reorder_level: number
  alert_type: "low_stock" | "out_of_stock" | "critical"
  days_since_alert: number
  last_restock_date: string | null
  urgency: "high" | "medium" | "low"
}

interface LowStockAlertsProps {
  currentLocationId?: string
  onRestockRequest?: (alertId: string) => void
}

export function LowStockAlerts({ currentLocationId, onRestockRequest }: LowStockAlertsProps) {
  const [alerts, setAlerts] = useState<StockAlert[]>([])
  const [filteredAlerts, setFilteredAlerts] = useState<StockAlert[]>([])
  const [locationFilter, setLocationFilter] = useState(currentLocationId || "all")
  const [urgencyFilter, setUrgencyFilter] = useState("all")
  const [isLoading, setIsLoading] = useState(true)

  // Mock data - replace with actual API call
  useEffect(() => {
    const mockAlerts: StockAlert[] = [
      {
        id: "alert-1",
        product_id: "prod-1",
        product_name: "Vitamin C Serum",
        product_brand: "SkinCare Pro",
        product_sku: "VCS-001",
        location_id: "loc-1",
        location_name: "Downtown Spa",
        current_stock: 2,
        reorder_level: 5,
        alert_type: "low_stock",
        days_since_alert: 3,
        last_restock_date: "2024-01-10",
        urgency: "medium",
      },
      {
        id: "alert-2",
        product_id: "prod-2",
        product_name: "Daily Moisturizer",
        product_brand: "HydraGlow",
        product_sku: "DM-002",
        location_id: "loc-2",
        location_name: "Uptown Spa",
        current_stock: 0,
        reorder_level: 3,
        alert_type: "out_of_stock",
        days_since_alert: 7,
        last_restock_date: "2024-01-05",
        urgency: "high",
      },
      {
        id: "alert-3",
        product_id: "prod-3",
        product_name: "Gentle Cleanser",
        product_brand: "PureSkin",
        product_sku: "GC-003",
        location_id: "loc-1",
        location_name: "Downtown Spa",
        current_stock: 1,
        reorder_level: 8,
        alert_type: "critical",
        days_since_alert: 14,
        last_restock_date: null,
        urgency: "high",
      },
    ]

    setAlerts(mockAlerts)
    setIsLoading(false)
  }, [])

  // Filter alerts
  useEffect(() => {
    let filtered = alerts

    if (locationFilter !== "all") {
      filtered = filtered.filter((alert) => alert.location_id === locationFilter)
    }

    if (urgencyFilter !== "all") {
      filtered = filtered.filter((alert) => alert.urgency === urgencyFilter)
    }

    // Sort by urgency and days since alert
    filtered.sort((a, b) => {
      const urgencyOrder = { high: 3, medium: 2, low: 1 }
      if (urgencyOrder[a.urgency] !== urgencyOrder[b.urgency]) {
        return urgencyOrder[b.urgency] - urgencyOrder[a.urgency]
      }
      return b.days_since_alert - a.days_since_alert
    })

    setFilteredAlerts(filtered)
  }, [alerts, locationFilter, urgencyFilter])

  const getAlertIcon = (alertType: string) => {
    switch (alertType) {
      case "out_of_stock":
        return <AlertTriangle className="h-5 w-5 text-red-500" />
      case "critical":
        return <AlertTriangle className="h-5 w-5 text-orange-500" />
      default:
        return <Package className="h-5 w-5 text-yellow-500" />
    }
  }

  const getAlertBadge = (alertType: string) => {
    switch (alertType) {
      case "out_of_stock":
        return <Badge variant="destructive">Out of Stock</Badge>
      case "critical":
        return (
          <Badge variant="secondary" className="bg-orange-100 text-orange-800">
            Critical
          </Badge>
        )
      case "low_stock":
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
            Low Stock
          </Badge>
        )
      default:
        return <Badge variant="secondary">Alert</Badge>
    }
  }

  const getUrgencyBadge = (urgency: string) => {
    switch (urgency) {
      case "high":
        return <Badge variant="destructive">High</Badge>
      case "medium":
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
            Medium
          </Badge>
        )
      case "low":
        return <Badge variant="outline">Low</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  const handleRestockRequest = (alertId: string) => {
    onRestockRequest?.(alertId)
    // Optionally update the alert status locally
    console.log("Restock requested for alert:", alertId)
  }

  const refreshAlerts = () => {
    setIsLoading(true)
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false)
    }, 1000)
  }

  const highUrgencyCount = alerts.filter((alert) => alert.urgency === "high").length
  const outOfStockCount = alerts.filter((alert) => alert.alert_type === "out_of_stock").length
  const totalAlerts = alerts.length

  if (isLoading) {
    return <div>Loading stock alerts...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Stock Alerts</h2>
          <p className="text-muted-foreground">Monitor low stock and out-of-stock products</p>
        </div>
        <Button onClick={refreshAlerts} variant="outline" disabled={isLoading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-sm font-medium">High Priority</p>
                <p className="text-2xl font-bold text-red-600">{highUrgencyCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Package className="h-4 w-4 text-orange-500" />
              <div>
                <p className="text-sm font-medium">Out of Stock</p>
                <p className="text-2xl font-bold text-orange-600">{outOfStockCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              <div>
                <p className="text-sm font-medium">Total Alerts</p>
                <p className="text-2xl font-bold">{totalAlerts}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Active Alerts ({filteredAlerts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="w-[200px]">
                <MapPin className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                <SelectItem value="loc-1">Downtown Spa</SelectItem>
                <SelectItem value="loc-2">Uptown Spa</SelectItem>
                <SelectItem value="loc-3">Mall Spa</SelectItem>
              </SelectContent>
            </Select>

            <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
              <SelectTrigger className="w-[180px]">
                <AlertTriangle className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Urgency</SelectItem>
                <SelectItem value="high">High Priority</SelectItem>
                <SelectItem value="medium">Medium Priority</SelectItem>
                <SelectItem value="low">Low Priority</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Alerts List */}
          <div className="space-y-4">
            {filteredAlerts.map((alert) => (
              <Card key={alert.id} className="border-l-4 border-l-red-500">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3">
                      {getAlertIcon(alert.alert_type)}
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <h4 className="font-medium">{alert.product_name}</h4>
                          {getAlertBadge(alert.alert_type)}
                          {getUrgencyBadge(alert.urgency)}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {alert.product_brand} • {alert.product_sku}
                        </p>
                        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                          <div className="flex items-center space-x-1">
                            <MapPin className="h-3 w-3" />
                            <span>{alert.location_name}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Package className="h-3 w-3" />
                            <span>
                              {alert.current_stock} / {alert.reorder_level} (reorder level)
                            </span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="h-3 w-3" />
                            <span>{alert.days_since_alert} days ago</span>
                          </div>
                        </div>
                        {alert.last_restock_date && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Last restocked: {alert.last_restock_date}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" onClick={() => handleRestockRequest(alert.id)}>
                        Request Restock
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredAlerts.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              {totalAlerts === 0 ? (
                <div>
                  <Package className="h-12 w-12 mx-auto mb-4 text-green-500" />
                  <p className="text-lg font-medium text-green-600">All Good!</p>
                  <p>No stock alerts at this time.</p>
                </div>
              ) : (
                <p>No alerts match your current filters.</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
