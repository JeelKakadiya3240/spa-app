"use client"

import { useState, useEffect } from "react"
import { Plus, Search, Edit, Trash2, Tag, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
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
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import {
  getCategoriesWithStats,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryUsage,
  searchCategories,
  CATEGORY_COLORS,
  getRandomCategoryColor,
  validateCategoryData,
  type TreatmentCategory,
} from "@/lib/categories"

interface CategoryWithStats extends TreatmentCategory {
  treatment_count: number
  addon_count: number
  total_usage: number
}

interface CategoryFormData {
  name: string
  description: string
  color: string
  icon: string
}

export function CategoryManagement() {
  const [categories, setCategories] = useState<CategoryWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<TreatmentCategory | null>(null)
  const [formData, setFormData] = useState<CategoryFormData>({
    name: "",
    description: "",
    color: CATEGORY_COLORS[0],
    icon: "",
  })
  const [formErrors, setFormErrors] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const categoriesData = await getCategoriesWithStats()
      setCategories(categoriesData)
    } catch (error) {
      console.error("Error loading categories:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (query: string) => {
    setSearchQuery(query)
    if (query.trim() === "") {
      loadData()
      return
    }

    try {
      const results = await searchCategories(query)
      // Convert to CategoryWithStats format
      const resultsWithStats = await Promise.all(
        results.map(async (category) => {
          const usage = await getCategoryUsage(category.id)
          return {
            ...category,
            treatment_count: usage.treatmentCount,
            addon_count: usage.addonCount,
            total_usage: usage.totalUsage,
          }
        }),
      )
      setCategories(resultsWithStats)
    } catch (error) {
      console.error("Error searching categories:", error)
    }
  }

  const resetForm = async () => {
    const randomColor = await getRandomCategoryColor()
    setFormData({
      name: "",
      description: "",
      color: randomColor,
      icon: "",
    })
    setFormErrors([])
  }

  const handleCreate = async () => {
    await resetForm()
    setIsCreateDialogOpen(true)
  }

  const handleEdit = (category: TreatmentCategory) => {
    setSelectedCategory(category)
    setFormData({
      name: category.name,
      description: category.description || "",
      color: category.color,
      icon: category.icon || "",
    })
    setFormErrors([])
    setIsEditDialogOpen(true)
  }

  const handleDelete = async (category: TreatmentCategory) => {
    setSelectedCategory(category)

    // Check if category is in use
    try {
      const usage = await getCategoryUsage(category.id)
      if (usage.totalUsage > 0) {
        setFormErrors([
          `Cannot delete category "${category.name}" because it is currently used by ${usage.treatmentCount} treatments and ${usage.addonCount} add-ons.`,
        ])
      }
    } catch (error) {
      console.error("Error checking category usage:", error)
    }

    setIsDeleteDialogOpen(true)
  }

  const submitForm = async () => {
    const errors = await validateCategoryData(formData)
    if (errors.length > 0) {
      setFormErrors(errors)
      return
    }

    setSubmitting(true)
    setFormErrors([])

    try {
      if (selectedCategory) {
        // Update existing category
        await updateCategory(selectedCategory.id, {
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          color: formData.color,
          icon: formData.icon.trim() || undefined,
        })
        setIsEditDialogOpen(false)
      } else {
        // Create new category
        await createCategory({
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          color: formData.color,
          icon: formData.icon.trim() || undefined,
          is_active: true,
        })
        setIsCreateDialogOpen(false)
      }

      await loadData()
      await resetForm()
      setSelectedCategory(null)
    } catch (error) {
      console.error("Error saving category:", error)
      setFormErrors(["Failed to save category. Please try again."])
    } finally {
      setSubmitting(false)
    }
  }

  const confirmDelete = async () => {
    if (!selectedCategory) return

    setSubmitting(true)
    try {
      await deleteCategory(selectedCategory.id)
      setIsDeleteDialogOpen(false)
      setSelectedCategory(null)
      await loadData()
    } catch (error) {
      console.error("Error deleting category:", error)
      setFormErrors(["Failed to delete category. Please try again."])
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <Skeleton className="h-10 w-full max-w-sm" />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-center">
                  <Skeleton className="h-6 w-16" />
                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-8" />
                    <Skeleton className="h-8 w-8" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Treatment Categories</h1>
          <p className="text-muted-foreground">Manage treatment and add-on categories for better organization</p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Add Category
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder="Search categories..."
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((category) => (
          <Card key={category.id} className="relative">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: category.color }} />
                  <CardTitle className="text-lg">{category.name}</CardTitle>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => handleEdit(category)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(category)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {category.description && <CardDescription>{category.description}</CardDescription>}
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center">
                <div className="flex gap-2">
                  <Badge variant="secondary">{category.treatment_count} treatments</Badge>
                  <Badge variant="secondary">{category.addon_count} add-ons</Badge>
                </div>
                {!category.is_active && <Badge variant="destructive">Inactive</Badge>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {categories.length === 0 && !loading && (
        <div className="text-center py-12">
          <Tag className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No categories found</h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery ? "No categories match your search." : "Get started by creating your first category."}
          </p>
          {!searchQuery && (
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          )}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog
        open={isCreateDialogOpen || isEditDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsCreateDialogOpen(false)
            setIsEditDialogOpen(false)
            setSelectedCategory(null)
            resetForm()
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedCategory ? "Edit Category" : "Create Category"}</DialogTitle>
            <DialogDescription>
              {selectedCategory
                ? "Update the category details below."
                : "Add a new category to organize your treatments and add-ons."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {formErrors.length > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <ul className="list-disc list-inside">
                    {formErrors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter category name"
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter category description (optional)"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="color">Color *</Label>
              <div className="flex gap-2 mt-2">
                {CATEGORY_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full border-2 ${
                      formData.color === color ? "border-foreground" : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setFormData({ ...formData, color })}
                  />
                ))}
              </div>
              <Input
                id="color"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                placeholder="#000000"
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="icon">Icon (optional)</Label>
              <Input
                id="icon"
                value={formData.icon}
                onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                placeholder="Enter icon name or emoji"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsCreateDialogOpen(false)
                setIsEditDialogOpen(false)
                setSelectedCategory(null)
                resetForm()
              }}
            >
              Cancel
            </Button>
            <Button onClick={submitForm} disabled={submitting}>
              {submitting ? "Saving..." : selectedCategory ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsDeleteDialogOpen(false)
            setSelectedCategory(null)
            setFormErrors([])
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedCategory?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {formErrors.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <ul className="list-disc list-inside">
                  {formErrors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsDeleteDialogOpen(false)
                setSelectedCategory(null)
                setFormErrors([])
              }}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={submitting || formErrors.length > 0}>
              {submitting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default CategoryManagement
