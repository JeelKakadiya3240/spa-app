"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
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
} from "@/components/ui/dialog"
import { Plus, Search, MoreHorizontal, Edit, Trash2, Package, DollarSign, Clock, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { createTreatmentAddon, updateTreatmentAddon, deleteTreatmentAddon } from "@/lib/treatments"

interface TreatmentAddon {
  id: string
  name: string
  description: string
  price: number
  base_price: number
  duration: number
  treatment_id?: string
  is_active: boolean
  consent_required?: boolean
  consent_text?: string
  created_at: string
}

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  is_active: boolean
}

interface TreatmentAddonManagerProps {
  addons: TreatmentAddon[]
  treatments: Treatment[]
  onAddonsChange: () => void
}

export function TreatmentAddonManager({ addons, treatments, onAddonsChange }: TreatmentAddonManagerProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const [deletingAddon, setDeletingAddon] = useState<TreatmentAddon | null>(null)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    base_price: 0,
    duration: 15,
    treatment_id: "default",
    is_active: true,
    consent_required: false,
    consent_text: "",
  })
  const { toast } = useToast()

  const filteredAddons = addons.filter(
    (addon) =>
      addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      addon.description?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const handleCreateAddon = () => {
    setFormData({
      name: "",
      description: "",
      base_price: 0,
      duration: 15,
      treatment_id: "default",
      is_active: true,
      consent_required: false,
      consent_text: "",
    })
    setEditingAddon(null)
    setShowCreateDialog(true)
  }

  const handleEditAddon = (addon: TreatmentAddon) => {
    setFormData({
      name: addon.name,
      description: addon.description || "",
      base_price: addon.base_price || addon.price,
      duration: addon.duration,
      treatment_id: addon.treatment_id || "default",
      is_active: addon.is_active,
      consent_required: addon.consent_required || false,
      consent_text: addon.consent_text || "",
    })
    setEditingAddon(addon)
    setShowEditDialog(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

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

    try {
      setLoading(true)

      const addonData = {
        ...formData,
        treatment_id: formData.treatment_id || null,
      }

      if (editingAddon) {
        await updateTreatmentAddon(editingAddon.id, addonData)
        toast({
          title: "Success",
          description: "Add-on updated successfully",
        })
      } else {
        await createTreatmentAddon(addonData)
        toast({
          title: "Success",
          description: "Add-on created successfully",
        })
      }

      setShowCreateDialog(false)
      setShowEditDialog(false)
      onAddonsChange()
    } catch (error) {
      console.error("Error saving add-on:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save add-on",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAddon = async (addon: TreatmentAddon) => {
    try {
      await deleteTreatmentAddon(addon.id)
      toast({
        title: "Success",
        description: "Add-on deleted successfully",
      })
      setDeletingAddon(null)
      onAddonsChange()
    } catch (error) {
      console.error("Error deleting add-on:", error)
      toast({
        title: "Error",
        description: "Failed to delete add-on",
        variant: "destructive",
      })
    }
  }

  const getTreatmentName = (treatmentId?: string) => {
    if (!treatmentId) return "All treatments"
    const treatment = treatments.find((t) => t.id === treatmentId)
    return treatment?.name || "Unknown treatment"
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price || 0)
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Treatment Add-ons ({filteredAddons.length})
              </CardTitle>
              <CardDescription>Manage additional services and enhancements</CardDescription>
            </div>
            <Button onClick={handleCreateAddon}>
              <Plus className="h-4 w-4 mr-2" />
              Add Add-on
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search add-ons..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Add-ons Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Associated Treatment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAddons.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="text-muted-foreground">
                        {addons.length === 0
                          ? "No add-ons found. Click 'Add Add-on' to create your first add-on."
                          : "No add-ons found matching your search criteria"}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAddons.map((addon) => (
                    <TableRow key={addon.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{addon.name}</div>
                          {addon.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">{addon.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {addon.base_price || addon.price || 0}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {addon.duration || 0}m
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {getTreatmentName(addon.treatment_id)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={addon.is_active ? "default" : "secondary"}>
                          {addon.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditAddon(addon)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setDeletingAddon(addon)} className="text-destructive">
                              <Trash2 className="h-4 w-4 mr-2" />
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
          </div>
        </CardContent>
      </Card>

      {/* Create Add-on Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Add-on</DialogTitle>
            <DialogDescription>Add a new enhancement or additional service</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Add-on Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Hot Stone Enhancement"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="treatment">Associated Treatment</Label>
                <Select
                  value={formData.treatment_id}
                  onValueChange={(value) => setFormData({ ...formData, treatment_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All treatments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">All treatments</SelectItem>
                    {treatments
                      .filter((t) => t.is_active)
                      .map((treatment) => (
                        <SelectItem key={treatment.id} value={treatment.id}>
                          {treatment.name}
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
                placeholder="Describe the add-on and its benefits..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="base_price">Price ($) *</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="base_price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.base_price}
                    onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes) *</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="duration"
                    type="number"
                    min="0"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active (available for booking)</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="consent_required"
                  checked={formData.consent_required}
                  onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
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
                    placeholder="Enter the consent text that clients must agree to..."
                    rows={2}
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Create Add-on
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Add-on Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Add-on</DialogTitle>
            <DialogDescription>Update add-on details and settings</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Add-on Name *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Hot Stone Enhancement"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-treatment">Associated Treatment</Label>
                <Select
                  value={formData.treatment_id}
                  onValueChange={(value) => setFormData({ ...formData, treatment_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All treatments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">All treatments</SelectItem>
                    {treatments
                      .filter((t) => t.is_active)
                      .map((treatment) => (
                        <SelectItem key={treatment.id} value={treatment.id}>
                          {treatment.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the add-on and its benefits..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-base_price">Price ($) *</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="edit-base_price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.base_price}
                    onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-duration">Duration (minutes) *</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="edit-duration"
                    type="number"
                    min="0"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="edit-is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="edit-is_active">Active (available for booking)</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="edit-consent_required"
                  checked={formData.consent_required}
                  onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
                />
                <Label htmlFor="edit-consent_required">Requires client consent</Label>
              </div>

              {formData.consent_required && (
                <div className="space-y-2">
                  <Label htmlFor="edit-consent_text">Consent Text</Label>
                  <Textarea
                    id="edit-consent_text"
                    value={formData.consent_text}
                    onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                    placeholder="Enter the consent text that clients must agree to..."
                    rows={2}
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setShowEditDialog(false)} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Update Add-on
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingAddon} onOpenChange={() => setDeletingAddon(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Add-on</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingAddon?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingAddon && handleDeleteAddon(deletingAddon)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
