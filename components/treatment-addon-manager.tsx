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
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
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
  MoreHorizontal,
  Edit,
  Trash2,
  Sparkles,
  CheckCircle,
  Clock,
  DollarSign,
  Search,
  AlertTriangle,
} from "lucide-react"
import { toast } from "@/hooks/use-toast"

import {
  getTreatmentAddons,
  createTreatmentAddon,
  updateTreatmentAddon,
  deleteTreatmentAddon,
  type TreatmentAddon,
} from "@/lib/treatment-addons"
import { getTreatments, type Treatment } from "@/lib/treatments"

interface TreatmentAddonManagerProps {
  className?: string
}

export default function TreatmentAddonManager({ className }: TreatmentAddonManagerProps) {
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedAddon, setSelectedAddon] = useState<TreatmentAddon | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form state
  const [formData, setFormData] = useState<Partial<TreatmentAddon>>({
    name: "",
    description: "",
    base_price: 0,
    duration: 30,
    is_active: true,
    consent_required: false,
    consent_text: "",
    associated_treatments: [],
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [addonsData, treatmentsData] = await Promise.all([getTreatmentAddons(), getTreatments()])
      setAddons(addonsData)
      setTreatments(treatmentsData)
    } catch (err: any) {
      console.error("Error fetching data:", err)
      setError(err.message || "Failed to load data")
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

  const formatDuration = (minutes: number) => {
    if (!minutes) return "—"
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
    }
    return `${mins}m`
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      base_price: 0,
      duration: 30,
      is_active: true,
      consent_required: false,
      consent_text: "",
      associated_treatments: [],
    })
  }

  const handleCreate = () => {
    resetForm()
    setSelectedAddon(null)
    setCreateDialogOpen(true)
  }

  const handleEdit = (addon: TreatmentAddon) => {
    console.log("🔍 Editing addon:", addon)
    console.log("🔍 Addon associated_treatments:", addon.associated_treatments)

    // Ensure associated_treatments is always an array
    const associatedTreatments = Array.isArray(addon.associated_treatments)
      ? addon.associated_treatments
      : addon.associated_treatments
        ? [addon.associated_treatments]
        : []

    console.log("🔍 Processed associated_treatments:", associatedTreatments)

    setFormData({
      ...addon,
      associated_treatments: associatedTreatments,
      consent_required: addon.consent_required || false,
      consent_text: addon.consent_text || "",
    })
    setSelectedAddon(addon)
    setEditDialogOpen(true)
  }

  const handleDelete = (addon: TreatmentAddon) => {
    setSelectedAddon(addon)
    setDeleteDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const isEditing = !!selectedAddon
      console.log("🔄 Submitting addon data:", formData)

      const addonData = {
        ...formData,
        associated_treatments: formData.associated_treatments || [],
      }

      console.log("🔄 Final addon data:", addonData)

      if (isEditing) {
        await updateTreatmentAddon(selectedAddon.id, addonData)
        toast({ title: "Success", description: "Add-on updated successfully" })
      } else {
        await createTreatmentAddon(addonData)
        toast({ title: "Success", description: "Add-on created successfully" })
      }

      setCreateDialogOpen(false)
      setEditDialogOpen(false)
      await fetchData()
    } catch (error: any) {
      console.error("Error saving addon:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save add-on",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedAddon) return
    setIsSubmitting(true)
    try {
      await deleteTreatmentAddon(selectedAddon.id)
      toast({ title: "Success", description: "Add-on deleted successfully" })
      setDeleteDialogOpen(false)
      await fetchData()
    } catch (error: any) {
      console.error("Error deleting addon:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to delete add-on",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const filteredAddons = addons.filter((addon) => {
    const searchTermLower = searchTerm.toLowerCase()
    return (
      addon.name.toLowerCase().includes(searchTermLower) || addon.description?.toLowerCase().includes(searchTermLower)
    )
  })

  const renderFormDialog = (isEdit: boolean) => (
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{isEdit ? "Edit" : "Create"} Treatment Add-on</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              value={formData.name || ""}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="base_price">Price *</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="base_price"
                type="number"
                step="0.01"
                min="0"
                value={formData.base_price ?? ""}
                onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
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
            value={formData.description || ""}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="duration">Duration (minutes) *</Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="duration"
              type="number"
              min="1"
              value={formData.duration ?? ""}
              onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
              className="pl-10"
              required
            />
          </div>
        </div>

        {/* Treatment Association Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Treatment Association</CardTitle>
            <CardDescription>
              Select which treatments this add-on can be used with. Leave empty for all treatments.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-48 overflow-y-auto">
              {treatments.map((treatment) => (
                <div key={treatment.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`addon-treatment-${treatment.id}`}
                    checked={formData.associated_treatments?.includes(treatment.id) || false}
                    onCheckedChange={(checked) => {
                      const currentTreatments = formData.associated_treatments || []
                      const newTreatments = checked
                        ? [...currentTreatments, treatment.id]
                        : currentTreatments.filter((id: string) => id !== treatment.id)
                      setFormData({ ...formData, associated_treatments: newTreatments })
                    }}
                  />
                  <Label htmlFor={`addon-treatment-${treatment.id}`} className="text-sm">
                    {treatment.name}
                  </Label>
                </div>
              ))}
              {treatments.length === 0 && (
                <div className="text-center py-4 text-muted-foreground col-span-full">
                  No treatments available. Create treatments first to associate them with add-ons.
                </div>
              )}
            </div>

            {/* Show selected treatments summary */}
            {formData.associated_treatments && formData.associated_treatments.length > 0 && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-sm font-medium text-blue-900 mb-1">Selected Treatments</div>
                <div className="flex flex-wrap gap-1">
                  {formData.associated_treatments.map((treatmentId) => {
                    const treatment = treatments.find((t) => t.id === treatmentId)
                    return treatment ? (
                      <Badge key={treatmentId} variant="outline" className="text-xs">
                        {treatment.name}
                      </Badge>
                    ) : null
                  })}
                </div>
              </div>
            )}

            {(!formData.associated_treatments || formData.associated_treatments.length === 0) && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="text-sm font-medium text-green-900 mb-1">Available for All Treatments</div>
                <div className="text-xs text-green-700">
                  This add-on will be available for all treatments since no specific treatments are selected.
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Consent Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Consent Requirements</CardTitle>
            <CardDescription>Configure if this add-on requires special client consent</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="consent_required"
                checked={formData.consent_required || false}
                onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
              />
              <Label htmlFor="consent_required">Requires Special Consent</Label>
            </div>

            {formData.consent_required && (
              <div className="space-y-2">
                <Label htmlFor="consent_text">Consent Text</Label>
                <Textarea
                  id="consent_text"
                  value={formData.consent_text || ""}
                  onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                  placeholder="I understand that this add-on involves... Please confirm your consent."
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  This text will be shown to clients during booking and they must agree before proceeding.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center space-x-2">
          <Switch
            id="is_active"
            checked={formData.is_active}
            onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
          />
          <Label htmlFor="is_active">Active</Label>
        </div>

        <div className="flex justify-end space-x-2 pt-4 border-t">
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
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : isEdit ? "Update" : "Create"}
          </Button>
        </div>
      </form>
    </DialogContent>
  )

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center py-8 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error) {
    return (
      <Card className={className}>
        <CardContent className="p-8 text-center">
          <AlertTriangle className="h-8 w-8 text-destructive mx-auto mb-4" />
          <p className="text-destructive mb-4">{error}</p>
          <Button onClick={fetchData}>Try Again</Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Treatment Add-ons</h2>
          <p className="text-muted-foreground">Manage additional services and enhancements</p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Add New Add-on
            </Button>
          </DialogTrigger>
          {renderFormDialog(false)}
        </Dialog>
      </div>

      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search add-ons..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Associated Treatments</TableHead>
                <TableHead>Consent</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAddons.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="text-muted-foreground">
                      {searchTerm ? "No add-ons found matching your search" : "No add-ons created yet"}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredAddons.map((addon) => {
                  // Get associated treatments for this addon
                  const associatedTreatments = addon.associated_treatments || []
                  const treatmentNames = associatedTreatments
                    .map((treatmentId: string) => {
                      const treatment = treatments.find((t) => t.id === treatmentId)
                      return treatment ? treatment.name : "Unknown"
                    })
                    .filter((name) => name !== "Unknown")

                  return (
                    <TableRow key={addon.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{addon.name}</div>
                          {addon.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">{addon.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{formatDuration(addon.duration)}</TableCell>
                      <TableCell>{formatPrice(addon.base_price || 0)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          {associatedTreatments.length === 0 ? (
                            <div className="flex items-center gap-1 text-blue-600">
                              <Sparkles className="h-3 w-3" />
                              <span className="text-xs font-medium">All treatments</span>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-1 text-green-600">
                                <CheckCircle className="h-3 w-3" />
                                <span className="text-xs font-medium">
                                  {associatedTreatments.length} treatment{associatedTreatments.length > 1 ? "s" : ""}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {treatmentNames.slice(0, 2).map((name, index) => (
                                  <Badge key={index} variant="outline" className="text-xs px-1 py-0">
                                    <Sparkles className="h-2 w-2 mr-1" />
                                    {name}
                                  </Badge>
                                ))}
                                {treatmentNames.length > 2 && (
                                  <Badge variant="outline" className="text-xs px-1 py-0">
                                    +{treatmentNames.length - 2} more
                                  </Badge>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {addon.consent_required ? (
                          <Badge variant="destructive" className="text-xs">
                            Required
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Not Required
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={addon.is_active ? "default" : "secondary"}>
                          {addon.is_active ? "Active" : "Inactive"}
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
                            <DropdownMenuItem onClick={() => handleEdit(addon)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(addon)}>
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        {renderFormDialog(true)}
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone and will permanently delete the add-on "{selectedAddon?.name}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} disabled={isSubmitting}>
              {isSubmitting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
