"use client"

import { useState } from "react"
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
import { Plus, Search, Edit, Trash2, DollarSign, Clock, AlertCircle, CheckCircle, Settings } from 'lucide-react'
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

export function TreatmentAddonManager({ addons, onAddonsChange }: TreatmentAddonManagerProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [showInactive, setShowInactive] = useState(false)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    base_price: "",
    duration: "",
    consent_required: false,
    consent_text: "",
  })

  // Filter addons
  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      addon.description.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = showInactive || addon.is_active

    return matchesSearch && matchesStatus
  })

  // Statistics
  const stats = {
    total: addons.length,
    active: addons.filter(a => a.is_active).length,
    inactive: addons.filter(a => !a.is_active).length,
    avgPrice: addons.length > 0 
      ? Math.round(addons.reduce((acc, a) => acc + a.base_price, 0) / addons.length)
      : 0,
    consentRequired: addons.filter(a => a.consent_required).length,
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      base_price: "",
      duration: "",
      consent_required: false,
      consent_text: "",
    })
  }

  const handleCreate = () => {
    setEditingAddon(null)
    resetForm()
    setIsCreateDialogOpen(true)
  }

  const handleEdit = (addon: TreatmentAddon) => {
    setEditingAddon(addon)
    setFormData({
      name: addon.name,
      description: addon.description,
      base_price: addon.base_price.toString(),
      duration: addon.duration.toString(),
      consent_required: addon.consent_required || false,
      consent_text: addon.consent_text || "",
    })
    setIsCreateDialogOpen(true)
  }

  const handleSubmit = () => {
    if (!formData.name.trim() || !formData.base_price) {
      toast({
        title: "Error",
        description: "Name and price are required",
        variant: "destructive",
      })
      return
    }

    const addonData = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      base_price: parseFloat(formData.base_price),
      duration: parseInt(formData.duration) || 0,
      consent_required: formData.consent_required,
      consent_text: formData.consent_required ? formData.consent_text.trim() : "",
    }

    if (editingAddon) {
      // Update existing addon
      const updatedAddons = addons.map(addon =>
        addon.id === editingAddon.id
          ? { ...addon, ...addonData, updated_at: new Date().toISOString() }
          : addon
      )
      onAddonsChange(updatedAddons)
      toast({
        title: "Success",
        description: "Add-on updated successfully",
      })
    } else {
      // Create new addon
      const newAddon: TreatmentAddon = {
        id: Date.now().toString(),
        ...addonData,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      onAddonsChange([...addons, newAddon])
      toast({
        title: "Success",
        description: "Add-on created successfully",
      })
    }

    setIsCreateDialogOpen(false)
    resetForm()
  }

  const handleDelete = (addonId: string) => {
    const updatedAddons = addons.map(addon =>
      addon.id === addonId
        ? { ...addon, is_active: false, updated_at: new Date().toISOString() }
        : addon
    )
    onAddonsChange(updatedAddons)
    toast({
      title: "Success",
      description: "Add-on deleted successfully",
    })
  }

  const toggleStatus = (addonId: string) => {
    const updatedAddons = addons.map(addon =>
      addon.id === addonId
        ? { ...addon, is_active: !addon.is_active, updated_at: new Date().toISOString() }
        : addon
    )
    onAddonsChange(updatedAddons)
    toast({
      title: "Success",
      description: "Add-on status updated",
    })
  }

  return (
    <div className="space-y-6">
      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Add-ons</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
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
            <CardTitle className="text-sm font-medium">Active Add-ons</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            <p className="text-xs text-muted-foreground">Available for booking</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.avgPrice}</div>
            <p className="text-xs text-muted-foreground">Average add-on price</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Consent Required</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.consentRequired}</div>
            <p className="text-xs text-muted-foreground">Require consent forms</p>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Add-on Management
          </CardTitle>
          <CardDescription>
            Manage treatment add-ons and enhancements
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search add-ons..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="show-inactive"
                  checked={showInactive}
                  onCheckedChange={setShowInactive}
                />
                <Label htmlFor="show-inactive">Show inactive</Label>
              </div>
            </div>
            <Button onClick={handleCreate}>
              <Plus className="h-4 w-4 mr-2" />
              Add New
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Add-ons Table */}
      <Card>
        <CardHeader>
          <CardTitle>Add-ons ({filteredAddons.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Consent</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAddons.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No add-ons found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAddons.map((addon) => (
                    <TableRow key={addon.id}>
                      <TableCell className="font-medium">{addon.name}</TableCell>
                      <TableCell className="max-w-xs truncate">{addon.description}</TableCell>
                      <TableCell>${addon.base_price}</TableCell>
                      <TableCell>
                        {addon.duration > 0 ? `${addon.duration} min` : "No time"}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={addon.is_active ? "default" : "secondary"}
                          className="cursor-pointer"
                          onClick={() => toggleStatus(addon.id)}
                        >
                          {addon.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {addon.consent_required ? (
                          <Badge variant="outline" className="text-orange-600 border-orange-600">
                            Required
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-gray-500">
                            None
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(addon)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(addon.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingAddon ? "Edit Add-on" : "Create New Add-on"}
            </DialogTitle>
            <DialogDescription>
              {editingAddon 
                ? "Update the add-on details below."
                : "Add a new treatment enhancement or add-on service."
              }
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
                  value={formData.base_price}
                  onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="0"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  placeholder="0"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                id="consent"
                checked={formData.consent_required}
                onCheckedChange={(checked) => 
                  setFormData({ ...formData, consent_required: checked })
                }
              />
              <Label htmlFor="consent">Requires consent form</Label>
            </div>
            
            {formData.consent_required && (
              <div className="grid gap-2">
                <Label htmlFor="consent-text">Consent Text</Label>
                <Textarea
                  id="consent-text"
                  value={formData.consent_text}
                  onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                  placeholder="Enter the consent text that clients must agree to..."
                  rows={3}
                />
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    This text will be shown to clients who book this add-on.
                  </AlertDescription>
                </Alert>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              {editingAddon ? "Update Add-on" : "Create Add-on"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
