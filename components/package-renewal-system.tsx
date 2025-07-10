"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Switch } from "@/components/ui/switch"
import { RefreshCw, Package, Clock, CheckCircle, AlertTriangle, History, Zap } from "lucide-react"
import {
  autoRenewPackage,
  getRenewalHistory,
  getExpirationAlerts,
  type RenewalRecord,
  type ExpirationAlert,
} from "@/lib/analytics"
import { getPackages, type Package as PackageType } from "@/lib/packages"
import { toast } from "@/hooks/use-toast"

interface PackageRenewalSystemProps {
  onRefresh?: () => void
}

export function PackageRenewalSystem({ onRefresh }: PackageRenewalSystemProps) {
  const [renewalHistory, setRenewalHistory] = useState<RenewalRecord[]>([])
  const [expiringPackages, setExpiringPackages] = useState<ExpirationAlert[]>([])
  const [packages, setPackages] = useState<PackageType[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedAlert, setSelectedAlert] = useState<ExpirationAlert | null>(null)
  const [renewalDialogOpen, setRenewalDialogOpen] = useState(false)
  const [autoRenewalEnabled, setAutoRenewalEnabled] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Renewal form state
  const [renewalForm, setRenewalForm] = useState({
    renewal_type: "manual" as "manual" | "early",
    renewal_reason: "",
    discount_percentage: 0,
    discount_reason: "",
    sessions_to_transfer: 0,
    notes: "",
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)

      const [historyData, alertsData, packagesData] = await Promise.all([
        getRenewalHistory(),
        getExpirationAlerts({ alertType: "expiring_soon", isHandled: false }),
        getPackages({ isActive: true }),
      ])

      setRenewalHistory(historyData)
      setExpiringPackages(alertsData)
      setPackages(packagesData)
    } catch (err) {
      console.error("Error loading renewal data:", err)
      setError(err instanceof Error ? err.message : "Failed to load renewal data")
      toast({
        title: "Error",
        description: "Failed to load renewal data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleManualRenewal = async () => {
    if (!selectedAlert) return

    try {
      setLoading(true)

      // Calculate renewal price with discount
      const originalPackage = packages.find((p) => p.id === selectedAlert.package_name)
      if (!originalPackage) {
        throw new Error("Package not found")
      }

      const discountAmount = (originalPackage.total_price * renewalForm.discount_percentage) / 100
      const renewalPrice = originalPackage.total_price - discountAmount

      // Create renewal
      const newSessionId = await autoRenewPackage(selectedAlert.package_session_id, renewalForm.renewal_reason)

      toast({
        title: "Package Renewed",
        description: `Package successfully renewed for ${selectedAlert.client_name}`,
      })

      setRenewalDialogOpen(false)
      setSelectedAlert(null)
      resetRenewalForm()
      loadData()
      onRefresh?.()
    } catch (err) {
      console.error("Error renewing package:", err)
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to renew package",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAutoRenewal = async (alertId: string) => {
    try {
      const alert = expiringPackages.find((a) => a.id === alertId)
      if (!alert) return

      await autoRenewPackage(alert.package_session_id, "automatic")

      toast({
        title: "Auto-Renewal Complete",
        description: `Package automatically renewed for ${alert.client_name}`,
      })

      loadData()
      onRefresh?.()
    } catch (err) {
      console.error("Error auto-renewing package:", err)
      toast({
        title: "Error",
        description: "Failed to auto-renew package",
        variant: "destructive",
      })
    }
  }

  const resetRenewalForm = () => {
    setRenewalForm({
      renewal_type: "manual",
      renewal_reason: "",
      discount_percentage: 0,
      discount_reason: "",
      sessions_to_transfer: 0,
      notes: "",
    })
  }

  const openRenewalDialog = (alert: ExpirationAlert) => {
    setSelectedAlert(alert)
    setRenewalForm({
      ...renewalForm,
      renewal_reason: `Expiring package for ${alert.client_name}`,
    })
    setRenewalDialogOpen(true)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const getRenewalTypeColor = (type: string) => {
    switch (type) {
      case "automatic":
        return "bg-green-100 text-green-800 border-green-200"
      case "manual":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "early":
        return "bg-purple-100 text-purple-800 border-purple-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <span className="ml-2 text-sm text-muted-foreground">Loading renewal system...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Package Renewal System</h2>
          <p className="text-muted-foreground">Manage package renewals and automate expiration handling</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center space-x-2">
            <Switch id="auto-renewal" checked={autoRenewalEnabled} onCheckedChange={setAutoRenewalEnabled} />
            <Label htmlFor="auto-renewal">Auto-Renewal</Label>
          </div>
          <Button variant="outline" onClick={loadData} size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Expiring Soon</p>
                <p className="text-2xl font-bold">{expiringPackages.length}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Auto Renewals</p>
                <p className="text-2xl font-bold">
                  {renewalHistory.filter((r) => r.renewal_type === "automatic").length}
                </p>
              </div>
              <Zap className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Manual Renewals</p>
                <p className="text-2xl font-bold">{renewalHistory.filter((r) => r.renewal_type === "manual").length}</p>
              </div>
              <RefreshCw className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Renewals</p>
                <p className="text-2xl font-bold">{renewalHistory.length}</p>
              </div>
              <History className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expiring Packages */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Packages Expiring Soon
          </CardTitle>
          <CardDescription>Packages that need renewal attention</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {expiringPackages.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-muted-foreground">No packages expiring soon</p>
                <p className="text-sm text-muted-foreground">All packages are in good standing</p>
              </div>
            ) : (
              <div className="space-y-3">
                {expiringPackages.map((alert) => (
                  <div key={alert.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-medium">{alert.client_name}</h4>
                          <Badge variant="outline">{alert.package_name}</Badge>
                          <Badge
                            variant="outline"
                            className={
                              alert.days_until_expiration <= 7
                                ? "border-red-200 text-red-800"
                                : "border-orange-200 text-orange-800"
                            }
                          >
                            {alert.days_until_expiration > 0
                              ? `${alert.days_until_expiration} days left`
                              : `Expired ${Math.abs(alert.days_until_expiration)} days ago`}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-1">
                          <p>Location: {alert.location_name}</p>
                          <p>Sessions remaining: {alert.sessions_remaining}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {autoRenewalEnabled && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAutoRenewal(alert.id)}
                            className="bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                          >
                            <Zap className="h-4 w-4 mr-2" />
                            Auto Renew
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => openRenewalDialog(alert)}>
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Manual Renew
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Renewal History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Renewal History
          </CardTitle>
          <CardDescription>Recent package renewals and their details</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {renewalHistory.length === 0 ? (
              <div className="text-center py-8">
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No renewal history yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Client</th>
                      <th className="text-left p-2">Package</th>
                      <th className="text-left p-2">Type</th>
                      <th className="text-right p-2">Original Price</th>
                      <th className="text-right p-2">Renewal Price</th>
                      <th className="text-right p-2">Discount</th>
                      <th className="text-left p-2">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {renewalHistory.map((renewal) => (
                      <tr key={renewal.id} className="border-b hover:bg-muted/50">
                        <td className="p-2 font-medium">{renewal.client_name}</td>
                        <td className="p-2">{renewal.package_name}</td>
                        <td className="p-2">
                          <Badge className={getRenewalTypeColor(renewal.renewal_type)}>{renewal.renewal_type}</Badge>
                        </td>
                        <td className="p-2 text-right">{formatCurrency(renewal.original_price)}</td>
                        <td className="p-2 text-right">{formatCurrency(renewal.renewal_price)}</td>
                        <td className="p-2 text-right">
                          {renewal.discount_applied > 0 ? (
                            <span className="text-green-600">-{formatCurrency(renewal.discount_applied)}</span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="p-2">{formatDate(renewal.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Manual Renewal Dialog */}
      <Dialog open={renewalDialogOpen} onOpenChange={setRenewalDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manual Package Renewal</DialogTitle>
            <DialogDescription>{selectedAlert && `Renew package for ${selectedAlert.client_name}`}</DialogDescription>
          </DialogHeader>

          {selectedAlert && (
            <div className="space-y-6">
              {/* Package Info */}
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Package Details</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Client:</p>
                    <p className="font-medium">{selectedAlert.client_name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Package:</p>
                    <p className="font-medium">{selectedAlert.package_name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Location:</p>
                    <p className="font-medium">{selectedAlert.location_name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Sessions Remaining:</p>
                    <p className="font-medium">{selectedAlert.sessions_remaining}</p>
                  </div>
                </div>
              </div>

              {/* Renewal Form */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="renewal-type">Renewal Type</Label>
                    <Select
                      value={renewalForm.renewal_type}
                      onValueChange={(value: "manual" | "early") =>
                        setRenewalForm({ ...renewalForm, renewal_type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="manual">Manual Renewal</SelectItem>
                        <SelectItem value="early">Early Renewal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="discount">Discount (%)</Label>
                    <Input
                      id="discount"
                      type="number"
                      min="0"
                      max="100"
                      value={renewalForm.discount_percentage}
                      onChange={(e) =>
                        setRenewalForm({
                          ...renewalForm,
                          discount_percentage: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="renewal-reason">Renewal Reason</Label>
                  <Input
                    id="renewal-reason"
                    value={renewalForm.renewal_reason}
                    onChange={(e) => setRenewalForm({ ...renewalForm, renewal_reason: e.target.value })}
                    placeholder="e.g., Package expiring, client request"
                  />
                </div>

                {renewalForm.discount_percentage > 0 && (
                  <div>
                    <Label htmlFor="discount-reason">Discount Reason</Label>
                    <Input
                      id="discount-reason"
                      value={renewalForm.discount_reason}
                      onChange={(e) => setRenewalForm({ ...renewalForm, discount_reason: e.target.value })}
                      placeholder="e.g., Loyalty discount, early renewal"
                    />
                  </div>
                )}

                <div>
                  <Label htmlFor="sessions-transfer">Sessions to Transfer</Label>
                  <Input
                    id="sessions-transfer"
                    type="number"
                    min="0"
                    max={selectedAlert.sessions_remaining}
                    value={renewalForm.sessions_to_transfer}
                    onChange={(e) =>
                      setRenewalForm({
                        ...renewalForm,
                        sessions_to_transfer: Number(e.target.value),
                      })
                    }
                  />
                  <p className="text-xs text-muted-foreground mt-1">Transfer unused sessions from current package</p>
                </div>

                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={renewalForm.notes}
                    onChange={(e) => setRenewalForm({ ...renewalForm, notes: e.target.value })}
                    placeholder="Additional notes about this renewal..."
                    rows={3}
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setRenewalDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleManualRenewal} disabled={loading}>
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Renew Package
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
