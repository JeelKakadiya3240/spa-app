"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertCircle, Plus, Edit, Trash2, DollarSign, Clock } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  getAllTreatments,
  getAllTreatmentAddons,
  createTreatment,
  createTreatmentAddon,
  updateTreatment,
  updateTreatmentAddon,
  deleteTreatment,
  deleteTreatmentAddon,
  getTreatmentCategories,
  getAddonCategories,
  getTreatmentStats,
} from "@/lib/treatments"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  category: string
  is_active: boolean
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  category: string
  is_active: boolean
}

interface TreatmentFormData {
  name: string
  description: string
  base_price: number
  duration: number
  category: string
}

interface AddonFormData {
  name: string
  description: string
  base_price: number
  category: string
}

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [treatmentCategories, setTreatmentCategories] = useState<string[]>([])
  const [addonCategories, setAddonCategories] = useState<string[]>([])
  const [stats, setStats] = useState({ totalTreatments: 0, totalAddons: 0, totalItems: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [treatmentDialogOpen, setTreatmentDialogOpen] = useState(false)
  const [addonDialogOpen, setAddonDialogOpen] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const [treatmentForm, setTreatmentForm] = useState<TreatmentFormData>({
    name: "",
    description: "",
    base_price: 0,
    duration: 60,
    category: "",
  })
  const [addonForm, setAddonForm] = useState<AddonFormData>({
    name: "",
    description: "",
    base_price: 0,
    category: "",
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    setError(null)

    try {
      const [treatmentsResult, addonsResult, treatmentCategoriesResult, addonCategoriesResult, statsResult] =
        await Promise.all([
          getAllTreatments(),
          getAllTreatmentAddons(),
          getTreatmentCategories(),
          getAddonCategories(),
          getTreatmentStats(),
        ])

      if (treatmentsResult.error) throw new Error(treatmentsResult.error)
      if (addonsResult.error) throw new Error(addonsResult.error)
      if (treatmentCategoriesResult.error) throw new Error(treatmentCategoriesResult.error)
      if (addonCategoriesResult.error) throw new Error(addonCategoriesResult.error)
      if (statsResult.error) throw new Error(statsResult.error)

      setTreatments(treatmentsResult.treatments || [])
      setAddons(addonsResult.addons || [])
      setTreatmentCategories(treatmentCategoriesResult.categories || [])
      setAddonCategories(addonCategoriesResult.categories || [])
      setStats(statsResult.stats || { totalTreatments: 0, totalAddons: 0, totalItems: 0 })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTreatment = async () => {
    try {
      const result = await createTreatment(treatmentForm)
      if (result.error) throw new Error(result.error)

      setTreatmentDialogOpen(false)
      resetTreatmentForm()
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create treatment")
    }
  }

  const handleUpdateTreatment = async () => {
    if (!editingTreatment) return

    try {
      const result = await updateTreatment(editingTreatment.id, treatmentForm)
      if (result.error) throw new Error(result.error)

      setTreatmentDialogOpen(false)
      setEditingTreatment(null)
      resetTreatmentForm()
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update treatment")
    }
  }

  const handleDeleteTreatment = async (treatmentId: string) => {
    if (!confirm("Are you sure you want to delete this treatment?")) return

    try {
      const result = await deleteTreatment(treatmentId)
      if (result.error) throw new Error(result.error)

      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete treatment")
    }
  }

  const handleCreateAddon = async () => {
    try {
      const result = await createTreatmentAddon(addonForm)
      if (result.error) throw new Error(result.error)

      setAddonDialogOpen(false)
      resetAddonForm()
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create addon")
    }
  }

  const handleUpdateAddon = async () => {
    if (!editingAddon) return

    try {
      const result = await updateTreatmentAddon(editingAddon.id, addonForm)
      if (result.error) throw new Error(result.error)

      setAddonDialogOpen(false)
      setEditingAddon(null)
      resetAddonForm()
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update addon")
    }
  }

  const handleDeleteAddon = async (addonId: string) => {
    if (!confirm("Are you sure you want to delete this add-on?")) return

    try {
      const result = await deleteTreatmentAddon(addonId)
      if (result.error) throw new Error(result.error)

      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete addon")
    }
  }

  const resetTreatmentForm = () => {
    setTreatmentForm({
      name: "",
      description: "",
      base_price: 0,
      duration: 60,
      category: "",
    })
  }

  const resetAddonForm = () => {
    setAddonForm({
      name: "",
      description: "",
      base_price: 0,
      category: "",
    })
  }

  const openTreatmentDialog = (treatment?: Treatment) => {
    if (treatment) {
      setEditingTreatment(treatment)
      setTreatmentForm({
        name: treatment.name,
        description: treatment.description,
        base_price: treatment.base_price,
        duration: treatment.duration,
        category: treatment.category,
      })
    } else {
      setEditingTreatment(null)
      resetTreatmentForm()
    }
    setTreatmentDialogOpen(true)
  }

  const openAddonDialog = (addon?: TreatmentAddon) => {
    if (addon) {
      setEditingAddon(addon)
      setAddonForm({
        name: addon.name,
        description: addon.description,
        base_price: addon.base_price,
        category: addon.category,
      })
    } else {
      setEditingAddon(null)
      resetAddonForm()
    }
    setAddonDialogOpen(true)
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || treatment.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const filteredAddons = addons.filter((addon) => {
    const matchesSearch =
      addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      addon.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || addon.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const allCategories = [...new Set([...treatmentCategories, ...addonCategories])]

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading treatments...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Header with Stats */}
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">Global Treatment Management</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Treatments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalTreatments}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Add-ons</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalAddons}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalItems}</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search treatments and add-ons..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {allCategories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="treatments" className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="treatments">Treatments ({filteredTreatments.length})</TabsTrigger>
            <TabsTrigger value="addons">Add-ons ({filteredAddons.length})</TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            <Button onClick={() => openTreatmentDialog()} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Treatment
            </Button>
            <Button onClick={() => openAddonDialog()} variant="outline" className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Add-on
            </Button>
          </div>
        </div>

        <TabsContent value="treatments" className="space-y-4">
          {filteredTreatments.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-gray-500">
                No treatments found matching your criteria.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredTreatments.map((treatment) => (
                <Card key={treatment.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{treatment.name}</CardTitle>
                        <CardDescription>{treatment.description}</CardDescription>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />${treatment.base_price}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {treatment.duration} min
                          </span>
                          <Badge variant="secondary">{treatment.category}</Badge>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openTreatmentDialog(treatment)}>
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleDeleteTreatment(treatment.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          {filteredAddons.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-gray-500">
                No add-ons found matching your criteria.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredAddons.map((addon) => (
                <Card key={addon.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{addon.name}</CardTitle>
                        <CardDescription>{addon.description}</CardDescription>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />${addon.base_price}
                          </span>
                          <Badge variant="secondary">{addon.category}</Badge>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openAddonDialog(addon)}>
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleDeleteAddon(addon.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Treatment Dialog */}
      <Dialog open={treatmentDialogOpen} onOpenChange={setTreatmentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTreatment ? "Edit Treatment" : "Create Treatment"}</DialogTitle>
            <DialogDescription>
              {editingTreatment ? "Update the treatment details." : "Add a new treatment to your catalog."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="treatment-name">Name</Label>
              <Input
                id="treatment-name"
                value={treatmentForm.name}
                onChange={(e) => setTreatmentForm({ ...treatmentForm, name: e.target.value })}
                placeholder="Treatment name"
              />
            </div>
            <div>
              <Label htmlFor="treatment-description">Description</Label>
              <Textarea
                id="treatment-description"
                value={treatmentForm.description}
                onChange={(e) => setTreatmentForm({ ...treatmentForm, description: e.target.value })}
                placeholder="Treatment description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="treatment-price">Base Price ($)</Label>
                <Input
                  id="treatment-price"
                  type="number"
                  step="0.01"
                  value={treatmentForm.base_price}
                  onChange={(e) =>
                    setTreatmentForm({ ...treatmentForm, base_price: Number.parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
              <div>
                <Label htmlFor="treatment-duration">Duration (minutes)</Label>
                <Input
                  id="treatment-duration"
                  type="number"
                  value={treatmentForm.duration}
                  onChange={(e) =>
                    setTreatmentForm({ ...treatmentForm, duration: Number.parseInt(e.target.value) || 0 })
                  }
                />
              </div>
            </div>
            <div>
              <Label htmlFor="treatment-category">Category</Label>
              <Input
                id="treatment-category"
                value={treatmentForm.category}
                onChange={(e) => setTreatmentForm({ ...treatmentForm, category: e.target.value })}
                placeholder="Treatment category"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setTreatmentDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={editingTreatment ? handleUpdateTreatment : handleCreateTreatment}>
                {editingTreatment ? "Update" : "Create"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Addon Dialog */}
      <Dialog open={addonDialogOpen} onOpenChange={setAddonDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingAddon ? "Edit Add-on" : "Create Add-on"}</DialogTitle>
            <DialogDescription>
              {editingAddon ? "Update the add-on details." : "Add a new add-on to your catalog."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="addon-name">Name</Label>
              <Input
                id="addon-name"
                value={addonForm.name}
                onChange={(e) => setAddonForm({ ...addonForm, name: e.target.value })}
                placeholder="Add-on name"
              />
            </div>
            <div>
              <Label htmlFor="addon-description">Description</Label>
              <Textarea
                id="addon-description"
                value={addonForm.description}
                onChange={(e) => setAddonForm({ ...addonForm, description: e.target.value })}
                placeholder="Add-on description"
              />
            </div>
            <div>
              <Label htmlFor="addon-price">Base Price ($)</Label>
              <Input
                id="addon-price"
                type="number"
                step="0.01"
                value={addonForm.base_price}
                onChange={(e) => setAddonForm({ ...addonForm, base_price: Number.parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div>
              <Label htmlFor="addon-category">Category</Label>
              <Input
                id="addon-category"
                value={addonForm.category}
                onChange={(e) => setAddonForm({ ...addonForm, category: e.target.value })}
                placeholder="Add-on category"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAddonDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={editingAddon ? handleUpdateAddon : handleCreateAddon}>
                {editingAddon ? "Update" : "Create"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
