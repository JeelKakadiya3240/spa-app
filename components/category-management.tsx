"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Edit, Trash2, Tag, Loader2, AlertTriangle, Info } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import {
  type TreatmentCategory,
  type CategoryDeletionImpact,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryDeletionImpact,
  getCategoriesForReassignment,
  reassignTreatmentsToCategory,
  CATEGORY_COLORS,
  getRandomCategoryColor,
  validateCategoryData,
} from "@/lib/categories"

interface CategoryFormData {
  name: string
  description: string
  color: string
  icon: string
}

export function CategoryManagement() {
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isReassignDialogOpen, setIsReassignDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<TreatmentCategory | null>(null)
  const [deletingCategory, setDeletingCategory] = useState<TreatmentCategory | null>(null)
  const [deletionImpact, setDeletionImpact] = useState<CategoryDeletionImpact | null>(null)
  const [reassignmentCategories, setReassignmentCategories] = useState<TreatmentCategory[]>([])
  const [selectedReassignCategory, setSelectedReassignCategory] = useState<string>("")
  const [formData, setFormData] = useState<CategoryFormData>({
    name: "",
    description: "",
    color: CATEGORY_COLORS[0],
    icon: "",
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)

  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    try {
      setLoading(true)
      setError(null)
      console.log("Loading categories...")

      const data = await getCategories(true) // Include usage stats
      console.log("Categories loaded:", data)

      setCategories(data || [])
    } catch (error) {
      console.error("Error loading categories:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to load categories"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCategory = async () => {
    try {
      setSubmitting(true)

      const errors = await validateCategoryData(formData)
      if (errors.length > 0) {
        toast({
          title: "Validation Error",
          description: errors.join(", "),
          variant: "destructive",
        })
        return
      }

      await createCategory({
        name: formData.name,
        description: formData.description,
        color: formData.color,
        icon: formData.icon,
        is_active: true,
      })

      toast({
        title: "Success",
        description: "Category created successfully",
      })

      setIsCreateDialogOpen(false)
      resetForm()
      loadCategories()
    } catch (error) {
      console.error("Error creating category:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to create category"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditCategory = async () => {
    if (!editingCategory) return

    try {
      setSubmitting(true)

      const errors = await validateCategoryData(formData, editingCategory.id)
      if (errors.length > 0) {
        toast({
          title: "Validation Error",
          description: errors.join(", "),
          variant: "destructive",
        })
        return
      }

      await updateCategory(editingCategory.id, {
        name: formData.name,
        description: formData.description,
        color: formData.color,
        icon: formData.icon,
      })

      toast({
        title: "Success",
        description: "Category updated successfully",
      })

      setIsEditDialogOpen(false)
      setEditingCategory(null)
      resetForm()
      loadCategories()
    } catch (error) {
      console.error("Error updating category:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to update category"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteClick = async (category: TreatmentCategory) => {
    try {
      setAnalyzing(true)
      setDeletingCategory(category)

      console.log("Analyzing deletion impact for category:", category.name)
      const impact = await getCategoryDeletionImpact(category.id)
      setDeletionImpact(impact)

      if (impact.canDelete) {
        setIsDeleteDialogOpen(true)
      } else {
        // Show reassignment dialog if treatments need to be reassigned
        const availableCategories = await getCategoriesForReassignment(category.id)
        setReassignmentCategories(availableCategories)
        setIsReassignDialogOpen(true)
      }
    } catch (error) {
      console.error("Error analyzing deletion impact:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to analyze deletion impact"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setAnalyzing(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingCategory || !deletionImpact) return

    try {
      setSubmitting(true)

      await deleteCategory(deletingCategory.id)

      toast({
        title: "Success",
        description: `Category "${deletingCategory.name}" deleted successfully`,
      })

      setIsDeleteDialogOpen(false)
      setDeletingCategory(null)
      setDeletionImpact(null)
      loadCategories()
    } catch (error) {
      console.error("Error deleting category:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to delete category"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleReassignAndDelete = async () => {
    if (!deletingCategory || !deletionImpact || !selectedReassignCategory) return

    try {
      setSubmitting(true)

      // First reassign all treatments to the new category
      const treatmentIds = deletionImpact.affectedTreatments.map((t) => t.id)
      await reassignTreatmentsToCategory(treatmentIds, selectedReassignCategory)

      // Then delete the category
      await deleteCategory(deletingCategory.id)

      const newCategoryName =
        reassignmentCategories.find((c) => c.id === selectedReassignCategory)?.name || "selected category"

      toast({
        title: "Success",
        description: `${treatmentIds.length} treatment(s) reassigned to "${newCategoryName}" and category "${deletingCategory.name}" deleted successfully`,
      })

      setIsReassignDialogOpen(false)
      setDeletingCategory(null)
      setDeletionImpact(null)
      setSelectedReassignCategory("")
      loadCategories()
    } catch (error) {
      console.error("Error reassigning and deleting category:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to reassign treatments and delete category"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const openEditDialog = (category: TreatmentCategory) => {
    setEditingCategory(category)
    setFormData({
      name: category.name,
      description: category.description || "",
      color: category.color,
      icon: category.icon || "",
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      color: CATEGORY_COLORS[0],
      icon: "",
    })
  }

  const handleCreateDialogOpen = () => {
    const randomColor = getRandomCategoryColor()
    setFormData({
      name: "",
      description: "",
      color: randomColor,
      icon: "",
    })
    setIsCreateDialogOpen(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading categories...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <Tag className="h-12 w-12 mx-auto mb-2" />
            <h3 className="text-lg font-semibold">Error Loading Categories</h3>
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
          <Button onClick={loadCategories} variant="outline">
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Treatment Categories</h2>
          <p className="text-muted-foreground">Organize your treatments with categories</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreateDialogOpen}>
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create New Category</DialogTitle>
              <DialogDescription>Add a new category to organize your treatments.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Category name"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Category description (optional)"
                  rows={3}
                />
              </div>
              <div className="grid gap-2">
                <Label>Color</Label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`w-8 h-8 rounded-full border-2 ${
                        formData.color === color ? "border-foreground" : "border-muted"
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setFormData({ ...formData, color })}
                    />
                  ))}
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="icon">Icon (optional)</Label>
                <Input
                  id="icon"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  placeholder="Icon name or emoji"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateCategory} disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Category"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Card key={category.id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: category.color }} />
                  <CardTitle className="text-lg">{category.name}</CardTitle>
                  {category.icon && <span className="text-lg">{category.icon}</span>}
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEditDialog(category)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDeleteClick(category)} disabled={analyzing}>
                    {analyzing && deletingCategory?.id === category.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {category.description && <CardDescription className="mb-3">{category.description}</CardDescription>}
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={category.is_active ? "default" : "secondary"}>
                  {category.is_active ? "Active" : "Inactive"}
                </Badge>
                {category.treatment_count !== undefined && (
                  <Badge variant="outline">{category.treatment_count} treatments</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {categories.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Tag className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No categories yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Create your first category to start organizing your treatments.
            </p>
            <Button onClick={handleCreateDialogOpen}>
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Category</DialogTitle>
            <DialogDescription>Update the category information.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Category name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Category description (optional)"
                rows={3}
              />
            </div>
            <div className="grid gap-2">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full border-2 ${
                      formData.color === color ? "border-foreground" : "border-muted"
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setFormData({ ...formData, color })}
                  />
                ))}
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-icon">Icon (optional)</Label>
              <Input
                id="edit-icon"
                value={formData.icon}
                onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                placeholder="Icon name or emoji"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditCategory} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Category"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Simple Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Info className="h-5 w-5 text-green-600" />
              Delete Category
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>Are you sure you want to delete "{deletingCategory?.name}"?</p>
              <p className="text-green-600 font-medium">
                ✓ Safe to delete: No treatments are assigned to this category
              </p>
              <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={submitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Category"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reassignment Dialog */}
      <Dialog open={isReassignDialogOpen} onOpenChange={setIsReassignDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Cannot Delete Category
            </DialogTitle>
            <DialogDescription>
              This category has treatments assigned to it. You must reassign them first.
            </DialogDescription>
          </DialogHeader>

          {deletionImpact && (
            <div className="space-y-4">
              {/* Impact Summary */}
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <h4 className="font-semibold text-amber-800 mb-2">Deletion Impact</h4>
                <div className="space-y-1 text-sm text-amber-700">
                  <p>• {deletionImpact.totalTreatments} treatment(s) assigned to this category</p>
                  <p>
                    • {deletionImpact.activeTreatments} active, {deletionImpact.inactiveTreatments} inactive
                  </p>
                  {deletionImpact.visitHistory.totalVisits > 0 && (
                    <p>
                      • {deletionImpact.visitHistory.totalVisits} client visit(s) in history reference these treatments
                    </p>
                  )}
                </div>
              </div>

              {/* Affected Treatments */}
              <div>
                <h4 className="font-semibold mb-2">Affected Treatments</h4>
                <div className="max-h-32 overflow-y-auto border rounded-lg">
                  {deletionImpact.affectedTreatments.map((treatment) => (
                    <div key={treatment.id} className="flex items-center justify-between p-2 border-b last:border-b-0">
                      <span className="text-sm">{treatment.name}</span>
                      <Badge variant={treatment.is_active ? "default" : "secondary"}>
                        {treatment.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reassignment Selection */}
              <div>
                <Label htmlFor="reassign-category">Reassign treatments to:</Label>
                <Select value={selectedReassignCategory} onValueChange={setSelectedReassignCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {reassignmentCategories.map((category) => (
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

              {/* Historical Data Notice */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-700">
                  <Info className="h-4 w-4 inline mr-1" />
                  Historical client visit data will be preserved regardless of category changes.
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReassignDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleReassignAndDelete}
              disabled={!selectedReassignCategory || submitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                "Reassign & Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
