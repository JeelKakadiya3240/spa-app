"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { TreatmentsTable } from "@/components/treatments-table"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { CategoryManagement } from "@/components/category-management"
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
}

interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
}

const TREATMENT_CATEGORIES = [
  "Facial",
  "Body",
  "Massage",
  "Wellness",
  "Beauty",
  "Skincare",
  "Relaxation",
  "Therapeutic",
]

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [loading, setLoading] = useState(true)
  const [showTreatmentDialog, setShowTreatmentDialog] = useState(false)
  const [showAddonDialog, setShowAddonDialog] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [editingAddon, setEditingAddon] = useState<TreatmentAddon | null>(null)
  const [activeTab, setActiveTab] = useState("treatments")

  // Treatment form state
  const [treatmentForm, setTreatmentForm] = useState({
    name: "",
    description: "",
    duration: 60,
    base_price: 0,
    treatment_categories: "",
    is_active: true,
    consent_required: false,
    consent_text: "",
  })

  // Addon form state
  const [addonForm, setAddonForm] = useState({
    name: "",
    description: "",
    duration: 15,
    base_price: 0,
    is_active: true,
    consent_required: false,
    consent_text: "",
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)

      // Load treatments
      const { data: treatmentsData, error: treatmentsError } = await supabase
        .from("treatments")
        .select("*")
        .order("name")

      if (treatmentsError) throw treatmentsError

      // Load addons
      const { data: addonsData, error: addonsError } = await supabase.from("treatment_addons").select("*").order("name")

      if (addonsError) throw addonsError

      setTreatments(treatmentsData || [])
      setAddons(addonsData || [])
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load treatments and addons",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSaveTreatment = async () => {
    try {
      if (editingTreatment) {
        // Update existing treatment
        const { error } = await supabase
          .from("treatments")
          .update({
            ...treatmentForm,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingTreatment.id)

        if (error) throw error
        toast({
          title: "Success",
          description: "Treatment updated successfully",
        })
      } else {
        // Create new treatment
        const { error } = await supabase.from("treatments").insert([treatmentForm])

        if (error) throw error
        toast({
          title: "Success",
          description: "Treatment created successfully",
        })
      }

      setShowTreatmentDialog(false)
      setEditingTreatment(null)
      resetTreatmentForm()
      loadData()
    } catch (error) {
      console.error("Error saving treatment:", error)
      toast({
        title: "Error",
        description: "Failed to save treatment",
        variant: "destructive",
      })
    }
  }

  const handleSaveAddon = async () => {
    try {
      if (editingAddon) {
        // Update existing addon
        const { error } = await supabase
          .from("treatment_addons")
          .update({
            ...addonForm,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingAddon.id)

        if (error) throw error
        toast({
          title: "Success",
          description: "Addon updated successfully",
        })
      } else {
        // Create new addon
        const { error } = await supabase.from("treatment_addons").insert([addonForm])

        if (error) throw error
        toast({
          title: "Success",
          description: "Addon created successfully",
        })
      }

      setShowAddonDialog(false)
      setEditingAddon(null)
      resetAddonForm()
      loadData()
    } catch (error) {
      console.error("Error saving addon:", error)
      toast({
        title: "Error",
        description: "Failed to save addon",
        variant: "destructive",
      })
    }
  }

  const handleEditTreatment = (treatment: Treatment) => {
    setEditingTreatment(treatment)
    setTreatmentForm({
      name: treatment.name,
      description: treatment.description || "",
      duration: treatment.duration,
      base_price: treatment.base_price,
      treatment_categories: treatment.treatment_categories || "",
      is_active: treatment.is_active,
      consent_required: treatment.consent_required || false,
      consent_text: treatment.consent_text || "",
    })
    setShowTreatmentDialog(true)
  }

  const handleEditAddon = (addon: TreatmentAddon) => {
    setEditingAddon(addon)
    setAddonForm({
      name: addon.name,
      description: addon.description || "",
      duration: addon.duration,
      base_price: addon.base_price,
      is_active: addon.is_active,
      consent_required: addon.consent_required || false,
      consent_text: addon.consent_text || "",
    })
    setShowAddonDialog(true)
  }

  const handleDeleteTreatment = async (id: string) => {
    try {
      const { error } = await supabase.from("treatments").delete().eq("id", id)

      if (error) throw error
      toast({
        title: "Success",
        description: "Treatment deleted successfully",
      })
      loadData()
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const handleDeleteAddon = async (id: string) => {
    try {
      const { error } = await supabase.from("treatment_addons").delete().eq("id", id)

      if (error) throw error
      toast({
        title: "Success",
        description: "Addon deleted successfully",
      })
      loadData()
    } catch (error) {
      console.error("Error deleting addon:", error)
      toast({
        title: "Error",
        description: "Failed to delete addon",
        variant: "destructive",
      })
    }
  }

  const resetTreatmentForm = () => {
    setTreatmentForm({
      name: "",
      description: "",
      duration: 60,
      base_price: 0,
      treatment_categories: "",
      is_active: true,
      consent_required: false,
      consent_text: "",
    })
  }

  const resetAddonForm = () => {
    setAddonForm({
      name: "",
      description: "",
      duration: 15,
      base_price: 0,
      is_active: true,
      consent_required: false,
      consent_text: "",
    })
  }

  const openNewTreatmentDialog = () => {
    setEditingTreatment(null)
    resetTreatmentForm()
    setShowTreatmentDialog(true)
  }

  const openNewAddonDialog = () => {
    setEditingAddon(null)
    resetAddonForm()
    setShowAddonDialog(true)
  }

  if (loading) {
    return (
      <DashboardLayout currentPath="/treatments">
        <div className="container mx-auto p-4 sm:p-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-lg">Loading treatments...</div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPath="/treatments">
      <div className="container mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
        {/* Header - Responsive */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold">Treatments Management</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Manage your spa treatments, add-ons, and categories
            </p>
          </div>
        </div>

        {/* Tabs - Responsive */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 sm:space-y-6">
          <TabsList className="grid w-full grid-cols-3 h-auto">
            <TabsTrigger value="treatments" className="text-xs sm:text-sm px-2 sm:px-4 py-2">
              Treatments
            </TabsTrigger>
            <TabsTrigger value="addons" className="text-xs sm:text-sm px-2 sm:px-4 py-2">
              Add-ons
            </TabsTrigger>
            <TabsTrigger value="categories" className="text-xs sm:text-sm px-2 sm:px-4 py-2">
              Categories
            </TabsTrigger>
          </TabsList>

          {/* Treatments Tab */}
          <TabsContent value="treatments" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="text-lg sm:text-xl">Treatments</CardTitle>
                    <CardDescription className="text-sm">
                      Manage your spa treatments and their consent requirements
                    </CardDescription>
                  </div>
                  <Dialog open={showTreatmentDialog} onOpenChange={setShowTreatmentDialog}>
                    <DialogTrigger asChild>
                      <Button onClick={openNewTreatmentDialog} className="w-full sm:w-auto">
                        <Plus className="h-4 w-4 mr-2" />
                        <span className="hidden sm:inline">Add Treatment</span>
                        <span className="sm:hidden">Add</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto mx-auto">
                      <DialogHeader>
                        <DialogTitle className="text-lg sm:text-xl">
                          {editingTreatment ? "Edit Treatment" : "Add New Treatment"}
                        </DialogTitle>
                        <DialogDescription className="text-sm">
                          {editingTreatment ? "Update treatment details" : "Create a new treatment for your spa"}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="name" className="text-sm font-medium">
                              Name
                            </Label>
                            <Input
                              id="name"
                              value={treatmentForm.name}
                              onChange={(e) => setTreatmentForm({ ...treatmentForm, name: e.target.value })}
                              placeholder="Treatment name"
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="category" className="text-sm font-medium">
                              Category
                            </Label>
                            <Select
                              value={treatmentForm.treatment_categories}
                              onValueChange={(value) =>
                                setTreatmentForm({ ...treatmentForm, treatment_categories: value })
                              }
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                              <SelectContent>
                                {TREATMENT_CATEGORIES.map((category) => (
                                  <SelectItem key={category} value={category}>
                                    {category}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="description" className="text-sm font-medium">
                            Description
                          </Label>
                          <Textarea
                            id="description"
                            value={treatmentForm.description}
                            onChange={(e) => setTreatmentForm({ ...treatmentForm, description: e.target.value })}
                            placeholder="Treatment description"
                            rows={3}
                            className="w-full resize-none"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="duration" className="text-sm font-medium">
                              Duration (minutes)
                            </Label>
                            <Input
                              id="duration"
                              type="number"
                              value={treatmentForm.duration}
                              onChange={(e) =>
                                setTreatmentForm({ ...treatmentForm, duration: Number.parseInt(e.target.value) || 0 })
                              }
                              min="1"
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="price" className="text-sm font-medium">
                              Price ($)
                            </Label>
                            <Input
                              id="price"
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
                              className="w-full"
                            />
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="is_active"
                            checked={treatmentForm.is_active}
                            onCheckedChange={(checked) => setTreatmentForm({ ...treatmentForm, is_active: checked })}
                          />
                          <Label htmlFor="is_active" className="text-sm font-medium">
                            Active
                          </Label>
                        </div>
                        <div className="space-y-4 border-t pt-4">
                          <div className="flex items-center space-x-2">
                            <Switch
                              id="consent_required"
                              checked={treatmentForm.consent_required}
                              onCheckedChange={(checked) =>
                                setTreatmentForm({ ...treatmentForm, consent_required: checked })
                              }
                            />
                            <Label htmlFor="consent_required" className="text-sm font-medium">
                              Requires Special Consent
                            </Label>
                          </div>
                          {treatmentForm.consent_required && (
                            <div className="space-y-2">
                              <Label htmlFor="consent_text" className="text-sm font-medium">
                                Consent Text
                              </Label>
                              <Textarea
                                id="consent_text"
                                value={treatmentForm.consent_text}
                                onChange={(e) => setTreatmentForm({ ...treatmentForm, consent_text: e.target.value })}
                                placeholder="Enter the consent text that clients will need to agree to..."
                                rows={4}
                                className="w-full resize-none"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-2">
                        <Button
                          variant="outline"
                          onClick={() => setShowTreatmentDialog(false)}
                          className="w-full sm:w-auto"
                        >
                          Cancel
                        </Button>
                        <Button onClick={handleSaveTreatment} className="w-full sm:w-auto">
                          {editingTreatment ? "Update" : "Create"} Treatment
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-0">
                <TreatmentsTable
                  treatments={treatments}
                  onEdit={handleEditTreatment}
                  onDelete={handleDeleteTreatment}
                  addons={addons}
                  onRefresh={loadData}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Add-ons Tab */}
          <TabsContent value="addons" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="text-lg sm:text-xl">Treatment Add-ons</CardTitle>
                    <CardDescription className="text-sm">
                      Manage add-on services and their consent requirements
                    </CardDescription>
                  </div>
                  <Dialog open={showAddonDialog} onOpenChange={setShowAddonDialog}>
                    <DialogTrigger asChild>
                      <Button onClick={openNewAddonDialog} className="w-full sm:w-auto">
                        <Plus className="h-4 w-4 mr-2" />
                        <span className="hidden sm:inline">Add Add-on</span>
                        <span className="sm:hidden">Add</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto mx-auto">
                      <DialogHeader>
                        <DialogTitle className="text-lg sm:text-xl">
                          {editingAddon ? "Edit Add-on" : "Add New Add-on"}
                        </DialogTitle>
                        <DialogDescription className="text-sm">
                          {editingAddon ? "Update add-on details" : "Create a new add-on service"}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="addon_name" className="text-sm font-medium">
                            Name
                          </Label>
                          <Input
                            id="addon_name"
                            value={addonForm.name}
                            onChange={(e) => setAddonForm({ ...addonForm, name: e.target.value })}
                            placeholder="Add-on name"
                            className="w-full"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="addon_description" className="text-sm font-medium">
                            Description
                          </Label>
                          <Textarea
                            id="addon_description"
                            value={addonForm.description}
                            onChange={(e) => setAddonForm({ ...addonForm, description: e.target.value })}
                            placeholder="Add-on description"
                            rows={3}
                            className="w-full resize-none"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="addon_duration" className="text-sm font-medium">
                              Duration (minutes)
                            </Label>
                            <Input
                              id="addon_duration"
                              type="number"
                              value={addonForm.duration}
                              onChange={(e) =>
                                setAddonForm({ ...addonForm, duration: Number.parseInt(e.target.value) || 0 })
                              }
                              min="1"
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="addon_price" className="text-sm font-medium">
                              Price ($)
                            </Label>
                            <Input
                              id="addon_price"
                              type="number"
                              step="0.01"
                              value={addonForm.base_price}
                              onChange={(e) =>
                                setAddonForm({ ...addonForm, base_price: Number.parseFloat(e.target.value) || 0 })
                              }
                              min="0"
                              className="w-full"
                            />
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="addon_is_active"
                            checked={addonForm.is_active}
                            onCheckedChange={(checked) => setAddonForm({ ...addonForm, is_active: checked })}
                          />
                          <Label htmlFor="addon_is_active" className="text-sm font-medium">
                            Active
                          </Label>
                        </div>
                        <div className="space-y-4 border-t pt-4">
                          <div className="flex items-center space-x-2">
                            <Switch
                              id="addon_consent_required"
                              checked={addonForm.consent_required}
                              onCheckedChange={(checked) => setAddonForm({ ...addonForm, consent_required: checked })}
                            />
                            <Label htmlFor="addon_consent_required" className="text-sm font-medium">
                              Requires Special Consent
                            </Label>
                          </div>
                          {addonForm.consent_required && (
                            <div className="space-y-2">
                              <Label htmlFor="addon_consent_text" className="text-sm font-medium">
                                Consent Text
                              </Label>
                              <Textarea
                                id="addon_consent_text"
                                value={addonForm.consent_text}
                                onChange={(e) => setAddonForm({ ...addonForm, consent_text: e.target.value })}
                                placeholder="Enter the consent text that clients will need to agree to..."
                                rows={4}
                                className="w-full resize-none"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-2">
                        <Button
                          variant="outline"
                          onClick={() => setShowAddonDialog(false)}
                          className="w-full sm:w-auto"
                        >
                          Cancel
                        </Button>
                        <Button onClick={handleSaveAddon} className="w-full sm:w-auto">
                          {editingAddon ? "Update" : "Create"} Add-on
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-0">
                <TreatmentAddonManager
                  addons={addons}
                  onEdit={handleEditAddon}
                  onDelete={handleDeleteAddon}
                  onRefresh={loadData}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Categories Tab */}
          <TabsContent value="categories" className="space-y-4 sm:space-y-6">
            <CategoryManagement />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
