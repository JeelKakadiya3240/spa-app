"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { TreatmentsTable } from "@/components/treatments-table"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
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
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  price: number
  category: string
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  price: number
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

  // Treatment form state
  const [treatmentForm, setTreatmentForm] = useState({
    name: "",
    description: "",
    duration: 60,
    price: 0,
    category: "",
    is_active: true,
    consent_required: false,
    consent_text: "",
  })

  // Addon form state
  const [addonForm, setAddonForm] = useState({
    name: "",
    description: "",
    duration: 15,
    price: 0,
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
      toast.error("Failed to load treatments and addons")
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
        toast.success("Treatment updated successfully")
      } else {
        // Create new treatment
        const { error } = await supabase.from("treatments").insert([treatmentForm])

        if (error) throw error
        toast.success("Treatment created successfully")
      }

      setShowTreatmentDialog(false)
      setEditingTreatment(null)
      resetTreatmentForm()
      loadData()
    } catch (error) {
      console.error("Error saving treatment:", error)
      toast.error("Failed to save treatment")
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
        toast.success("Addon updated successfully")
      } else {
        // Create new addon
        const { error } = await supabase.from("treatment_addons").insert([addonForm])

        if (error) throw error
        toast.success("Addon created successfully")
      }

      setShowAddonDialog(false)
      setEditingAddon(null)
      resetAddonForm()
      loadData()
    } catch (error) {
      console.error("Error saving addon:", error)
      toast.error("Failed to save addon")
    }
  }

  const handleEditTreatment = (treatment: Treatment) => {
    setEditingTreatment(treatment)
    setTreatmentForm({
      name: treatment.name,
      description: treatment.description,
      duration: treatment.duration,
      price: treatment.price,
      category: treatment.category,
      is_active: treatment.is_active,
      consent_required: treatment.consent_required,
      consent_text: treatment.consent_text || "",
    })
    setShowTreatmentDialog(true)
  }

  const handleEditAddon = (addon: TreatmentAddon) => {
    setEditingAddon(addon)
    setAddonForm({
      name: addon.name,
      description: addon.description,
      duration: addon.duration,
      price: addon.price,
      is_active: addon.is_active,
      consent_required: addon.consent_required,
      consent_text: addon.consent_text || "",
    })
    setShowAddonDialog(true)
  }

  const handleDeleteTreatment = async (id: string) => {
    try {
      const { error } = await supabase.from("treatments").delete().eq("id", id)

      if (error) throw error
      toast.success("Treatment deleted successfully")
      loadData()
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast.error("Failed to delete treatment")
    }
  }

  const handleDeleteAddon = async (id: string) => {
    try {
      const { error } = await supabase.from("treatment_addons").delete().eq("id", id)

      if (error) throw error
      toast.success("Addon deleted successfully")
      loadData()
    } catch (error) {
      console.error("Error deleting addon:", error)
      toast.error("Failed to delete addon")
    }
  }

  const resetTreatmentForm = () => {
    setTreatmentForm({
      name: "",
      description: "",
      duration: 60,
      price: 0,
      category: "",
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
      price: 0,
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
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading treatments...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Treatments Management</h1>
          <p className="text-muted-foreground">Manage your spa treatments and add-ons</p>
        </div>
      </div>

      {/* Treatments Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Treatments</CardTitle>
              <CardDescription>Manage your spa treatments and their consent requirements</CardDescription>
            </div>
            <Dialog open={showTreatmentDialog} onOpenChange={setShowTreatmentDialog}>
              <DialogTrigger asChild>
                <Button onClick={openNewTreatmentDialog}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Treatment
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingTreatment ? "Edit Treatment" : "Add New Treatment"}</DialogTitle>
                  <DialogDescription>
                    {editingTreatment ? "Update treatment details" : "Create a new treatment for your spa"}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        value={treatmentForm.name}
                        onChange={(e) => setTreatmentForm({ ...treatmentForm, name: e.target.value })}
                        placeholder="Treatment name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="category">Category</Label>
                      <Select
                        value={treatmentForm.category}
                        onValueChange={(value) => setTreatmentForm({ ...treatmentForm, category: value })}
                      >
                        <SelectTrigger>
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
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={treatmentForm.description}
                      onChange={(e) => setTreatmentForm({ ...treatmentForm, description: e.target.value })}
                      placeholder="Treatment description"
                      rows={3}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="duration">Duration (minutes)</Label>
                      <Input
                        id="duration"
                        type="number"
                        value={treatmentForm.duration}
                        onChange={(e) =>
                          setTreatmentForm({ ...treatmentForm, duration: Number.parseInt(e.target.value) || 0 })
                        }
                        min="1"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="price">Price ($)</Label>
                      <Input
                        id="price"
                        type="number"
                        step="0.01"
                        value={treatmentForm.price}
                        onChange={(e) =>
                          setTreatmentForm({ ...treatmentForm, price: Number.parseFloat(e.target.value) || 0 })
                        }
                        min="0"
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_active"
                      checked={treatmentForm.is_active}
                      onCheckedChange={(checked) => setTreatmentForm({ ...treatmentForm, is_active: checked })}
                    />
                    <Label htmlFor="is_active">Active</Label>
                  </div>
                  <div className="space-y-4 border-t pt-4">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="consent_required"
                        checked={treatmentForm.consent_required}
                        onCheckedChange={(checked) => setTreatmentForm({ ...treatmentForm, consent_required: checked })}
                      />
                      <Label htmlFor="consent_required">Requires Special Consent</Label>
                    </div>
                    {treatmentForm.consent_required && (
                      <div className="space-y-2">
                        <Label htmlFor="consent_text">Consent Text</Label>
                        <Textarea
                          id="consent_text"
                          value={treatmentForm.consent_text}
                          onChange={(e) => setTreatmentForm({ ...treatmentForm, consent_text: e.target.value })}
                          placeholder="Enter the consent text that clients will need to agree to..."
                          rows={4}
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowTreatmentDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveTreatment}>{editingTreatment ? "Update" : "Create"} Treatment</Button>
                </div>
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

      {/* Add-ons Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Treatment Add-ons</CardTitle>
              <CardDescription>Manage add-on services and their consent requirements</CardDescription>
            </div>
            <Dialog open={showAddonDialog} onOpenChange={setShowAddonDialog}>
              <DialogTrigger asChild>
                <Button onClick={openNewAddonDialog}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Add-on
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingAddon ? "Edit Add-on" : "Add New Add-on"}</DialogTitle>
                  <DialogDescription>
                    {editingAddon ? "Update add-on details" : "Create a new add-on service"}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="addon_name">Name</Label>
                    <Input
                      id="addon_name"
                      value={addonForm.name}
                      onChange={(e) => setAddonForm({ ...addonForm, name: e.target.value })}
                      placeholder="Add-on name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="addon_description">Description</Label>
                    <Textarea
                      id="addon_description"
                      value={addonForm.description}
                      onChange={(e) => setAddonForm({ ...addonForm, description: e.target.value })}
                      placeholder="Add-on description"
                      rows={3}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="addon_duration">Duration (minutes)</Label>
                      <Input
                        id="addon_duration"
                        type="number"
                        value={addonForm.duration}
                        onChange={(e) => setAddonForm({ ...addonForm, duration: Number.parseInt(e.target.value) || 0 })}
                        min="1"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="addon_price">Price ($)</Label>
                      <Input
                        id="addon_price"
                        type="number"
                        step="0.01"
                        value={addonForm.price}
                        onChange={(e) => setAddonForm({ ...addonForm, price: Number.parseFloat(e.target.value) || 0 })}
                        min="0"
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="addon_is_active"
                      checked={addonForm.is_active}
                      onCheckedChange={(checked) => setAddonForm({ ...addonForm, is_active: checked })}
                    />
                    <Label htmlFor="addon_is_active">Active</Label>
                  </div>
                  <div className="space-y-4 border-t pt-4">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="addon_consent_required"
                        checked={addonForm.consent_required}
                        onCheckedChange={(checked) => setAddonForm({ ...addonForm, consent_required: checked })}
                      />
                      <Label htmlFor="addon_consent_required">Requires Special Consent</Label>
                    </div>
                    {addonForm.consent_required && (
                      <div className="space-y-2">
                        <Label htmlFor="addon_consent_text">Consent Text</Label>
                        <Textarea
                          id="addon_consent_text"
                          value={addonForm.consent_text}
                          onChange={(e) => setAddonForm({ ...addonForm, consent_text: e.target.value })}
                          placeholder="Enter the consent text that clients will need to agree to..."
                          rows={4}
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowAddonDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveAddon}>{editingAddon ? "Update" : "Create"} Add-on</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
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
    </div>
  )
}
