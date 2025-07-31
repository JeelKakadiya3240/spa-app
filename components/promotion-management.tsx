"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Save,
  Loader2,
  DollarSign,
  MapPin,
  TrendingUp,
  X,
} from "lucide-react"
import { toast } from "@/hooks/use-toast"

import {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  getPromotionAnalytics,
  type Promotion,
  type CreatePromotionData,
} from "@/lib/promotions"
import { getTreatments, type Treatment } from "@/lib/treatments"
import { getLocations, type Location } from "@/lib/locations"

export function PromotionManagement() {
  const [promotions, setPromotions] = useState<Promotion[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [analyticsDialogOpen, setAnalyticsDialogOpen] = useState(false)
  const [selectedPromotion, setSelectedPromotion] = useState<Promotion | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form state
  const [formData, setFormData] = useState<CreatePromotionData>({
    name: "",
    description: "",
    treatment_id: "",
    is_first_time_only: true,
    max_uses_per_client: 1,
    expires_at: "",
    location_pricing: [],
  })

  // Analytics state
  const [analytics, setAnalytics] = useState<any>(null)

  useEffect(() => {
    fetchAllData()
  }, [])

  const fetchAllData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [promotionsResult, treatmentsResult, locationsResult] = await Promise.allSettled([
        getPromotions(),
        getTreatments(),
        getLocations(),
      ])

      setPromotions(promotionsResult.status === "fulfilled" ? promotionsResult.value : [])
      setTreatments(treatmentsResult.status === "fulfilled" ? treatmentsResult.value : [])
      setLocations(locationsResult.status === "fulfilled" ? locationsResult.value.locations || [] : [])

      // Log any failures
      if (promotionsResult.status === "rejected") {
        console.error("Failed to fetch promotions:", promotionsResult.reason)
      }
      if (treatmentsResult.status === "rejected") {
        console.error("Failed to fetch treatments:", treatmentsResult.reason)
      }
      if (locationsResult.status === "rejected") {
        console.error("Failed to fetch locations:", locationsResult.reason)
      }
    } catch (err) {
      console.error("Error fetching data:", err)
      setError("Failed to load data")
    } finally {
      setIsLoading(false)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const handleCreate = () => {
    setSelectedPromotion(null)
    setFormData({
      name: "",
      description: "",
      treatment_id: "",
      is_first_time_only: true,
      max_uses_per_client: 1,
      expires_at: "",
      location_pricing: [],
    })
    setCreateDialogOpen(true)
  }

  const handleEdit = (promotion: Promotion) => {
    setSelectedPromotion(promotion)
    setFormData({
      name: promotion.name,
      description: promotion.description || "",
      treatment_id: promotion.treatment_id,
      is_first_time_only: promotion.is_first_time_only,
      max_uses_per_client: promotion.max_uses_per_client,
      expires_at: promotion.expires_at ? promotion.expires_at.split("T")[0] : "",
      location_pricing:
        promotion.location_pricing?.map((lp) => ({
          location_id: lp.location_id,
          promotional_price: lp.promotional_price,
        })) || [],
    })
    setEditDialogOpen(true)
  }

  const handleDelete = (promotion: Promotion) => {
    setSelectedPromotion(promotion)
    setDeleteDialogOpen(true)
  }

  const handleViewAnalytics = async (promotion: Promotion) => {
    setSelectedPromotion(promotion)
    try {
      const analyticsData = await getPromotionAnalytics(promotion.id)
      setAnalytics(analyticsData)
      setAnalyticsDialogOpen(true)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load analytics",
        variant: "destructive",
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const isEditing = !!selectedPromotion

      if (isEditing) {
        await updatePromotion(selectedPromotion.id, formData)
        toast({ title: "Success", description: "Promotion updated successfully" })
      } else {
        await createPromotion(formData)
        toast({ title: "Success", description: "Promotion created successfully" })
      }

      setCreateDialogOpen(false)
      setEditDialogOpen(false)
      await fetchAllData()
    } catch (error: any) {
      console.error("Error saving promotion:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save promotion",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedPromotion) return
    setIsSubmitting(true)
    try {
      await deletePromotion(selectedPromotion.id)
      toast({ title: "Success", description: "Promotion deleted successfully" })
      setDeleteDialogOpen(false)
      await fetchAllData()
    } catch (error: any) {
      console.error("Error deleting promotion:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to delete promotion",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const addLocationPricing = (locationId: string) => {
    if (formData.location_pricing.find((lp) => lp.location_id === locationId)) return

    setFormData({
      ...formData,
      location_pricing: [...formData.location_pricing, { location_id: locationId, promotional_price: 0 }],
    })
  }

  const updateLocationPrice = (locationId: string, price: number) => {
    setFormData({
      ...formData,
      location_pricing: formData.location_pricing.map((lp) =>
        lp.location_id === locationId ? { ...lp, promotional_price: price } : lp,
      ),
    })
  }

  const removeLocationPricing = (locationId: string) => {
    setFormData({
      ...formData,
      location_pricing: formData.location_pricing.filter((lp) => lp.location_id !== locationId),
    })
  }

  const filteredPromotions = promotions.filter(
    (promotion) =>
      promotion.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      promotion.treatment?.name.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-destructive mb-4">{error}</p>
          <Button onClick={fetchAllData}>Try Again</Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Promotions</h2>
          <p className="text-muted-foreground">Manage promotional pricing for treatments</p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Create Promotion
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder="Search promotions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Promotion</TableHead>
                <TableHead>Treatment</TableHead>
                <TableHead>Locations</TableHead>
                <TableHead>Restrictions</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPromotions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="text-muted-foreground">No promotions found</div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredPromotions.map((promotion) => (
                  <TableRow key={promotion.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{promotion.name}</div>
                        {promotion.description && (
                          <div className="text-sm text-muted-foreground line-clamp-1">{promotion.description}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {promotion.treatment && (
                        <div>
                          <div className="font-medium">{promotion.treatment.name}</div>
                          <div className="text-sm text-muted-foreground">
                            Regular: {formatPrice(promotion.treatment.base_price)}
                          </div>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {promotion.location_pricing?.slice(0, 2).map((lp) => (
                          <div key={lp.id} className="flex items-center gap-2">
                            <MapPin className="h-3 w-3" />
                            <span className="text-sm">
                              {lp.location?.name}: {formatPrice(lp.promotional_price)}
                            </span>
                          </div>
                        ))}
                        {(promotion.location_pricing?.length || 0) > 2 && (
                          <div className="text-xs text-muted-foreground">
                            +{(promotion.location_pricing?.length || 0) - 2} more
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {promotion.is_first_time_only && (
                          <Badge variant="outline" className="text-xs">
                            First-time only
                          </Badge>
                        )}
                        <div className="text-xs text-muted-foreground">
                          Max {promotion.max_uses_per_client} use{promotion.max_uses_per_client > 1 ? "s" : ""}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {promotion.expires_at ? (
                        <div className="text-sm">{formatDate(promotion.expires_at)}</div>
                      ) : (
                        <div className="text-sm text-muted-foreground">No expiry</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={promotion.is_active ? "default" : "secondary"}>
                        {promotion.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(promotion)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleViewAnalytics(promotion)}>
                            <TrendingUp className="mr-2 h-4 w-4" />
                            Analytics
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(promotion)}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog
        open={createDialogOpen || editDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setCreateDialogOpen(false)
            setEditDialogOpen(false)
          }
        }}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedPromotion ? "Edit Promotion" : "Create Promotion"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-6 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Promotion Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="treatment_id">Treatment *</Label>
                <Select
                  value={formData.treatment_id}
                  onValueChange={(value) => setFormData({ ...formData, treatment_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select treatment" />
                  </SelectTrigger>
                  <SelectContent>
                    {treatments.map((treatment) => (
                      <SelectItem key={treatment.id} value={treatment.id}>
                        {treatment.name} - {formatPrice(treatment.base_price)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="max_uses_per_client">Max Uses Per Client</Label>
                <Input
                  id="max_uses_per_client"
                  type="number"
                  min="1"
                  value={formData.max_uses_per_client}
                  onChange={(e) =>
                    setFormData({ ...formData, max_uses_per_client: Number.parseInt(e.target.value) || 1 })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expires_at">Expires On (Optional)</Label>
                <Input
                  id="expires_at"
                  type="date"
                  value={formData.expires_at}
                  onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                />
              </div>
              <div className="flex items-center space-x-2 pt-8">
                <Switch
                  id="is_first_time_only"
                  checked={formData.is_first_time_only}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_first_time_only: checked })}
                />
                <Label htmlFor="is_first_time_only">First-time clients only</Label>
              </div>
            </div>

            {/* Location Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>Location Pricing</CardTitle>
                <CardDescription>Set promotional prices for each location</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Add Location</Label>
                  <Select onValueChange={addLocationPricing}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select location to add..." />
                    </SelectTrigger>
                    <SelectContent>
                      {locations
                        .filter((location) => !formData.location_pricing.find((lp) => lp.location_id === location.id))
                        .map((location) => (
                          <SelectItem key={location.id} value={location.id}>
                            {location.name} - {location.city}, {location.state}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                {formData.location_pricing.length > 0 && (
                  <div className="space-y-3">
                    {formData.location_pricing.map((lp) => {
                      const location = locations.find((l) => l.id === lp.location_id)
                      return (
                        <div key={lp.location_id} className="flex items-center gap-4 p-3 border rounded-lg">
                          <div className="flex-1">
                            <div className="font-medium">{location?.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {location?.city}, {location?.state}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={lp.promotional_price}
                              onChange={(e) =>
                                updateLocationPrice(lp.location_id, Number.parseFloat(e.target.value) || 0)
                              }
                              className="w-24"
                            />
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeLocationPricing(lp.location_id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )
                    })}
                  </div>
                )}

                {formData.location_pricing.length === 0 && (
                  <div className="text-center py-4 text-muted-foreground">
                    <MapPin className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>Add at least one location with promotional pricing</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCreateDialogOpen(false)
                  setEditDialogOpen(false)
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || formData.location_pricing.length === 0}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {selectedPromotion ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will deactivate the promotion "{selectedPromotion?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isSubmitting}
            >
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Analytics Dialog */}
      <Dialog open={analyticsDialogOpen} onOpenChange={setAnalyticsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Promotion Analytics - {selectedPromotion?.name}</DialogTitle>
          </DialogHeader>
          {analytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold">{analytics.totalUsage}</div>
                    <div className="text-sm text-muted-foreground">Total Uses</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold">{formatPrice(analytics.totalRevenue)}</div>
                    <div className="text-sm text-muted-foreground">Revenue</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold">{Object.keys(analytics.byLocation).length}</div>
                    <div className="text-sm text-muted-foreground">Locations</div>
                  </CardContent>
                </Card>
              </div>

              {Object.keys(analytics.byLocation).length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Usage by Location</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {Object.entries(analytics.byLocation).map(([location, count]) => (
                        <div key={location} className="flex justify-between">
                          <span>{location}</span>
                          <span className="font-medium">{count} uses</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
