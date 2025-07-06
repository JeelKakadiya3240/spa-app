"use client"

import { DialogTrigger } from "@/components/ui/dialog"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { Plus, Edit2, Trash2, Clock, DollarSign, Search, Settings, MoreHorizontal } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Checkbox } from "@/components/ui/checkbox"

interface Treatment {
  id: string
  name: string
  description: string | null
  duration: number
  price: number
  category: string
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
}

interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  price: number
  duration: number
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
}

interface TreatmentAssociation {
  id: string
  treatment_id: string
  addon_id: string
  is_active: boolean
}

interface TreatmentsTableProps {
  treatments: Treatment[]
  onEdit: (treatment: Treatment) => void
  onDelete: (id: string) => void
  addons: TreatmentAddon[]
  onRefresh: () => void
}

export function TreatmentsTable({ treatments, onEdit, onDelete, addons, onRefresh }: TreatmentsTableProps) {
  const [showAssociationDialog, setShowAssociationDialog] = useState(false)
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [treatmentAssociations, setTreatmentAssociations] = useState<TreatmentAssociation[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedAddon, setSelectedAddon] = useState<TreatmentAddon | null>(null)

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    duration: "",
    category: "",
    consent_required: false,
    consent_text: "",
    is_active: true,
  })

  useEffect(() => {
    loadAddons()
  }, [])

  const loadAddons = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase.from("treatment_addons").select("*").eq("is_active", true).order("name")
      if (error) throw error
    } catch (error) {
      console.error("Error loading addons:", error)
      toast.error("Failed to load addons")
    } finally {
      setLoading(false)
    }
  }

  const handleManageAddons = async (treatment: Treatment) => {
    setSelectedTreatment(treatment)
    setLoading(true)

    try {
      // Load current associations for this treatment
      const { data, error } = await supabase
        .from("treatment_addon_associations")
        .select("*")
        .eq("treatment_id", treatment.id)

      if (error) throw error

      setTreatmentAssociations(data || [])
      setShowAssociationDialog(true)
    } catch (error) {
      console.error("Error loading associations:", error)
      toast.error("Failed to load treatment associations")
    } finally {
      setLoading(false)
    }
  }

  const handleToggleAssociation = async (addonId: string, isAssociated: boolean) => {
    if (!selectedTreatment) return

    try {
      if (isAssociated) {
        // Remove association
        const { error } = await supabase
          .from("treatment_addon_associations")
          .delete()
          .eq("treatment_id", selectedTreatment.id)
          .eq("addon_id", addonId)

        if (error) throw error

        setTreatmentAssociations((prev) =>
          prev.filter((assoc) => !(assoc.treatment_id === selectedTreatment.id && assoc.addon_id === addonId)),
        )
        toast.success("Add-on removed from treatment")
      } else {
        // Add association
        const { data, error } = await supabase
          .from("treatment_addon_associations")
          .insert([
            {
              treatment_id: selectedTreatment.id,
              addon_id: addonId,
              is_active: true,
            },
          ])
          .select()

        if (error) throw error

        if (data && data[0]) {
          setTreatmentAssociations((prev) => [...prev, data[0]])
        }
        toast.success("Add-on added to treatment")
      }
    } catch (error) {
      console.error("Error toggling association:", error)
      toast.error("Failed to update association")
    }
  }

  const isAddonAssociated = (addonId: string) => {
    return treatmentAssociations.some(
      (assoc) => assoc.treatment_id === selectedTreatment?.id && assoc.addon_id === addonId && assoc.is_active,
    )
  }

  const getAssociatedAddonsCount = (treatmentId: string) => {
    // This would need to be loaded from the database in a real implementation
    // For now, we'll return a placeholder
    return 0
  }

  const handleCreateTreatment = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const treatmentData = {
        name: formData.name,
        description: formData.description || null,
        price: Number.parseFloat(formData.price),
        duration: Number.parseInt(formData.duration),
        category: formData.category,
        consent_required: formData.consent_required,
        consent_text: formData.consent_text || null,
        is_active: formData.is_active,
      }

      const { error } = await supabase.from("treatments").insert(treatmentData)

      if (error) throw error

      toast.success("Treatment created successfully")

      setIsCreateDialogOpen(false)
      resetForm()
      onRefresh()
    } catch (error) {
      console.error("Error creating treatment:", error)
      toast.error("Failed to create treatment")
    }
  }

  const handleUpdateTreatment = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedTreatment) return

    try {
      const treatmentData = {
        name: formData.name,
        description: formData.description || null,
        price: Number.parseFloat(formData.price),
        duration: Number.parseInt(formData.duration),
        category: formData.category,
        consent_required: formData.consent_required,
        consent_text: formData.consent_text || null,
        is_active: formData.is_active,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase.from("treatments").update(treatmentData).eq("id", selectedTreatment.id)

      if (error) throw error

      toast.success("Treatment updated successfully")

      setIsEditDialogOpen(false)
      setSelectedTreatment(null)
      resetForm()
      onRefresh()
    } catch (error) {
      console.error("Error updating treatment:", error)
      toast.error("Failed to update treatment")
    }
  }

  const handleDeleteTreatment = async (id: string) => {
    if (!confirm("Are you sure you want to delete this treatment?")) {
      return
    }

    try {
      const { error } = await supabase.from("treatments").delete().eq("id", id)

      if (error) throw error

      toast.success("Treatment deleted successfully")

      onDelete(id)
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast.error("Failed to delete treatment")
    }
  }

  const handleToggleStatus = async (treatment: Treatment) => {
    try {
      const { error } = await supabase
        .from("treatments")
        .update({
          is_active: !treatment.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq("id", treatment.id)

      if (error) throw error

      toast.success(`Treatment ${!treatment.is_active ? "activated" : "deactivated"} successfully`)

      onRefresh()
    } catch (error) {
      console.error("Error toggling treatment status:", error)
      toast.error("Failed to update treatment status")
    }
  }

  const openEditDialog = (treatment: Treatment) => {
    setSelectedTreatment(treatment)
    setFormData({
      name: treatment.name,
      description: treatment.description || "",
      price: treatment.price.toString(),
      duration: treatment.duration.toString(),
      category: treatment.category,
      consent_required: treatment.consent_required || false,
      consent_text: treatment.consent_text || "",
      is_active: treatment.is_active,
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: "",
      duration: "",
      category: "",
      consent_required: false,
      consent_text: "",
      is_active: true,
    })
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = categoryFilter === "all" || treatment.category === categoryFilter

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && treatment.is_active) ||
      (statusFilter === "inactive" && !treatment.is_active)

    return matchesSearch && matchesCategory && matchesStatus
  })

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Treatments ({treatments.length})</h3>
          <p className="text-sm text-muted-foreground">Manage your clinic's treatment services</p>
        </div>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Treatment
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Treatment</DialogTitle>
              <DialogDescription>Add a new treatment service to your clinic.</DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateTreatment} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Deep Tissue Massage"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price">Price *</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      placeholder="120.00"
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="A therapeutic massage targeting deep muscle tension..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes) *</Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="duration"
                      type="number"
                      min="1"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      placeholder="60"
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No category</SelectItem>
                      {/* Categories would be loaded here */}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Consent Section */}
              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="consent_required"
                    checked={formData.consent_required}
                    onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
                  />
                  <Label htmlFor="consent_required">Requires Special Consent</Label>
                </div>

                {formData.consent_required && (
                  <div className="space-y-2">
                    <Label htmlFor="consent_text">Consent Text</Label>
                    <Textarea
                      id="consent_text"
                      value={formData.consent_text}
                      onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                      placeholder="I understand that this treatment involves... Please confirm your consent."
                      rows={4}
                    />
                    <p className="text-xs text-muted-foreground">
                      This text will be shown to clients during booking and they must agree before proceeding.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Treatment</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search treatments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {/* Categories would be loaded here */}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Treatments Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Consent</TableHead>
              <TableHead>Add-ons</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[70px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTreatments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No treatments found. Create your first treatment to get started.
                </TableCell>
              </TableRow>
            ) : (
              filteredTreatments.map((treatment) => (
                <TableRow key={treatment.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{treatment.name}</div>
                      <div className="text-sm text-muted-foreground line-clamp-1">{treatment.description}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{treatment.category}</Badge>
                  </TableCell>
                  <TableCell>{treatment.duration} min</TableCell>
                  <TableCell>${treatment.price.toFixed(2)}</TableCell>
                  <TableCell>
                    {treatment.consent_required ? (
                      <Badge variant="destructive">Required</Badge>
                    ) : (
                      <Badge variant="outline">Not Required</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">{getAssociatedAddonsCount(treatment.id)} add-ons</Badge>
                      <Button variant="ghost" size="sm" onClick={() => handleManageAddons(treatment)}>
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={treatment.is_active ? "default" : "secondary"}>
                      {treatment.is_active ? "Active" : "Inactive"}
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
                        <DropdownMenuItem onClick={() => openEditDialog(treatment)}>
                          <Edit2 className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDeleteTreatment(treatment.id)}
                          className="text-destructive"
                        >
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
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Treatment</DialogTitle>
            <DialogDescription>Update the treatment details.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateTreatment} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-price">Price *</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="edit-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="120.00"
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-duration">Duration (minutes) *</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="edit-duration"
                    type="number"
                    min="1"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-category">Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No category</SelectItem>
                    {/* Categories would be loaded here */}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Consent Section */}
            <div className="space-y-4 border-t pt-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="edit-consent_required"
                  checked={formData.consent_required}
                  onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
                />
                <Label htmlFor="edit-consent_required">Requires Special Consent</Label>
              </div>

              {formData.consent_required && (
                <div className="space-y-2">
                  <Label htmlFor="edit-consent_text">Consent Text</Label>
                  <Textarea
                    id="edit-consent_text"
                    value={formData.consent_text}
                    onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                    placeholder="I understand that this treatment involves... Please confirm your consent."
                    rows={4}
                  />
                  <p className="text-xs text-muted-foreground">
                    This text will be shown to clients during booking and they must agree before proceeding.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="edit-is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="edit-is_active">Active</Label>
            </div>

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsEditDialogOpen(false)
                  setSelectedTreatment(null)
                  resetForm()
                }}
              >
                Cancel
              </Button>
              <Button type="submit">Update Treatment</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Association Management Dialog */}
      <Dialog open={showAssociationDialog} onOpenChange={setShowAssociationDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Add-ons for {selectedTreatment?.name}</DialogTitle>
            <DialogDescription>Select which add-ons can be offered with this treatment</DialogDescription>
          </DialogHeader>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-sm text-muted-foreground">Loading associations...</div>
            </div>
          ) : (
            <div className="space-y-4">
              {addons.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No add-ons available. Create some add-ons first.
                </div>
              ) : (
                addons.map((addon) => {
                  const isAssociated = isAddonAssociated(addon.id)
                  return (
                    <div key={addon.id} className="flex items-start space-x-3 p-3 border rounded-lg">
                      <Checkbox
                        id={`addon-${addon.id}`}
                        checked={isAssociated}
                        onCheckedChange={(checked) => handleToggleAssociation(addon.id, isAssociated)}
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center space-x-2">
                          <label htmlFor={`addon-${addon.id}`} className="text-sm font-medium cursor-pointer">
                            {addon.name}
                          </label>
                          <Badge variant="outline">${addon.price.toFixed(2)}</Badge>
                          <Badge variant="outline">{addon.duration} min</Badge>
                          {addon.consent_required && (
                            <Badge variant="destructive" className="text-xs">
                              Consent Required
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{addon.description}</p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setShowAssociationDialog(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
