"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Search, Edit, Trash2, Clock, DollarSign, AlertCircle, CheckCircle, Settings, Package } from 'lucide-react'
import { toast } from "@/hooks/use-toast"

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  is_active: boolean
  consent_required?: boolean
  consent_text?: string
  created_at: string
  updated_at: string
}

interface TreatmentAddonManagerProps {
  addons: TreatmentAddon[]
  onAddonsChange: (addons: TreatmentAddon[]) => void
}

interface AddonFormData {
  name: string
  description: string
  base_price: number
  duration: number
  is_active: boolean
  consent_required: boolean
  consent_text: string
}

const initialFormData: AddonFormData = {
  name: "",
  description: "",
  base_price: 0,
  duration: 0,
  is_active: true,
  consent_required: false,
  consent_text: "",
}

export function TreatmentAddonManager({ addons, onAddonsChange }: TreatmentAddonManagerProps) {
  const [localAddons, setLocalAddons] = useState<TreatmentAddon[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const [formData, setFormData] = useState<AddonFormData>(initialFormData)
  const [formErrors, setFormErrors] = useState<Partial<AddonFormData>>({})

  // Sync with parent addons
  useEffect(() => {
    console.log("TreatmentAddonManager received addons:", addons)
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

  const validateForm = (data: AddonFormData): boolean => {
    const errors: Partial<AddonFormData> = {}

    if (!data.name.trim()) {
      errors.name = "Name is required"
    }

    if (!data.description.trim()) {
      errors.description = "Description is required"
    }

    if (data.base_price < 0) {
      errors.base_price = "Price must be positive"
    }

    if (data.duration < 0) {
      errors.duration = "Duration must be positive"
    }

    if (data.consent_required && !data.consent_text.trim()) {
      errors.consent_text = "Consent text is required when consent is required"
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleCreateAddon = async () => {
    if (!validateForm(formData)) {
      return
    }

    try {
      setLoading(true)

      const newAddon: TreatmentAddon = {
        id: Date.now().toString(),
        ...formData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      const updatedAddons = [...localAddons, newAddon]
      setLocalAddons(updatedAddons)
      onAddonsChange(updatedAddons)

      setIsCreateDialogOpen(false)
      setFormData(initialFormData)
      setFormErrors({})

      toast({
        title: "Success",
        description: "Treatment add-on created successfully",
      })
    } catch (error) {
      console.error("Error creating addon:", error)
      toast({
        title: "Error",
        description: "Failed to create treatment add-on",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleEditAddon = async () => {
    if (!editingAddon || !validateForm(formData)) {
      return
    }

    try {
      setLoading(true)

      const updatedAddon: TreatmentAddon = {
        ...editingAddon,
        ...formData,
        updated_at: new Date().toISOString(),
      }

      const updatedAddons = localAddons.map((addon) =>
        addon.id === editingAddon.id ? updatedAddon : addon
      )

      setLocalAddons(updatedAddons)
      onAddonsChange(updatedAddons)

      setEditingAddon(null)
      setFormData(initialFormData)
      setFormErrors({})

      toast({
        title: "Success",
        description: "Treatment add-on updated successfully",
      })
    } catch (error) {
      console.error("Error updating addon:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment add-on",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAddon = async (addonId: string) => {
    if (!confirm("Are you sure you want to delete this add-on?")) {
      return
    }

    try {
      setLoading(true)

      // Soft delete - mark as inactive
      const updatedAddons = localAddons.map((addon) =>
        addon.id === addonId
          ? { ...addon, is_active: false, updated_at: new Date().toISOString() }
          : addon
      )

      setLocalAddons(updatedAddons)
      onAddonsChange(updatedAddons)

      toast({
        title: "Success",
        description: "Treatment add-on deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting addon:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment add-on",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleToggleStatus = async (addonId: string) => {
    try {
      const updatedAddons = localAddons.map((addon) =>
        addon.id === addonId
          ? { ...addon, is_active: !addon.is_active, updated_at: new Date().toISOString() }
          : addon
      )

      setLocalAddons(updatedAddons)
      onAddonsChange(updatedAddons)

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

  const openEditDialog = (addon: TreatmentAddon) => {
    setEditingAddon(addon)
    setFormData({
      name: addon.name,
      description: addon.description,
      base_price: addon.base_price,
      duration: addon.duration,
      is_active: addon.is_active,
      consent_required: addon.consent_required || false,
      consent_text: addon.consent_text || "",
    })
    setFormErrors({})
  }

  const closeDialog = () => {
    setIsCreateDialogOpen(false)
    setEditingAddon(null)
    setFormData(initialFormData)
    setFormErrors({})
  }

  const getStats = () => {
    const activeAddons = localAddons.filter(a => a.is_active)
    const avgPrice = activeAddons.length > 0 
      ? Math.round(activeAddons.reduce((acc, a) => acc + a.base_price, 0) / activeAddons.length)
      : 0
    const avgDuration = activeAddons.length > 0
      ? Math.round(activeAddons.reduce((acc, a) => acc + a.duration, 0) / activeAddons.length)
      : 0

    return {
      total: localAddons.length,
      active: activeAddons.length,
      inactive: localAddons.length - activeAddons.length,
      avgPrice,
      avgDuration,
      consentRequired: activeAddons.filter(a => a.consent_required).length,
    }
  }

  const stats = getStats()

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Add-ons</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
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
            <CardTitle className="text-sm font-medium">Avg Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.avgPrice}</div>
            <p className="text-xs text-muted-foreground">Active add-ons</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgDuration} min</div>
            <p className="text-xs text-muted-foreground">Active add-ons</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Consent Required</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.consentRequired}</div>
            <p className="text-xs text-muted-foreground">Require consent</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Treatment Add-ons ({filteredAddons.length})
              </CardTitle>
              <CardDescription>
                Manage additional services that can be added to treatments
              </CardDescription>
            </div>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add New Add-on
            </Button>
          </div>
        </CardHeader>
        <CardContent>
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
            <div className="flex gap-2">
              <Button
                variant={statusFilter === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter("all")}
              >
                All ({stats.total})
              </Button>
              <Button
                variant={statusFilter === "active" ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter("active")}
              >
                Active ({stats.active})
              </Button>
              <Button
                variant={statusFilter === "inactive" ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter("inactive")}
              >
                Inactive ({stats.inactive})
              </Button>
            </div>
          </div>

          {/* Add-ons Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Add-on</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Duration</TableHead>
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
                        <div className="text-sm text-muted-foreground">{addon.description}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <DollarSign className="h-4 w-4 mr-1 text-muted-foreground" />
                        {addon.base_price}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1 text-muted-foreground" />
                        {addon.duration} min
                      </div>
                    </TableCell>
                    <TableCell>
                      {addon.consent_required ? (
                        <Badge variant="outline" className="text-orange-600 border-orange-200">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Required
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Not Required
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={addon.is_active}
                          onCheckedChange={() => handleToggleStatus(addon.id)}
                          disabled={loading}
                        />
                        <Badge variant={addon.is_active ? "default" : "secondary"}>
                          {addon.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(addon)}
                          disabled={loading}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteAddon(addon.id)}
                          disabled={loading}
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
              <Settings className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No add-ons found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm || statusFilter !== "all"
                  ? "Try adjusting your filters"
                  : "Get started by creating your first treatment add-on"}
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add New Add-on
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isCreateDialogOpen || !!editingAddon} onOpenChange={closeDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>
              {editingAddon ? "Edit Treatment Add-on" : "Create New Treatment Add-on"}
            </DialogTitle>
            <DialogDescription>
              {editingAddon
                ? "Update the add-on details below."
                : "Add a new service that can be added to treatments."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Name *
              </Label>
              <div className="col-span-3">
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Aromatherapy Enhancement"
                />
                {formErrors.name && (
                  <p className="text-sm text-destructive mt-1">{formErrors.name}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="description" className="text-right">
                Description *
              </Label>
              <div className="col-span-3">
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this add-on includes..."
                  rows={3}
                />
                {formErrors.description && (
                  <p className="text-sm text-destructive mt-1">{formErrors.description}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="base_price" className="text-right">
                Price ($) *
              </Label>
              <div className="col-span-3">
                <Input
                  id="base_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.base_price}
                  onChange={(e) => setFormData({ ...formData, base_price: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                />
                {formErrors.base_price && (
                  <p className="text-sm text-destructive mt-1">{formErrors.base_price}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="duration" className="text-right">
                Duration (min)
              </Label>
              <div className="col-span-3">
                <Input
                  id="duration"
                  type="number"
                  min="0"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Additional time this add-on requires (0 if no extra time)
                </p>
                {formErrors.duration && (
                  <p className="text-sm text-destructive mt-1">{formErrors.duration}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="is_active" className="text-right">
                Active
              </Label>
              <div className="col-span-3">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <Label htmlFor="is_active" className="text-sm">
                    {formData.is_active ? "Available for booking" : "Not available for booking"}
                  </Label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="consent_required" className="text-right">
                Consent Required
              </Label>
              <div className="col-span-3">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="consent_required"
                    checked={formData.consent_required}
                    onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
                  />
                  <Label htmlFor="consent_required" className="text-sm">
                    Requires client consent before booking
                  </Label>
                </div>
              </div>
            </div>

            {formData.consent_required && (
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="consent_text" className="text-right">
                  Consent Text *
                </Label>
                <div className="col-span-3">
                  <Textarea
                    id="consent_text"
                    value={formData.consent_text}
                    onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                    placeholder="Enter the consent text that clients must agree to..."
                    rows={3}
                  />
                  {formErrors.consent_text && (
                    <p className="text-sm text-destructive mt-1">{formErrors.consent_text}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog} disabled={loading}>
              Cancel
            </Button>
            <Button
              onClick={editingAddon ? handleEditAddon : handleCreateAddon}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {editingAddon ? "Updating..." : "Creating..."}
                </>
              ) : (
                editingAddon ? "Update Add-on" : "Create Add-on"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
