"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Edit, Trash2, Package, DollarSign, Clock } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface TreatmentAddon {
  id: string
  name: string
  description: string
  price: number
  duration: number
  category: string
  is_active: boolean
}

interface TreatmentAddonManagerProps {
  addons?: TreatmentAddon[]
  onAddonsChange?: (addons: TreatmentAddon[]) => void
}

export function TreatmentAddonManager({ addons = [], onAddonsChange }: TreatmentAddonManagerProps) {
  const [localAddons, setLocalAddons] = useState<TreatmentAddon[]>(
    addons.length > 0
      ? addons
      : [
          {
            id: "1",
            name: "Aromatherapy Enhancement",
            description: "Add essential oils to any treatment",
            price: 25,
            duration: 0,
            category: "Enhancement",
            is_active: true,
          },
          {
            id: "2",
            name: "Hot Towel Service",
            description: "Warm towel treatment for ultimate relaxation",
            price: 15,
            duration: 5,
            category: "Enhancement",
            is_active: true,
          },
          {
            id: "3",
            name: "Scalp Massage Add-on",
            description: "Relaxing scalp massage addition",
            price: 30,
            duration: 15,
            category: "Massage",
            is_active: true,
          },
          {
            id: "4",
            name: "Paraffin Hand Treatment",
            description: "Moisturizing paraffin treatment for hands",
            price: 20,
            duration: 10,
            category: "Enhancement",
            is_active: false,
          },
        ],
  )

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: 0,
    duration: 0,
    category: "",
    is_active: true,
  })

  const categories = ["Enhancement", "Massage", "Skincare", "Wellness", "Aromatherapy"]

  const handleCreateAddon = () => {
    setEditingAddon(null)
    setFormData({
      name: "",
      description: "",
      price: 0,
      duration: 0,
      category: "",
      is_active: true,
    })
    setIsCreateDialogOpen(true)
  }

  const handleEditAddon = (addon: TreatmentAddon) => {
    setEditingAddon(addon)
    setFormData({
      name: addon.name,
      description: addon.description,
      price: addon.price,
      duration: addon.duration,
      category: addon.category,
      is_active: addon.is_active,
    })
    setIsCreateDialogOpen(true)
  }

  const handleSubmitAddon = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Add-on name is required",
        variant: "destructive",
      })
      return
    }

    if (formData.price < 0) {
      toast({
        title: "Validation Error",
        description: "Price cannot be negative",
        variant: "destructive",
      })
      return
    }

    if (formData.duration < 0) {
      toast({
        title: "Validation Error",
        description: "Duration cannot be negative",
        variant: "destructive",
      })
      return
    }

    const newAddon: TreatmentAddon = {
      id: editingAddon ? editingAddon.id : Date.now().toString(),
      name: formData.name.trim(),
      description: formData.description.trim(),
      price: formData.price,
      duration: formData.duration,
      category: formData.category || "Enhancement",
      is_active: formData.is_active,
    }

    let updatedAddons: TreatmentAddon[]
    if (editingAddon) {
      updatedAddons = localAddons.map((addon) => (addon.id === editingAddon.id ? newAddon : addon))
    } else {
      updatedAddons = [...localAddons, newAddon]
    }

    setLocalAddons(updatedAddons)
    onAddonsChange?.(updatedAddons)
    setIsCreateDialogOpen(false)
    setEditingAddon(null)

    toast({
      title: "Success",
      description: `Add-on ${editingAddon ? "updated" : "created"} successfully`,
    })
  }

  const handleDeleteAddon = (addonId: string) => {
    if (confirm("Are you sure you want to delete this add-on?")) {
      const updatedAddons = localAddons.filter((addon) => addon.id !== addonId)
      setLocalAddons(updatedAddons)
      onAddonsChange?.(updatedAddons)

      toast({
        title: "Success",
        description: "Add-on deleted successfully",
      })
    }
  }

  const handleToggleActive = (addonId: string) => {
    const updatedAddons = localAddons.map((addon) =>
      addon.id === addonId ? { ...addon, is_active: !addon.is_active } : addon,
    )
    setLocalAddons(updatedAddons)
    onAddonsChange?.(updatedAddons)
  }

  const activeAddons = localAddons.filter((addon) => addon.is_active)
  const inactiveAddons = localAddons.filter((addon) => !addon.is_active)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Treatment Add-ons</h3>
          <p className="text-sm text-muted-foreground">Manage additional services that can be added to treatments</p>
        </div>
        <Button onClick={handleCreateAddon}>
          <Plus className="h-4 w-4 mr-2" />
          Add Add-on
        </Button>
      </div>

      {/* Statistics */}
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
              <Package className="h-8 w-8 text-green-600" />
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
                    ? Math.round(activeAddons.reduce((sum, a) => sum + a.price, 0) / activeAddons.length)
                    : 0}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add-ons Table */}
      <Card>
        <CardHeader>
          <CardTitle>Add-ons ({localAddons.length})</CardTitle>
          <CardDescription>Manage your treatment add-ons and enhancements</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {localAddons.map((addon) => (
                  <TableRow key={addon.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{addon.name}</div>
                        <div className="text-sm text-muted-foreground">{addon.description}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{addon.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <DollarSign className="h-4 w-4 mr-1 text-muted-foreground" />
                        {addon.price}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1 text-muted-foreground" />
                        {addon.duration} min
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={addon.is_active}
                          onCheckedChange={() => handleToggleActive(addon.id)}
                          size="sm"
                        />
                        <Badge variant={addon.is_active ? "default" : "secondary"}>
                          {addon.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEditAddon(addon)}>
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

          {localAddons.length === 0 && (
            <div className="text-center py-8">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No add-ons found</h3>
              <p className="text-muted-foreground mb-4">Get started by creating your first treatment add-on</p>
              <Button onClick={handleCreateAddon}>
                <Plus className="h-4 w-4 mr-2" />
                Add Add-on
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingAddon ? "Edit Add-on" : "Create New Add-on"}</DialogTitle>
            <DialogDescription>
              {editingAddon ? "Update add-on details" : "Add a new treatment enhancement"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="addon-name">Name *</Label>
              <Input
                id="addon-name"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Aromatherapy Enhancement"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="addon-description">Description</Label>
              <Textarea
                id="addon-description"
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Describe the add-on service..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="addon-price">Price ($) *</Label>
                <Input
                  id="addon-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData((prev) => ({ ...prev, price: Number.parseFloat(e.target.value) || 0 }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="addon-duration">Duration (min)</Label>
                <Input
                  id="addon-duration"
                  type="number"
                  min="0"
                  value={formData.duration}
                  onChange={(e) => setFormData((prev) => ({ ...prev, duration: Number.parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="addon-category">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, category: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="addon-active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_active: checked }))}
              />
              <Label htmlFor="addon-active">Active</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmitAddon}>{editingAddon ? "Update Add-on" : "Create Add-on"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
