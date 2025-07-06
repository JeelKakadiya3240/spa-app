"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/hooks/use-toast"
import { Plus, Edit2, Trash2, Clock, DollarSign, Search, CheckCircle, XCircle } from "lucide-react"
import { supabase } from "@/lib/supabase"

interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number
  treatment_id: string | null
  treatment_categories: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  treatment?: {
    id: string
    name: string
  }
  category?: {
    id: string
    name: string
    color: string
  }
}

interface TreatmentCategory {
  id: string
  name: string
  color: string
  description: string | null
}

interface Treatment {
  id: string
  name: string
}

export function TreatmentAddonManager() {
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedAddon, setSelectedAddon] = useState<TreatmentAddon | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    base_price: "",
    duration: "",
    treatment_id: "",
    treatment_categories: "",
    is_active: true,
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      await Promise.all([loadAddons(), loadCategories(), loadTreatments()])
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load addon data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const loadAddons = async () => {
    try {
      const { data, error } = await supabase
        .from("treatment_addons")
        .select(`
          *,
          treatment:treatments(id, name),
          category:treatment_categories(id, name, color)
        `)
        .order("name")

      if (error) throw error
      setAddons(data || [])
    } catch (error) {
      console.error("Error loading addons:", error)
    }
  }

  const loadCategories = async () => {
    try {
      const { data, error } = await supabase
        .from("treatment_categories")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error("Error loading categories:", error)
    }
  }

  const loadTreatments = async () => {
    try {
      const { data, error } = await supabase.from("treatments").select("id, name").eq("is_active", true).order("name")

      if (error) throw error
      setTreatments(data || [])
    } catch (error) {
      console.error("Error loading treatments:", error)
    }
  }

  const handleCreateAddon = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const addonData = {
        name: formData.name,
        description: formData.description || null,
        base_price: Number.parseFloat(formData.base_price),
        duration: Number.parseInt(formData.duration),
        treatment_id: formData.treatment_id || null,
        treatment_categories: formData.treatment_categories || null,
        is_active: formData.is_active,
      }

      const { error } = await supabase.from("treatment_addons").insert(addonData)

      if (error) throw error

      toast({
        title: "Success",
        description: "Treatment addon created successfully",
      })

      setIsCreateDialogOpen(false)
      resetForm()
      loadAddons()
    } catch (error) {
      console.error("Error creating addon:", error)
      toast({
        title: "Error",
        description: "Failed to create treatment addon",
        variant: "destructive",
      })
    }
  }

  const handleUpdateAddon = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedAddon) return

    try {
      const addonData = {
        name: formData.name,
        description: formData.description || null,
        base_price: Number.parseFloat(formData.base_price),
        duration: Number.parseInt(formData.duration),
        treatment_id: formData.treatment_id || null,
        treatment_categories: formData.treatment_categories || null,
        is_active: formData.is_active,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase.from("treatment_addons").update(addonData).eq("id", selectedAddon.id)

      if (error) throw error

      toast({
        title: "Success",
        description: "Treatment addon updated successfully",
      })

      setIsEditDialogOpen(false)
      setSelectedAddon(null)
      resetForm()
      loadAddons()
    } catch (error) {
      console.error("Error updating addon:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment addon",
        variant: "destructive",
      })
    }
  }

  const handleDeleteAddon = async (addon: TreatmentAddon) => {
    if (!confirm(`Are you sure you want to delete "${addon.name}"?`)) {
      return
    }

    try {
      const { error } = await supabase.from("treatment_addons").delete().eq("id", addon.id)

      if (error) throw error

      toast({
        title: "Success",
        description: "Treatment addon deleted successfully",
      })

      loadAddons()
    } catch (error) {
      console.error("Error deleting addon:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment addon",
        variant: "destructive",
      })
    }
  }

  const handleToggleStatus = async (addon: TreatmentAddon) => {
    try {
      const { error } = await supabase
        .from("treatment_addons")
        .update({
          is_active: !addon.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq("id", addon.id)

      if (error) throw error

      toast({
        title: "Success",
        description: `Addon ${!addon.is_active ? "activated" : "deactivated"} successfully`,
      })

      loadAddons()
    } catch (error) {
      console.error("Error toggling addon status:", error)
      toast({
        title: "Error",
        description: "Failed to update addon status",
        variant: "destructive",
      })
    }
  }

  const openEditDialog = (addon: TreatmentAddon) => {
    setSelectedAddon(addon)
    setFormData({
      name: addon.name,
      description: addon.description || "",
      base_price: addon.base_price.toString(),
      duration: addon.duration.toString(),
      treatment_id: addon.treatment_id || "",
      treatment_categories: addon.treatment_categories || "",
      is_active: addon.is_active,
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      base_price: "",
      duration: "",
      treatment_id: "",
      treatment_categories: "",
      is_active: true,
    })
  }

  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      addon.description?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = categoryFilter === "all" || addon.treatment_categories === categoryFilter

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && addon.is_active) ||
      (statusFilter === "inactive" && !addon.is_active)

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
          <h3 className="text-lg font-semibold">Treatment Add-ons ({addons.length})</h3>
          <p className="text-sm text-muted-foreground">Manage additional services that can be added to treatments</p>
        </div>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Addon
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create Treatment Add-on</DialogTitle>
              <DialogDescription>Add a new service that can be included with treatments.</DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateAddon} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Hot Stone Add-on"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="base_price">Price *</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="base_price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.base_price}
                      onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
                      placeholder="25.00"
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
                  placeholder="Enhance your treatment with heated stones..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="duration"
                      type="number"
                      min="0"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      placeholder="15"
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="treatment_categories">Category</Label>
                  <Select
                    value={formData.treatment_categories}
                    onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No category</SelectItem>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                            {category.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="treatment_id">Associated Treatment (Optional)</Label>
                  <Select
                    value={formData.treatment_id}
                    onValueChange={(value) => setFormData({ ...formData, treatment_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select treatment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No specific treatment</SelectItem>
                      {treatments.map((treatment) => (
                        <SelectItem key={treatment.id} value={treatment.id}>
                          {treatment.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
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
                <Button type="submit">Create Add-on</Button>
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
            placeholder="Search add-ons..."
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
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                  {category.name}
                </div>
              </SelectItem>
            ))}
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

      {/* Add-ons Table */}
      {filteredAddons.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Plus className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No add-ons found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm || categoryFilter !== "all" || statusFilter !== "all"
                ? "Try adjusting your search or filters."
                : "Create your first treatment add-on to get started."}
            </p>
            {!searchTerm && categoryFilter === "all" && statusFilter === "all" && (
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Add-on
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Associated Treatment</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Duration</TableHead>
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
                      {addon.description && (
                        <div className="text-sm text-muted-foreground line-clamp-1">{addon.description}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {addon.category ? (
                      <Badge
                        variant="outline"
                        style={{
                          backgroundColor: `${addon.category.color}20`,
                          borderColor: addon.category.color,
                          color: addon.category.color,
                        }}
                      >
                        {addon.category.name}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">No category</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {addon.treatment ? (
                      <Badge variant="secondary">{addon.treatment.name}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">General</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      {addon.base_price.toFixed(2)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {addon.duration} min
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {addon.is_active ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-600" />
                      )}
                      <span className={addon.is_active ? "text-green-600" : "text-red-600"}>
                        {addon.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleToggleStatus(addon)}>
                        {addon.is_active ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => openEditDialog(addon)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteAddon(addon)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Treatment Add-on</DialogTitle>
            <DialogDescription>Update the add-on details.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateAddon} className="space-y-4">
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
                <Label htmlFor="edit-base_price">Price *</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="edit-base_price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.base_price}
                    onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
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
                <Label htmlFor="edit-duration">Duration (minutes)</Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="edit-duration"
                    type="number"
                    min="0"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-treatment_categories">Category</Label>
                <Select
                  value={formData.treatment_categories}
                  onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No category</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                          {category.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-treatment_id">Associated Treatment (Optional)</Label>
                <Select
                  value={formData.treatment_id}
                  onValueChange={(value) => setFormData({ ...formData, treatment_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select treatment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No specific treatment</SelectItem>
                    {treatments.map((treatment) => (
                      <SelectItem key={treatment.id} value={treatment.id}>
                        {treatment.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
                  setSelectedAddon(null)
                  resetForm()
                }}
              >
                Cancel
              </Button>
              <Button type="submit">Update Add-on</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
