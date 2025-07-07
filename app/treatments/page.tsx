"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Plus, Loader2, TestTube, MapPin, Activity, DollarSign } from "lucide-react"
import { TreatmentsTable } from "@/components/treatments-table"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { CategoryManagement } from "@/components/category-management"
import { TreatmentSystemTester } from "@/components/treatment-system-tester"
import { LocationSystemTester } from "@/components/location-system-tester"
import { DashboardLayout } from "@/components/dashboard-layout"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase"

interface Treatment {
  id: string
  name: string
  description: string | null
  duration: number
  base_price: number
  treatment_categories: string | null
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
  // Joined data
  category?: {
    id: string
    name: string
    color: string
    icon: string | null
  }
}

interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number
  treatment_id: string | null
  treatment_categories: string | null
  consent_required: boolean
  consent_text: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

interface TreatmentCategory {
  id: string
  name: string
  color: string
  description: string | null
  is_active: boolean
}

function TreatmentsPageContent() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [createTreatmentOpen, setCreateTreatmentOpen] = useState(false)
  const [editTreatmentOpen, setEditTreatmentOpen] = useState(false)
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [creating, setCreating] = useState(false)

  // Treatment form state
  const [treatmentForm, setTreatmentForm] = useState({
    name: "",
    description: "",
    duration: 60,
    base_price: 0,
    treatment_categories: "",
    consent_required: false,
    consent_text: "",
    is_active: true,
  })

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    avgPrice: 0,
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)

      // Load treatments with category information
      const { data: treatmentsData, error: treatmentsError } = await supabase
        .from("treatments")
        .select(`
          *,
          category:treatment_categories!treatment_categories(
            id,
            name,
            color,
            icon
          )
        `)
        .order("name")

      if (treatmentsError) {
        console.error("Error loading treatments:", treatmentsError)
      } else {
        setTreatments(treatmentsData || [])

        // Calculate stats
        const total = treatmentsData?.length || 0
        const active = treatmentsData?.filter((t) => t.is_active).length || 0
        const inactive = total - active
        const avgPrice = total > 0 ? treatmentsData.reduce((sum, t) => sum + t.base_price, 0) / total : 0

        setStats({ total, active, inactive, avgPrice })
      }

      // Load addons
      const { data: addonsData, error: addonsError } = await supabase.from("treatment_addons").select("*").order("name")

      if (addonsError) {
        console.error("Error loading addons:", addonsError)
      } else {
        setAddons(addonsData || [])
      }

      // Load categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from("treatment_categories")
        .select("*")
        .eq("is_active", true)
        .order("name")

      if (categoriesError) {
        console.error("Error loading categories:", categoriesError)
      } else {
        setCategories(categoriesData || [])
      }
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error Loading Data",
        description: "Failed to load treatments and addons",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const resetTreatmentForm = () => {
    setTreatmentForm({
      name: "",
      description: "",
      duration: 60,
      base_price: 0,
      treatment_categories: "",
      consent_required: false,
      consent_text: "",
      is_active: true,
    })
    setSelectedTreatment(null)
  }

  const handleCreateTreatment = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!treatmentForm.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Treatment name is required",
        variant: "destructive",
      })
      return
    }

    try {
      setCreating(true)

      const treatmentData = {
        name: treatmentForm.name.trim(),
        description: treatmentForm.description.trim() || null,
        duration: treatmentForm.duration,
        base_price: treatmentForm.base_price,
        treatment_categories: treatmentForm.treatment_categories || null,
        consent_required: treatmentForm.consent_required,
        consent_text: treatmentForm.consent_text.trim() || null,
        is_active: treatmentForm.is_active,
      }

      const { data, error } = await supabase.from("treatments").insert([treatmentData]).select()

      if (error) throw error

      toast({
        title: "Treatment Created",
        description: `${treatmentForm.name} has been created successfully`,
      })

      resetTreatmentForm()
      setCreateTreatmentOpen(false)
      loadData()
    } catch (error) {
      console.error("Error creating treatment:", error)
      toast({
        title: "Error Creating Treatment",
        description: error instanceof Error ? error.message : "Failed to create treatment",
        variant: "destructive",
      })
    } finally {
      setCreating(false)
    }
  }

  const handleUpdateTreatment = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedTreatment || !treatmentForm.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Treatment name is required",
        variant: "destructive",
      })
      return
    }

    try {
      setCreating(true)

      const treatmentData = {
        name: treatmentForm.name.trim(),
        description: treatmentForm.description.trim() || null,
        duration: treatmentForm.duration,
        base_price: treatmentForm.base_price,
        treatment_categories: treatmentForm.treatment_categories || null,
        consent_required: treatmentForm.consent_required,
        consent_text: treatmentForm.consent_text.trim() || null,
        is_active: treatmentForm.is_active,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase.from("treatments").update(treatmentData).eq("id", selectedTreatment.id)

      if (error) throw error

      toast({
        title: "Treatment Updated",
        description: `${treatmentForm.name} has been updated successfully`,
      })

      resetTreatmentForm()
      setEditTreatmentOpen(false)
      loadData()
    } catch (error) {
      console.error("Error updating treatment:", error)
      toast({
        title: "Error Updating Treatment",
        description: error instanceof Error ? error.message : "Failed to update treatment",
        variant: "destructive",
      })
    } finally {
      setCreating(false)
    }
  }

  const handleEditTreatment = (treatment: Treatment) => {
    setSelectedTreatment(treatment)
    setTreatmentForm({
      name: treatment.name,
      description: treatment.description || "",
      duration: treatment.duration,
      base_price: treatment.base_price,
      treatment_categories: treatment.treatment_categories || "",
      consent_required: treatment.consent_required || false,
      consent_text: treatment.consent_text || "",
      is_active: treatment.is_active,
    })
    setEditTreatmentOpen(true)
  }

  const handleDeleteTreatment = async (id: string) => {
    try {
      const { error } = await supabase
        .from("treatments")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)

      if (error) throw error

      toast({
        title: "Treatment Deactivated",
        description: "Treatment has been deactivated successfully",
      })

      loadData()
    } catch (error) {
      console.error("Error deactivating treatment:", error)
      toast({
        title: "Error",
        description: "Failed to deactivate treatment",
        variant: "destructive",
      })
    }
  }

  const handleEditAddon = (addon: TreatmentAddon) => {
    // This will be handled by the TreatmentAddonManager component
    console.log("Edit addon:", addon)
  }

  const handleDeleteAddon = async (id: string) => {
    try {
      const { error } = await supabase
        .from("treatment_addons")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)

      if (error) throw error

      toast({
        title: "Add-on Deactivated",
        description: "Add-on has been deactivated successfully",
      })

      loadData()
    } catch (error) {
      console.error("Error deactivating addon:", error)
      toast({
        title: "Error",
        description: "Failed to deactivate add-on",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Treatments</h1>
          <p className="text-muted-foreground">Manage treatments, pricing, and location-specific configurations</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Total Treatments</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-2xl font-bold">{stats.active}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-sm font-medium">Inactive</p>
                <p className="text-2xl font-bold">{stats.inactive}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm font-medium">Avg Price</p>
                <p className="text-2xl font-bold">${stats.avgPrice.toFixed(0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Treatments</TabsTrigger>
          <TabsTrigger value="addons">Add-ons</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="test-treatments">
            <TestTube className="h-4 w-4 mr-2" />
            Test Treatments
          </TabsTrigger>
          <TabsTrigger value="test-locations">
            <MapPin className="h-4 w-4 mr-2" />
            Test Locations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Treatments ({treatments.length})</CardTitle>
                  <CardDescription>Manage your spa treatments and services</CardDescription>
                </div>
                <Dialog open={createTreatmentOpen} onOpenChange={setCreateTreatmentOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={resetTreatmentForm}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Treatment
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Create New Treatment</DialogTitle>
                      <DialogDescription>Add a new treatment to your spa services</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateTreatment} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="treatment-name">Name *</Label>
                          <Input
                            id="treatment-name"
                            value={treatmentForm.name}
                            onChange={(e) => setTreatmentForm({ ...treatmentForm, name: e.target.value })}
                            placeholder="Treatment name"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="treatment-category">Category</Label>
                          <Select
                            value={treatmentForm.treatment_categories}
                            onValueChange={(value) =>
                              setTreatmentForm({ ...treatmentForm, treatment_categories: value })
                            }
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

                      <div className="space-y-2">
                        <Label htmlFor="treatment-description">Description</Label>
                        <Textarea
                          id="treatment-description"
                          value={treatmentForm.description}
                          onChange={(e) => setTreatmentForm({ ...treatmentForm, description: e.target.value })}
                          placeholder="Treatment description"
                          rows={3}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="treatment-duration">Duration (minutes)</Label>
                          <Input
                            id="treatment-duration"
                            type="number"
                            value={treatmentForm.duration}
                            onChange={(e) =>
                              setTreatmentForm({
                                ...treatmentForm,
                                duration: Number.parseInt(e.target.value) || 0,
                              })
                            }
                            min="1"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="treatment-price">Price ($)</Label>
                          <Input
                            id="treatment-price"
                            type="number"
                            step="0.01"
                            value={treatmentForm.base_price}
                            onChange={(e) =>
                              setTreatmentForm({
                                ...treatmentForm,
                                base_price: Number.parseFloat(e.target.value) || 0,
                              })
                            }
                            min="0"
                          />
                        </div>
                      </div>

                      <div className="space-y-4 border-t pt-4">
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="treatment-consent"
                            checked={treatmentForm.consent_required}
                            onCheckedChange={(checked) =>
                              setTreatmentForm({ ...treatmentForm, consent_required: checked })
                            }
                          />
                          <Label htmlFor="treatment-consent">Requires special consent</Label>
                        </div>

                        {treatmentForm.consent_required && (
                          <div className="space-y-2">
                            <Label htmlFor="consent-text">Consent Text</Label>
                            <Textarea
                              id="consent-text"
                              value={treatmentForm.consent_text}
                              onChange={(e) => setTreatmentForm({ ...treatmentForm, consent_text: e.target.value })}
                              placeholder="I understand that this treatment involves..."
                              rows={3}
                            />
                          </div>
                        )}

                        <div className="flex items-center space-x-2">
                          <Switch
                            id="treatment-active"
                            checked={treatmentForm.is_active}
                            onCheckedChange={(checked) => setTreatmentForm({ ...treatmentForm, is_active: checked })}
                          />
                          <Label htmlFor="treatment-active">Active</Label>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setCreateTreatmentOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={creating}>
                          {creating ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Creating...
                            </>
                          ) : (
                            "Create Treatment"
                          )}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <TreatmentsTable
                treatments={treatments}
                onEdit={handleEditTreatment}
                onDelete={handleDeleteTreatment}
                addons={addons}
                onRefresh={loadData}
              />
            </CardContent>
          </Card>

          {/* Edit Treatment Dialog */}
          <Dialog open={editTreatmentOpen} onOpenChange={setEditTreatmentOpen}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit Treatment</DialogTitle>
                <DialogDescription>Update treatment information</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleUpdateTreatment} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-treatment-name">Name *</Label>
                    <Input
                      id="edit-treatment-name"
                      value={treatmentForm.name}
                      onChange={(e) => setTreatmentForm({ ...treatmentForm, name: e.target.value })}
                      placeholder="Treatment name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-treatment-category">Category</Label>
                    <Select
                      value={treatmentForm.treatment_categories}
                      onValueChange={(value) => setTreatmentForm({ ...treatmentForm, treatment_categories: value })}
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

                <div className="space-y-2">
                  <Label htmlFor="edit-treatment-description">Description</Label>
                  <Textarea
                    id="edit-treatment-description"
                    value={treatmentForm.description}
                    onChange={(e) => setTreatmentForm({ ...treatmentForm, description: e.target.value })}
                    placeholder="Treatment description"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-treatment-duration">Duration (minutes)</Label>
                    <Input
                      id="edit-treatment-duration"
                      type="number"
                      value={treatmentForm.duration}
                      onChange={(e) =>
                        setTreatmentForm({
                          ...treatmentForm,
                          duration: Number.parseInt(e.target.value) || 0,
                        })
                      }
                      min="1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-treatment-price">Price ($)</Label>
                    <Input
                      id="edit-treatment-price"
                      type="number"
                      step="0.01"
                      value={treatmentForm.base_price}
                      onChange={(e) =>
                        setTreatmentForm({ ...treatmentForm, base_price: Number.parseFloat(e.target.value) || 0 })
                      }
                      min="0"
                    />
                  </div>
                </div>

                <div className="space-y-4 border-t pt-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit-treatment-consent"
                      checked={treatmentForm.consent_required}
                      onCheckedChange={(checked) => setTreatmentForm({ ...treatmentForm, consent_required: checked })}
                    />
                    <Label htmlFor="edit-treatment-consent">Requires special consent</Label>
                  </div>

                  {treatmentForm.consent_required && (
                    <div className="space-y-2">
                      <Label htmlFor="edit-consent-text">Consent Text</Label>
                      <Textarea
                        id="edit-consent-text"
                        value={treatmentForm.consent_text}
                        onChange={(e) => setTreatmentForm({ ...treatmentForm, consent_text: e.target.value })}
                        placeholder="I understand that this treatment involves..."
                        rows={3}
                      />
                    </div>
                  )}

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit-treatment-active"
                      checked={treatmentForm.is_active}
                      onCheckedChange={(checked) => setTreatmentForm({ ...treatmentForm, is_active: checked })}
                    />
                    <Label htmlFor="edit-treatment-active">Active</Label>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setEditTreatmentOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={creating}>
                    {creating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Update Treatment"
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Treatment Add-ons ({addons.length})</CardTitle>
              <CardDescription>Manage additional services and enhancements</CardDescription>
            </CardHeader>
            <CardContent>
              <TreatmentAddonManager
                addons={addons}
                onEdit={handleEditAddon}
                onDelete={handleDeleteAddon}
                onRefresh={loadData}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Treatment Categories</CardTitle>
              <CardDescription>Organize treatments into categories for better management</CardDescription>
            </CardHeader>
            <CardContent>
              <CategoryManagement />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="test-treatments" className="space-y-4">
          <TreatmentSystemTester />
        </TabsContent>

        <TabsContent value="test-locations" className="space-y-4">
          <LocationSystemTester />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function TreatmentsPage() {
  return (
    <DashboardLayout currentPath="/treatments">
      <TreatmentsPageContent />
    </DashboardLayout>
  )
}
