"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Checkbox } from "@/components/ui/checkbox"
import { Plus, Edit, Trash2, MoreHorizontal, Clock, DollarSign, AlertCircle, Package, Settings, RefreshCw, Link } from 'lucide-react'
import { toast } from "@/hooks/use-toast"

interface TreatmentAddon {
  id: string
  name: string
  description: string
  price: number
  duration: number
  is_active: boolean
  created_at: string
  updated_at: string
  assigned_treatments?: {
    treatment_id: string
    treatment_name?: string
    custom_price?: number
    is_available: boolean
  }[]
}

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  is_active: boolean
}

interface TreatmentAddonManagerProps {
  addons: TreatmentAddon[]
  onAddonsChange: (addons: TreatmentAddon[]) => void
}

export function TreatmentAddonManager({ addons, onAddonsChange }: TreatmentAddonManagerProps) {
  const [localAddons, setLocalAddons] = useState<TreatmentAddon[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [loading, setLoading] = useState(true)
  const [treatmentsLoading, setTreatmentsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const [assignmentsDialogOpen, setAssignmentsDialogOpen] = useState(false)
  const [selectedAddonForAssignment, setSelectedAddonForAssignment] = useState<TreatmentAddon | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    duration: "",
  })
  const [treatmentAssignments, setTreatmentAssignments] = useState<{
    [treatmentId: string]: {
      assigned: boolean
      custom_price?: number
      is_available: boolean
    }
  }>({})

  // Load addons from API
  const loadAddons = async () => {
    setLoading(true)
    setError(null)
    try {
      console.log("🔍 [ADDON-MANAGER] Loading addons from API...")
      const response = await fetch('/api/treatment-addons')
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      console.log("✅ [ADDON-MANAGER] Addons loaded:", data)

      if (data.success && Array.isArray(data.addons)) {
        setLocalAddons(data.addons)
        onAddonsChange(data.addons)
      } else {
        throw new Error("Invalid response format")
      }
    } catch (error) {
      console.error("❌ [ADDON-MANAGER] Error loading addons:", error)
      setError("Failed to load treatment add-ons")
      
      // Use passed addons as fallback
      setLocalAddons(addons)
    } finally {
      setLoading(false)
    }
  }

  // Load treatments from API
  const loadTreatments = async () => {
    setTreatmentsLoading(true)
    try {
      console.log("🔍 [ADDON-MANAGER] Loading treatments from API...")
      const response = await fetch('/api/treatments')
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      console.log("✅ [ADDON-MANAGER] Treatments loaded:", data)

      if (data.success && Array.isArray(data.treatments)) {
        setTreatments(data.treatments.filter((t: Treatment) => t.is_active))
      } else {
        // Fallback treatments
        setTreatments([
          { id: '1', name: 'Relaxing Massage', description: 'Full body relaxation', duration: 60, base_price: 80, is_active: true },
          { id: '2', name: 'Deep Tissue Massage', description: 'Therapeutic deep tissue work', duration: 90, base_price: 120, is_active: true },
          { id: '3', name: 'Hot Stone Massage', description: 'Heated stone therapy', duration: 75, base_price: 100, is_active: true },
          { id: '4', name: 'Facial Treatment', description: 'Rejuvenating facial', duration: 45, base_price: 70, is_active: true },
        ])
      }
    } catch (error) {
      console.error("❌ [ADDON-MANAGER] Error loading treatments:", error)
      // Use fallback treatments
      setTreatments([
        { id: '1', name: 'Relaxing Massage', description: 'Full body relaxation', duration: 60, base_price: 80, is_active: true },
        { id: '2', name: 'Deep Tissue Massage', description: 'Therapeutic deep tissue work', duration: 90, base_price: 120, is_active: true },
        { id: '3', name: 'Hot Stone Massage', description: 'Heated stone therapy', duration: 75, base_price: 100, is_active: true },
        { id: '4', name: 'Facial Treatment', description: 'Rejuvenating facial', duration: 45, base_price: 70, is_active: true },
      ])
    } finally {
      setTreatmentsLoading(false)
    }
  }

  useEffect(() => {
    loadAddons()
    loadTreatments()
  }, [])

  // Reset form
  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: "",
      duration: "",
    })
  }

  // Handle create addon
  const handleCreateAddon = async () => {
    try {
      if (!formData.name || !formData.price) {
        toast({
          title: "Error",
          description: "Name and price are required",
          variant: "destructive",
        })
        return
      }

      console.log("🔍 [ADDON-MANAGER] Creating addon:", formData)

      const response = await fetch('/api/treatment-addons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          price: parseFloat(formData.price),
          duration: parseInt(formData.duration) || 0,
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success && data.addon) {
        const newAddons = [...localAddons, data.addon]
        setLocalAddons(newAddons)
        onAddonsChange(newAddons)
        setIsCreateDialogOpen(false)
        resetForm()
        
        toast({
          title: "Success",
          description: "Treatment add-on created successfully",
        })
      } else {
        throw new Error(data.error || "Failed to create addon")
      }
    } catch (error) {
      console.error("❌ [ADDON-MANAGER] Error creating addon:", error)
      toast({
        title: "Error",
        description: "Failed to create treatment add-on",
        variant: "destructive",
      })
    }
  }

  // Handle edit addon
  const handleEditAddon = async () => {
    if (!editingAddon) return

    try {
      console.log("🔍 [ADDON-MANAGER] Updating addon:", editingAddon.id, formData)

      const response = await fetch(`/api/treatment-addons/${editingAddon.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          price: parseFloat(formData.price),
          duration: parseInt(formData.duration) || 0,
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success && data.addon) {
        const updatedAddons = localAddons.map(addon => 
          addon.id === editingAddon.id ? data.addon : addon
        )
        setLocalAddons(updatedAddons)
        onAddonsChange(updatedAddons)
        setEditingAddon(null)
        resetForm()
        
        toast({
          title: "Success",
          description: "Treatment add-on updated successfully",
        })
      } else {
        throw new Error(data.error || "Failed to update addon")
      }
    } catch (error) {
      console.error("❌ [ADDON-MANAGER] Error updating addon:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment add-on",
        variant: "destructive",
      })
    }
  }

  // Handle delete addon
  const handleDeleteAddon = async (addonId: string) => {
    if (!confirm('Are you sure you want to delete this add-on?')) return

    try {
      console.log("🔍 [ADDON-MANAGER] Deleting addon:", addonId)

      const response = await fetch(`/api/treatment-addons/${addonId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success) {
        // Soft delete - mark as inactive
        const updatedAddons = localAddons.map(addon => 
          addon.id === addonId ? { ...addon, is_active: false } : addon
        )
        setLocalAddons(updatedAddons)
        onAddonsChange(updatedAddons)
        
        toast({
          title: "Success",
          description: "Treatment add-on deleted successfully",
        })
      } else {
        throw new Error(data.error || "Failed to delete addon")
      }
    } catch (error) {
      console.error("❌ [ADDON-MANAGER] Error deleting addon:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment add-on",
        variant: "destructive",
      })
    }
  }

  // Handle status toggle
  const handleStatusToggle = async (addon: TreatmentAddon) => {
    try {
      console.log("🔍 [ADDON-MANAGER] Toggling addon status:", addon.id, !addon.is_active)

      const response = await fetch(`/api/treatment-addons/${addon.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...addon,
          is_active: !addon.is_active,
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success && data.addon) {
        const updatedAddons = localAddons.map(a => 
          a.id === addon.id ? data.addon : a
        )
        setLocalAddons(updatedAddons)
        onAddonsChange(updatedAddons)
        
        toast({
          title: "Success",
          description: `Add-on ${data.addon.is_active ? 'activated' : 'deactivated'} successfully`,
        })
      } else {
        throw new Error(data.error || "Failed to update status")
      }
    } catch (error) {
      console.error("❌ [ADDON-MANAGER] Error updating status:", error)
      toast({
        title: "Error",
        description: "Failed to update add-on status",
        variant: "destructive",
      })
    }
  }

  // Open edit dialog with proper null checks
  const openEditDialog = (addon: TreatmentAddon) => {
    setEditingAddon(addon)
    setFormData({
      name: addon.name || "",
      description: addon.description || "",
      price: (addon.price !== undefined && addon.price !== null) ? addon.price.toString() : "",
      duration: (addon.duration !== undefined && addon.duration !== null) ? addon.duration.toString() : "0",
    })
  }

  // Open assignments dialog
  const openAssignmentsDialog = (addon: TreatmentAddon) => {
    setSelectedAddonForAssignment(addon)
    
    // Initialize treatment assignments state
    const assignments: typeof treatmentAssignments = {}
    treatments.forEach(treatment => {
      const existingAssignment = addon.assigned_treatments?.find(
        a => a.treatment_id === treatment.id
      )
      assignments[treatment.id] = {
        assigned: !!existingAssignment,
        custom_price: existingAssignment?.custom_price,
        is_available: existingAssignment?.is_available ?? true
      }
    })
    setTreatmentAssignments(assignments)
    setAssignmentsDialogOpen(true)
  }

  // Handle save assignments
  const handleSaveAssignments = async () => {
    if (!selectedAddonForAssignment) return

    try {
      console.log("🔍 [ADDON-MANAGER] Saving assignments:", treatmentAssignments)

      const assignments = Object.entries(treatmentAssignments)
        .filter(([_, assignment]) => assignment.assigned)
        .map(([treatmentId, assignment]) => ({
          treatment_id: treatmentId,
          custom_price: assignment.custom_price,
          is_available: assignment.is_available
        }))

      const response = await fetch(`/api/treatment-addons/${selectedAddonForAssignment.id}/assignments`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ assignments }),
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success) {
        // Refresh addons to get updated assignments
        await loadAddons()
        
        setAssignmentsDialogOpen(false)
        setSelectedAddonForAssignment(null)
        
        toast({
          title: "Success",
          description: "Treatment assignments updated successfully",
        })
      } else {
        throw new Error(data.error || "Failed to update assignments")
      }
    } catch (error) {
      console.error("❌ [ADDON-MANAGER] Error saving assignments:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment assignments",
        variant: "destructive",
      })
    }
  }

  // Calculate statistics
  const stats = {
    total: localAddons.length,
    active: localAddons.filter(a => a.is_active).length,
    inactive: localAddons.filter(a => !a.is_active).length,
    avgPrice: localAddons.length > 0 
      ? Math.round(localAddons.reduce((acc, a) => acc + (a.price || 0), 0) / localAddons.length)
      : 0,
    avgDuration: localAddons.length > 0
      ? Math.round(localAddons.reduce((acc, a) => acc + (a.duration || 0), 0) / localAddons.length)
      : 0,
    totalAssignments: localAddons.reduce((acc, a) => acc + (a.assigned_treatments?.length || 0), 0)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-6 w-48 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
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
        <AlertDescription>
          {error}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={loadAddons}
            className="ml-4"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Treatment Add-ons</h2>
          <p className="text-muted-foreground">Manage additional services and treatment assignments</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={loadAddons}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add New Add-on
          </Button>
        </div>
      </div>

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
            <CardTitle className="text-sm font-medium">Assignments</CardTitle>
            <Link className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.totalAssignments}</div>
            <p className="text-xs text-muted-foreground">
              Treatment assignments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Price</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">${stats.avgPrice}</div>
            <p className="text-xs text-muted-foreground">
              Average add-on price
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.avgDuration} min</div>
            <p className="text-xs text-muted-foreground">
              Average duration
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Add-ons Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Treatment Add-ons
          </CardTitle>
          <CardDescription>
            Manage additional services and their treatment assignments
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Assignments</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[70px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {localAddons.map((addon) => (
                <TableRow key={addon.id}>
                  <TableCell className="font-medium">{addon.name}</TableCell>
                  <TableCell className="max-w-xs">
                    <div className="truncate" title={addon.description}>
                      {addon.description || "No description"}
                    </div>
                  </TableCell>
                  <TableCell>${addon.price || 0}</TableCell>
                  <TableCell>
                    {(addon.duration || 0) > 0 ? `${addon.duration} min` : "No time added"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="flex items-center gap-1">
                        <Link className="h-3 w-3" />
                        {addon.assigned_treatments?.length || 0}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openAssignmentsDialog(addon)}
                        className="h-6 px-2 text-xs"
                      >
                        Manage
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={addon.is_active}
                        onCheckedChange={() => handleStatusToggle(addon)}
                        size="sm"
                      />
                      <Badge variant={addon.is_active ? "default" : "secondary"}>
                        {addon.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditDialog(addon)}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openAssignmentsDialog(addon)}>
                          <Link className="h-4 w-4 mr-2" />
                          Assignments
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleDeleteAddon(addon.id)}
                          className="text-red-600"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {localAddons.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No treatment add-ons found. Create your first add-on to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create Treatment Add-on</DialogTitle>
            <DialogDescription>
              Add a new service that can be included with treatments
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Aromatherapy Enhancement"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the add-on service..."
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="price">Price ($) *</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="25.00"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="duration">Duration (min)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="0"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  placeholder="15"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateAddon}>Create Add-on</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      {editingAddon && (
        <Dialog open={!!editingAddon} onOpenChange={(open) => !open && setEditingAddon(null)}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Edit Treatment Add-on</DialogTitle>
              <DialogDescription>
                Update the add-on service details
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Name *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Aromatherapy Enhancement"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the add-on service..."
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-price">Price ($) *</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="25.00"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-duration">Duration (min)</Label>
                  <Input
                    id="edit-duration"
                    type="number"
                    min="0"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder="15"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingAddon(null)}>
                Cancel
              </Button>
              <Button onClick={handleEditAddon}>Update Add-on</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Treatment Assignments Dialog */}
      <Dialog open={assignmentsDialogOpen} onOpenChange={setAssignmentsDialogOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link className="h-5 w-5" />
              Treatment Assignments
            </DialogTitle>
            <DialogDescription>
              Assign "{selectedAddonForAssignment?.name}" to specific treatments
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {treatmentsLoading ? (
              <div className="space-y-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-4 w-4" />
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {treatments.map((treatment) => (
                  <div key={treatment.id} className="border rounded-lg p-4">
                    <div className="flex items-start gap-4">
                      <Checkbox
                        checked={treatmentAssignments[treatment.id]?.assigned || false}
                        onCheckedChange={(checked) => {
                          setTreatmentAssignments(prev => ({
                            ...prev,
                            [treatment.id]: {
                              ...prev[treatment.id],
                              assigned: !!checked,
                              is_available: prev[treatment.id]?.is_available ?? true
                            }
                          }))
                        }}
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <h4 className="font-medium">{treatment.name}</h4>
                            <p className="text-sm text-muted-foreground">{treatment.description}</p>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {treatment.duration} min • ${treatment.base_price}
                          </div>
                        </div>
                        
                        {treatmentAssignments[treatment.id]?.assigned && (
                          <div className="grid grid-cols-2 gap-4 mt-3">
                            <div className="grid gap-2">
                              <Label htmlFor={`custom-price-${treatment.id}`} className="text-xs">
                                Custom Price ($)
                              </Label>
                              <Input
                                id={`custom-price-${treatment.id}`}
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder={`Default: ${selectedAddonForAssignment?.price || 0}`}
                                value={treatmentAssignments[treatment.id]?.custom_price || ''}
                                onChange={(e) => {
                                  setTreatmentAssignments(prev => ({
                                    ...prev,
                                    [treatment.id]: {
                                      ...prev[treatment.id],
                                      custom_price: e.target.value ? parseFloat(e.target.value) : undefined
                                    }
                                  }))
                                }}
                              />
                            </div>
                            <div className="flex items-center space-x-2 mt-6">
                              <Switch
                                checked={treatmentAssignments[treatment.id]?.is_available ?? true}
                                onCheckedChange={(checked) => {
                                  setTreatmentAssignments(prev => ({
                                    ...prev,
                                    [treatment.id]: {
                                      ...prev[treatment.id],
                                      is_available: checked
                                    }
                                  }))
                                }}
                              />
                              <Label className="text-xs">Available</Label>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignmentsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAssignments}>
              Save Assignments
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
