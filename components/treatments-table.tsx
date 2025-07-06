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
import { Plus, Edit2, Trash2, Clock, DollarSign, Search, CheckCircle, XCircle, Link } from "lucide-react"
import { supabase } from "@/lib/supabase"

interface Treatment {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number
  treatment_categories: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
  }
  addons?: TreatmentAddon[]
}

interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number
}

interface TreatmentCategory {
  id: string
  name: string
  color: string
  description: string | null
}

export function TreatmentsTable() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    base_price: "",
    duration: "",
    treatment_categories: "",
    is_active: true,
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      await Promise.all([loadTreatments(), loadCategories()])
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load treatment data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const loadTreatments = async () => {
    try {
      const { data, error } = await supabase
        .from("treatments")
        .select(`
          *,
          category:treatment_categories(id, name, color),
          addons:treatment_addons(id, name, description, base_price, duration)
        `)
        .order("name")

      if (error) throw error
      setTreatments(data || [])
    } catch (error) {
      console.error("Error loading treatments:", error)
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

  const handleCreateTreatment = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const treatmentData = {
        name: formData.name,
        description: formData.description || null,
        base_price: Number.parseFloat(formData.base_price),
        duration: Number.parseInt(formData.duration),
        treatment_categories: formData.treatment_categories || null,
        is_active: formData.is_active,
      }

      const { error } = await supabase.from("treatments").insert(treatmentData)

      if (error) throw error

      toast({
        title: "Success",
        description: "Treatment created successfully",
      })

      setIsCreateDialogOpen(false)
      resetForm()
      loadTreatments()
    } catch (error) {
      console.error("Error creating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to create treatment",
        variant: "destructive",
      })
    }
  }

  const handleUpdateTreatment = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedTreatment) return

    try {
      const treatmentData = {
        name: formData.name,
        description: formData.description || null,
        base_price: Number.parseFloat(formData.base_price),
        duration: Number.parseInt(formData.duration),
        treatment_categories: formData.treatment_categories || null,
        is_active: formData.is_active,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase.from("treatments").update(treatmentData).eq("id", selectedTreatment.id)

      if (error) throw error

      toast({
        title: "Success",
        description: "Treatment updated successfully",
      })

      setIsEditDialogOpen(false)
      setSelectedTreatment(null)
      resetForm()
      loadTreatments()
    } catch (error) {
      console.error("Error updating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment",
        variant: "destructive",
      })
    }
  }

  const handleDeleteTreatment = async (treatment: Treatment) => {
    if (!confirm(`Are you sure you want to delete "${treatment.name}"?`)) {
      return
    }

    try {
      const { error } = await supabase.from("treatments").delete().eq("id", treatment.id)

      if (error) throw error

      toast({
        title: "Success",
        description: "Treatment deleted successfully",
      })

      loadTreatments()
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment",
        variant: "destructive",
      })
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

      toast({
        title: "Success",
        description: `Treatment ${!treatment.is_active ? "activated" : "deactivated"} successfully`,
      })

      loadTreatments()
    } catch (error) {
      console.error("Error toggling treatment status:", error)
      toast({
        title: "Error",
        description: "Failed to update treatment status",
        variant: "destructive",
      })
    }
  }

  const openEditDialog = (treatment: Treatment) => {
    setSelectedTreatment(treatment)
    setFormData({
      name: treatment.name,
      description: treatment.description || "",
      base_price: treatment.base_price.toString(),
      duration: treatment.duration.toString(),
      treatment_categories: treatment.treatment_categories || "",
      is_active: treatment.is_active,
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      base_price: "",
      duration: "",
      treatment_categories: "",
      is_active: true,
    })
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = categoryFilter === "all" || treatment.treatment_categories === categoryFilter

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
          <DialogContent className="sm:max-w-[600px]">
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

      {/* Treatments Table */}
      {filteredTreatments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Plus className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No treatments found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm || categoryFilter !== "all" || statusFilter !== "all"
                ? "Try adjusting your search or filters."
                : "Create your first treatment to get started."}
            </p>
            {!searchTerm && categoryFilter === "all" && statusFilter === "all" && (
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Treatment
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
                <TableHead>Price</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Add-ons</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTreatments.map((treatment) => (
                <TableRow key={treatment.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{treatment.name}</div>
                      {treatment.description && (
                        <div className="text-sm text-muted-foreground line-clamp-1">{treatment.description}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {treatment.category ? (
                      <Badge
                        variant="outline"
                        style={{
                          backgroundColor: `${treatment.category.color}20`,
                          borderColor: treatment.category.color,
                          color: treatment.category.color,
                        }}
                      >
                        {treatment.category.name}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">No category</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      {treatment.base_price.toFixed(2)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {treatment.duration} min
                    </div>
                  </TableCell>
                  <TableCell>
                    {treatment.addons && treatment.addons.length > 0 ? (
                      <div className="flex items-center gap-1">
                        <Link className="h-3 w-3" />
                        <span className="text-sm">
                          {treatment.addons.length} addon{treatment.addons.length !== 1 ? "s" : ""}
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-sm">No addons</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {treatment.is_active ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-600" />
                      )}
                      <span className={treatment.is_active ? "text-green-600" : "text-red-600"}>
                        {treatment.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleToggleStatus(treatment)}>
                        {treatment.is_active ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => openEditDialog(treatment)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteTreatment(treatment)}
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
    </div>
  )
}
