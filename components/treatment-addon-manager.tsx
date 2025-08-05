"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "@/hooks/use-toast"
import { Plus, Edit, Trash2, Search, DollarSign, Clock, Users, AlertCircle, Link, Unlink, Loader2 } from "lucide-react"
import {
  getTreatmentAddons,
  createTreatmentAddon,
  updateTreatmentAddon,
  deleteTreatmentAddon,
  type TreatmentAddon,
} from "@/lib/treatment-addons"

interface Treatment {
  id: string
  name: string
  base_price: number
  duration: number
  is_active: boolean
}

interface TreatmentAddonManagerProps {
  treatments?: Treatment[]
}

export function TreatmentAddonManager({ treatments = [] }: TreatmentAddonManagerProps) {
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterTreatment, setFilterTreatment] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    base_price: 0,
    duration: 0,
    treatment_id: "",
    is_active: true,
    consent_required: false,
    consent_text: "",
  })

  // Load addons on component mount
  useEffect(() => {
    loadAddons()
  }, [])

  const loadAddons = async () => {
    try {
      setLoading(true)
      const data = await getTreatmentAddons()
      setAddons(data)
      console.log("Loaded addons:", data)
    } catch (error) {
      console.error("Error loading addons:", error)
      toast({
        title: "Error",
        description: "Failed to load treatment addons",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      base_price: 0,
      duration: 0,
      treatment_id: "",
      is_active: true,
      consent_required: false,
      consent_text: "",
    })
  }

  const handleCreate = async () => {
    try {
      if (!formData.name.trim()) {
        toast({
          title: "Error",
          description: "Add-on name is required",
          variant: "destructive",
        })
        return
      }

      if (formData.base_price < 0) {
        toast({
          title: "Error",
          description: "Price cannot be negative",
          variant: "destructive",
        })
        return
      }

      if (formData.duration < 0) {
        toast({
          title: "Error",
          description: "Duration cannot be negative",
          variant: "destructive",
        })
        return
      }

      setSubmitting(true)

      const addonData = {
        ...formData,
        treatment_id: formData.treatment_id === "none" || !formData.treatment_id ? null : formData.treatment_id,
        description: formData.description.trim() || null,
        consent_text: formData.consent_text.trim() || null,
      }

      console.log("Creating addon with data:", addonData)
      await createTreatmentAddon(addonData)
      await loadAddons()
      setIsCreateDialogOpen(false)
      resetForm()
      toast({
        title: "Success",
        description: "Treatment add-on created successfully",
      })
    } catch (error) {
      console.error("Error creating addon:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create treatment add-on",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (addon: TreatmentAddon) => {
    console.log("Editing addon:", addon)
    setEditingAddon(addon)
    setFormData({
      name: addon.name,
      description: addon.description || "",
      base_price: addon.base_price,
      duration: addon.duration,
      treatment_id: addon.treatment_id || "none",
      is_active: addon.is_active,
      consent_required: addon.consent_required || false,
      consent_text: addon.consent_text || "",
    })
    setIsEditDialogOpen(true)
  }

  const handleUpdate = async () => {
    try {
      if (!editingAddon || !formData.name.trim()) {
        toast({
          title: "Error",
          description: "Add-on name is required",
          variant: "destructive",
        })
        return
      }

      if (formData.base_price < 0) {
        toast({
          title: "Error",
          description: "Price cannot be negative",
          variant: "destructive",
        })
        return
      }

      if (formData.duration < 0) {
        toast({
          title: "Error",
          description: "Duration cannot be negative",
          variant: "destructive",
        })
        return
      }

      setSubmitting(true)

      const addonData = {
        ...formData,
        treatment_id: formData.treatment_id === "none" || !formData.treatment_id ? null : formData.treatment_id,
        description: formData.description.trim() || null,
        consent_text: formData.consent_text.trim() || null,
      }

      console.log("Updating addon with data:", addonData)
      await updateTreatmentAddon(editingAddon.id, addonData)
      await loadAddons()
      setIsEditDialogOpen(false)
      setEditingAddon(null)
      resetForm()
      toast({
        title: "Success",
        description: "Treatment add-on updated successfully",
      })
    } catch (error) {
      console.error("Error updating addon:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update treatment add-on",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (addon: TreatmentAddon) => {
    try {
      setSubmitting(true)
      console.log("Deleting addon:", addon.id)
      await deleteTreatmentAddon(addon.id)
      await loadAddons()
      toast({
        title: "Success",
        description: "Treatment add-on deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting addon:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete treatment add-on",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  // Filter addons based on search and treatment filter
  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (addon.description && addon.description.toLowerCase().includes(searchTerm.toLowerCase()))

    const matchesTreatment =
      filterTreatment === "all" ||
      (filterTreatment === "universal" && !addon.treatment_id) ||
      (filterTreatment === "specific" && addon.treatment_id) ||
      addon.treatment_id === filterTreatment

    return matchesSearch && matchesTreatment
  })

  // Calculate statistics
  const stats = {
    total: addons.length,
    universal: addons.filter((a) => !a.treatment_id).length,
    specific: addons.filter((a) => a.treatment_id).length,
    active: addons.filter((a) => a.is_active).length,
    inactive: addons.filter((a) => !a.is_active).length,
    withConsent: addons.filter((a) => a.consent_required).length,
    avgPrice: addons.length > 0 ? addons.reduce((sum, a) => sum + a.base_price, 0) / addons.length : 0,
    totalValue: addons.reduce((sum, a) => sum + a.base_price, 0),
  }

  const AddonForm = ({ isEdit = false }: { isEdit?: boolean }) => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g., Aromatherapy Enhancement"
            disabled={submitting}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="base_price">Price ($) *</Label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="base_price"
              type="number"
              min="0"
              step="0.01"
              value={formData.base_price}
              onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
              placeholder="25.00"
              className="pl-10"
              disabled={submitting}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="duration">Additional Duration (minutes)</Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="duration"
              type="number"
              min="0"
              value={formData.duration}
              onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
              placeholder="0 (no additional time)"
              className="pl-10"
              disabled={submitting}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="treatment_id">Associated Treatment</Label>
          <Select
            value={formData.treatment_id}
            onValueChange={(value) => setFormData({ ...formData, treatment_id: value })}
            disabled={submitting}
          >
            <SelectTrigger>
              <SelectValue placeholder="Universal (all treatments)">
                {formData.treatment_id && formData.treatment_id !== "none" ? (
                  <div className="flex items-center gap-2">
                    <Link className="h-3 w-3" />
                    {treatments.find((t) => t.id === formData.treatment_id)?.name || "Unknown Treatment"}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Unlink className="h-3 w-3" />
                    Universal (all treatments)
                  </div>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">
                <div className="flex items-center gap-2">
                  <Unlink className="h-3 w-3" />
                  Universal (all treatments)
                </div>
              </SelectItem>
              <Separator />
              {treatments
                .filter((t) => t.is_active)
                .map((treatment) => (
                  <SelectItem key={treatment.id} value={treatment.id}>
                    <div className="flex items-center gap-2">
                      <Link className="h-3 w-3" />
                      {treatment.name}
                    </div>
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
          placeholder="Brief description of the add-on service and its benefits..."
          rows={3}
          disabled={submitting}
        />
      </div>

      <Separator />

      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <Switch
            id="is_active"
            checked={formData.is_active}
            onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
            disabled={submitting}
          />
          <Label htmlFor="is_active">Active (available for booking)</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Switch
            id="consent_required"
            checked={formData.consent_required}
            onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
            disabled={submitting}
          />
          <Label htmlFor="consent_required">Requires client consent</Label>
        </div>

        {formData.consent_required && (
          <div className="space-y-2">
            <Label htmlFor="consent_text">Consent Text</Label>
            <Textarea
              id="consent_text"
              value={formData.consent_text}
              onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
              placeholder="Special instructions, warnings, or consent requirements for this add-on..."
              rows={3}
              disabled={submitting}
            />
          </div>
        )}
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Treatment Add-ons</h2>
            <p className="text-muted-foreground">Loading add-ons...</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <div className="h-4 bg-gray-200 rounded animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded animate-pulse mb-2" />
                <div className="h-3 bg-gray-200 rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-6 bg-gray-200 rounded animate-pulse mb-2" />
                <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3" />
              </CardHeader>
              <CardContent>
                <div className="h-16 bg-gray-200 rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Treatment Add-ons</h2>
          <p className="text-muted-foreground">
            Manage additional services and enhancements ({filteredAddons.length} of {addons.length} shown)
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm} disabled={submitting}>
              <Plus className="h-4 w-4 mr-2" />
              Add Add-on
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Treatment Add-on</DialogTitle>
              <DialogDescription>Add a new enhancement or additional service for treatments</DialogDescription>
            </DialogHeader>
            <AddonForm />
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button onClick={handleCreate} disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Add-on"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              {stats.active} active, {stats.inactive} inactive
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Universal</CardTitle>
            <Unlink className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.universal}</div>
            <p className="text-xs text-muted-foreground">All treatments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Specific</CardTitle>
            <Link className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.specific}</div>
            <p className="text-xs text-muted-foreground">Treatment-linked</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.avgPrice.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Per add-on</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalValue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Combined value</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">With Consent</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.withConsent}</div>
            <p className="text-xs text-muted-foreground">Require consent</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search add-ons by name or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={filterTreatment} onValueChange={setFilterTreatment}>
          <SelectTrigger className="w-full sm:w-[250px]">
            <SelectValue placeholder="Filter by treatment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Add-ons</SelectItem>
            <SelectItem value="universal">
              <div className="flex items-center gap-2">
                <Unlink className="h-3 w-3" />
                Universal Only
              </div>
            </SelectItem>
            <SelectItem value="specific">
              <div className="flex items-center gap-2">
                <Link className="h-3 w-3" />
                Treatment-Specific Only
              </div>
            </SelectItem>
            <Separator />
            {treatments
              .filter((t) => t.is_active)
              .map((treatment) => (
                <SelectItem key={treatment.id} value={treatment.id}>
                  <div className="flex items-center gap-2">
                    <Link className="h-3 w-3" />
                    {treatment.name}
                  </div>
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      {/* Add-ons Grid */}
      {filteredAddons.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Plus className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No add-ons found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm || filterTreatment !== "all"
                ? "Try adjusting your search or filters"
                : "Create your first treatment add-on to get started"}
            </p>
            {!searchTerm && filterTreatment === "all" && (
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Add-on
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAddons.map((addon) => {
            const associatedTreatment = addon.treatment_id ? treatments.find((t) => t.id === addon.treatment_id) : null

            return (
              <Card key={addon.id} className={!addon.is_active ? "opacity-60 border-dashed" : ""}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg leading-tight">{addon.name}</CardTitle>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <Badge variant={addon.treatment_id ? "default" : "secondary"} className="text-xs">
                          {addon.treatment_id ? (
                            <div className="flex items-center gap-1">
                              <Link className="h-3 w-3" />
                              Specific
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <Unlink className="h-3 w-3" />
                              Universal
                            </div>
                          )}
                        </Badge>
                        {!addon.is_active && (
                          <Badge variant="outline" className="text-xs">
                            Inactive
                          </Badge>
                        )}
                        {addon.consent_required && (
                          <Badge variant="destructive" className="text-xs">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Consent
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(addon)} disabled={submitting}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" disabled={submitting}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Add-on</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete "{addon.name}"? This action cannot be undone and will
                              remove this add-on from all future bookings.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(addon)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              disabled={submitting}
                            >
                              {submitting ? (
                                <>
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  Deleting...
                                </>
                              ) : (
                                "Delete"
                              )}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  {addon.description && (
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{addon.description}</p>
                  )}

                  {associatedTreatment && (
                    <div className="mb-3 p-2 bg-blue-50 border border-blue-200 rounded">
                      <p className="text-xs font-medium text-blue-900">Associated with:</p>
                      <p className="text-sm text-blue-800">{associatedTreatment.name}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-sm mb-3">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">${addon.base_price.toFixed(2)}</span>
                      </div>
                      {addon.duration > 0 && (
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>+{addon.duration}min</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {addon.consent_required && addon.consent_text && (
                    <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
                      <p className="text-xs text-yellow-800">
                        <strong>Consent Required:</strong> {addon.consent_text}
                      </p>
                    </div>
                  )}

                  {!addon.is_active && (
                    <div className="mt-3 p-2 bg-gray-50 border border-gray-200 rounded">
                      <p className="text-xs text-gray-600">
                        <strong>Status:</strong> This add-on is currently inactive and not available for booking.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Treatment Add-on</DialogTitle>
            <DialogDescription>Update the add-on details and settings</DialogDescription>
          </DialogHeader>
          <AddonForm isEdit />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={handleUpdate} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Add-on"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Default export for backward compatibility
export default TreatmentAddonManager
