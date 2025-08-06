"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Edit, Trash2, Clock, DollarSign, Package, CheckCircle, AlertCircle, Search, Filter } from 'lucide-react'
import { toast } from "@/hooks/use-toast"

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  treatment_id?: string
  is_active: boolean
  consent_required?: boolean
  consent_text?: string
  created_at: string
  updated_at: string
}

interface TreatmentAddonManagerProps {
  addons?: TreatmentAddon[]
  onAddonsChange?: (addons: TreatmentAddon[]) => void
}

export function TreatmentAddonManager({ addons = [], onAddonsChange }: TreatmentAddonManagerProps) {
  const [localAddons, setLocalAddons] = useState<TreatmentAddon[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all")
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    base_price: 0,
    duration: 0,
    consent_required: false,
    consent_text: "",
    is_active: true,
  })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  // Load mock data or use provided addons
  useEffect(() => {
    const loadAddons = async () => {
      setLoading(true)
      try {
        // Always use provided addons if they exist, regardless of length
        if (addons && addons.length >= 0) {
          setLocalAddons(addons)
          setError(null)
          setLoading(false)
          return
        }

        // Only load mock data if no addons are provided at all
        await new Promise((resolve) => setTimeout(resolve, 500))

        const mockAddons: TreatmentAddon[] = [
          {
            id: "1",
            name: "Aromatherapy Enhancement",
            description: "Add essential oils to enhance relaxation and therapeutic benefits",
            base_price: 25,
            duration: 0,
            is_active: true,
            consent_required: false,
            consent_text: "",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "2",
            name: "Hot Towel Service",
            description: "Warm towel treatment for ultimate relaxation and muscle relief",
            base_price: 15,
            duration: 5,
            is_active: true,
            consent_required: false,
            consent_text: "",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "3",
            name: "Scalp Massage Add-on",
            description: "Relaxing scalp massage to reduce tension and promote circulation",
            base_price: 30,
            duration: 15,
            is_active: true,
            consent_required: false,
            consent_text: "",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "4",
            name: "Hot Stone Enhancement",
            description: "Add heated stones to any massage for deeper muscle relaxation",
            base_price: 45,
            duration: 0,
            is_active: true,
            consent_required: true,
            consent_text:
              "Hot stone therapy may cause burns if stones are too hot. Please inform your therapist of any sensitivity to heat.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "5",
            name: "CBD Oil Enhancement",
            description: "Premium CBD-infused oils for enhanced relaxation and pain relief",
            base_price: 50,
            duration: 0,
            is_active: false,
            consent_required: true,
            consent_text:
              "CBD products may interact with certain medications. Please consult with your healthcare provider if you have concerns.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: "6",
            name: "Paraffin Hand Treatment",
            description: "Moisturizing paraffin treatment for soft, smooth hands",
            base_price: 20,
            duration: 10,
            is_active: true,
            consent_required: false,
            consent_text: "",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ]

        setLocalAddons(mockAddons)
        setError(null)
      } catch (err) {
        console.error("Error loading addons:", err)
        setError("Failed to load treatment add-ons")
      } finally {
        setLoading(false)
      }
    }

    loadAddons()
  }, [addons])

  // Sync with parent addons changes
  useEffect(() => {
    if (addons && addons.length >= 0) {
      setLocalAddons(addons)
    }
  }, [addons])

  // Filter addons based on search and status
  const filteredAddons = localAddons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      addon.description.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && addon.is_active) ||
      (statusFilter === "inactive" && !addon.is_active)

    return matchesSearch && matchesStatus
  })

  const validateForm = () => {
    const errors: Record<string, string> = {}

    if (!formData.name.trim()) {
      errors.name = "Add-on name is required"
    }

    if (!formData.description.trim()) {
      errors.description = "Description is required"
    }

    if (formData.base_price <= 0) {
      errors.base_price = "Price must be greater than 0"
    }

    if (formData.duration < 0) {
      errors.duration = "Duration cannot be negative"
    }

    if (formData.consent_required && !formData.consent_text.trim()) {
      errors.consent_text = "Consent text is required when consent is required"
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      base_price: 0,
      duration: 0,
      consent_required: false,
      consent_text: "",
      is_active: true,
    })
    setFormErrors({})
  }

  const handleCreateAddon = async () => {
    if (!validateForm()) return

    setSubmitting(true)
    try {
      const newAddon: TreatmentAddon = {
        id: Date.now().toString(),
        ...formData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      const updatedAddons = [...localAddons, newAddon]
      setLocalAddons(updatedAddons)
      
      // Always notify parent of changes
      if (onAddonsChange) {
        onAddonsChange(updatedAddons)
      }

      setIsCreateDialogOpen(false)
      resetForm()

      toast({
        title: "Success",
        description: "Add-on created successfully",
      })
    } catch (error) {
      console.error("Error creating addon:", error)
      toast({
        title: "Error",
        description: "Failed to create add-on",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditAddon = async () => {
    if (!editingAddon || !validateForm()) return

    setSubmitting(true)
    try {
      const updatedAddons = localAddons.map((addon) =>
        addon.id === editingAddon.id ? { ...addon, ...formData, updated_at: new Date().toISOString() } : addon,
      )

      setLocalAddons(updatedAddons)
      
      // Always notify parent of changes
      if (onAddonsChange) {
        onAddonsChange(updatedAddons)
      }

      setEditingAddon(null)
      resetForm()

      toast({
        title: "Success",
        description: "Add-on updated successfully",
      })
    } catch (error) {
      console.error("Error updating addon:", error)
      toast({
        title: "Error",
        description: "Failed to update add-on",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteAddon = async (addonId: string) => {
    if (!confirm("Are you sure you want to delete this add-on? This action cannot be undone.")) {
      return
    }

    try {
      // Soft delete - set is_active to false
      const updatedAddons = localAddons.map((addon) =>
        addon.id === addonId ? { ...addon, is_active: false, updated_at: new Date().toISOString() } : addon,
      )

      setLocalAddons(updatedAddons)
      
      // Always notify parent of changes
      if (onAddonsChange) {
        onAddonsChange(updatedAddons)
      }

      toast({
        title: "Success",
        description: "Add-on deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting addon:", error)
      toast({
        title: "Error",
        description: "Failed to delete add-on",
        variant: "destructive",
      })
    }
  }

  const handleToggleStatus = async (addonId: string) => {
    try {
      const updatedAddons = localAddons.map((addon) =>
        addon.id === addonId ? { ...addon, is_active: !addon.is_active, updated_at: new Date().toISOString() } : addon,
      )

      setLocalAddons(updatedAddons)
      
      // Always notify parent of changes
      if (onAddonsChange) {
        onAddonsChange(updatedAddons)
      }

      toast({
        title: "Success",
        description: "Add-on status updated successfully",
      })
    } catch (error) {
      console.error("Error toggling addon status:", error)
      toast({
        title: "Error",
        description: "Failed to update add-on status",
        variant: "destructive",
      })
    }
  }

  const openCreateDialog = () => {
    resetForm()
    setIsCreateDialogOpen(true)
  }

  const openEditDialog = (addon: TreatmentAddon) => {
    setFormData({
      name: addon.name,
      description: addon.description,
      base_price: addon.base_price,
      duration: addon.duration,
      consent_required: addon.consent_required || false,
      consent_text: addon.consent_text || "",
      is_active: addon.is_active,
    })
    setEditingAddon(addon)
  }

  const closeDialog = () => {
    setIsCreateDialogOpen(false)
    setEditingAddon(null)
    resetForm()
  }

  const activeAddons = localAddons.filter((addon) => addon.is_active)
  const inactiveAddons = localAddons.filter((addon) => !addon.is_active)

  if (loading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <Skeleton className="h-6 w-48 mb-2" />
                <Skeleton className="h-4 w-96" />
              </div>
              <Skeleton className="h-10 w-32" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-4">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Add-ons</p>
                <p className="text-2xl font-bold">{localAddons.length}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Add-ons</p>
                <p className="text-2xl font-bold text-green-600">{activeAddons.length}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Price</p>
                <p className="text-2xl font-bold">
                  $
                  {activeAddons.length > 0
                    ? Math.round(activeAddons.reduce((sum, a) => sum + a.base_price, 0) / activeAddons.length)
                    : 0}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Card */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Treatment Add-ons ({filteredAddons.length})</CardTitle>
              <CardDescription>Manage additional services that can be added to treatments</CardDescription>
            </div>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Add Add-on
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search add-ons..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value: "all" | "active" | "inactive") => setStatusFilter(value)}
            >
              <SelectTrigger className="w-full sm:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active Only</SelectItem>
                <SelectItem value="inactive">Inactive Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Add-on</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Consent</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAddons.map((addon) => (
                  <TableRow key={addon.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{addon.name}</div>
                        <div className="text-sm text-muted-foreground line-clamp-2">{addon.description}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1 text-muted-foreground" />
                        {addon.duration > 0 ? `${addon.duration} min` : "No time"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <DollarSign className="h-4 w-4 mr-1 text-muted-foreground" />
                        {addon.base_price.toFixed(2)}
                      </div>
                    </TableCell>
                    <TableCell>
                      {addon.consent_required ? (
                        <Badge variant="outline" className="text-orange-600 border-orange-600">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Required
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Not Required</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={addon.is_active}
                          onCheckedChange={() => handleToggleStatus(addon.id)}
                          size="sm"
                        />
                        <Badge variant={addon.is_active ? "default" : "secondary"}>
                          {addon.is_active ? (
                            <>
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Active
                            </>
                          ) : (
                            <>
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Inactive
                            </>
                          )}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEditDialog(addon)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteAddon(addon.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredAddons.length === 0 && (
            <div className="text-center py-8">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No add-ons found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm || statusFilter !== "all"
                  ? "Try adjusting your filters"
                  : "Create your first treatment add-on to get started"}
              </p>
              <Button onClick={openCreateDialog}>
                <Plus className="h-4 w-4 mr-2" />
                Add Add-on
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isCreateDialogOpen || !!editingAddon} onOpenChange={closeDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingAddon ? "Edit Add-on" : "Create New Add-on"}</DialogTitle>
            <DialogDescription>
              {editingAddon ? "Update the add-on details" : "Add a new service that can be added to treatments"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="addon-name">Add-on Name *</Label>
                <Input
                  id="addon-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Aromatherapy Enhancement"
                  className={formErrors.name ? "border-destructive" : ""}
                />
                {formErrors.name && <p className="text-sm text-destructive">{formErrors.name}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="addon-price" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Price *
                </Label>
                <Input
                  id="addon-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.base_price}
                  onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                  className={formErrors.base_price ? "border-destructive" : ""}
                />
                {formErrors.base_price && <p className="text-sm text-destructive">{formErrors.base_price}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="addon-description">Description *</Label>
              <Textarea
                id="addon-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe what this add-on includes and its benefits..."
                rows={3}
                className={formErrors.description ? "border-destructive" : ""}
              />
              {formErrors.description && <p className="text-sm text-destructive">{formErrors.description}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="addon-duration" className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Additional Time (minutes)
                </Label>
                <Input
                  id="addon-duration"
                  type="number"
                  min="0"
                  max="120"
                  step="5"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                  placeholder="0 for no additional time"
                  className={formErrors.duration ? "border-destructive" : ""}
                />
                {formErrors.duration && <p className="text-sm text-destructive">{formErrors.duration}</p>}
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  Status
                </Label>
                <div className="flex items-center space-x-2 pt-2">
                  <Switch
                    id="addon-active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <Label htmlFor="addon-active">Active</Label>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="consent-required"
                  checked={formData.consent_required}
                  onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
                />
                <Label htmlFor="consent-required">Requires client consent</Label>
              </div>

              {formData.consent_required && (
                <div className="space-y-2">
                  <Label htmlFor="consent-text">Consent Text *</Label>
                  <Textarea
                    id="consent-text"
                    value={formData.consent_text}
                    onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                    placeholder="Enter the consent text that clients must agree to..."
                    rows={3}
                    className={formErrors.consent_text ? "border-destructive" : ""}
                  />
                  {formErrors.consent_text && <p className="text-sm text-destructive">{formErrors.consent_text}</p>}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeDialog} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" onClick={editingAddon ? handleEditAddon : handleCreateAddon} disabled={submitting}>
              {submitting ? (
                <>
                  <Package className="h-4 w-4 mr-2 animate-spin" />
                  {editingAddon ? "Updating..." : "Creating..."}
                </>
              ) : (
                <>
                  <Package className="h-4 w-4 mr-2" />
                  {editingAddon ? "Update Add-on" : "Create Add-on"}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
