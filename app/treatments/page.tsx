"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Plus, Loader2 } from "lucide-react"
import { TreatmentsTable } from "@/components/treatments-table"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { CategoryManagement } from "@/components/category-management"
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
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase"

interface Treatment {
  id: string
  name: string
  description: string | null
  duration_minutes: number
  price: number
  requires_consent: boolean
  created_at: string
  updated_at: string
}

interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  price: number
  requires_consent: boolean
  created_at: string
  updated_at: string
}

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [loading, setLoading] = useState(true)
  const [createTreatmentOpen, setCreateTreatmentOpen] = useState(false)
  const [createAddonOpen, setCreateAddonOpen] = useState(false)
  const [creating, setCreating] = useState(false)

  // Treatment form state
  const [treatmentForm, setTreatmentForm] = useState({
    name: "",
    description: "",
    duration_minutes: 60,
    price: 0,
    requires_consent: false,
  })

  // Addon form state
  const [addonForm, setAddonForm] = useState({
    name: "",
    description: "",
    price: 0,
    requires_consent: false,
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
        title: "Error Loading Data",
        description: "Failed to load treatments and addons",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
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

      const { data, error } = await supabase
        .from("treatments")
        .insert([
          {
            name: treatmentForm.name.trim(),
            description: treatmentForm.description.trim() || null,
            duration_minutes: treatmentForm.duration_minutes,
            price: treatmentForm.price,
            requires_consent: treatmentForm.requires_consent,
          },
        ])
        .select()

      if (error) throw error

      toast({
        title: "Treatment Created",
        description: `${treatmentForm.name} has been created successfully`,
      })

      // Reset form and close dialog
      setTreatmentForm({
        name: "",
        description: "",
        duration_minutes: 60,
        price: 0,
        requires_consent: false,
      })
      setCreateTreatmentOpen(false)

      // Reload data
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

  const handleCreateAddon = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!addonForm.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Add-on name is required",
        variant: "destructive",
      })
      return
    }

    try {
      setCreating(true)

      const { data, error } = await supabase
        .from("treatment_addons")
        .insert([
          {
            name: addonForm.name.trim(),
            description: addonForm.description.trim() || null,
            price: addonForm.price,
            requires_consent: addonForm.requires_consent,
          },
        ])
        .select()

      if (error) throw error

      toast({
        title: "Add-on Created",
        description: `${addonForm.name} has been created successfully`,
      })

      // Reset form and close dialog
      setAddonForm({
        name: "",
        description: "",
        price: 0,
        requires_consent: false,
      })
      setCreateAddonOpen(false)

      // Reload data
      loadData()
    } catch (error) {
      console.error("Error creating addon:", error)
      toast({
        title: "Error Creating Add-on",
        description: error instanceof Error ? error.message : "Failed to create add-on",
        variant: "destructive",
      })
    } finally {
      setCreating(false)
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Treatment Management</h1>
          <p className="text-muted-foreground">Manage treatments, add-ons, and categories</p>
        </div>
      </div>

      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Treatments</TabsTrigger>
          <TabsTrigger value="addons">Add-ons</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Treatments</CardTitle>
                  <CardDescription>Manage your spa treatments and services</CardDescription>
                </div>
                <Dialog open={createTreatmentOpen} onOpenChange={setCreateTreatmentOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Treatment
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Treatment</DialogTitle>
                      <DialogDescription>Add a new treatment to your spa services</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateTreatment} className="space-y-4">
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
                            value={treatmentForm.duration_minutes}
                            onChange={(e) =>
                              setTreatmentForm({
                                ...treatmentForm,
                                duration_minutes: Number.parseInt(e.target.value) || 0,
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
                            value={treatmentForm.price}
                            onChange={(e) =>
                              setTreatmentForm({ ...treatmentForm, price: Number.parseFloat(e.target.value) || 0 })
                            }
                            min="0"
                          />
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="treatment-consent"
                          checked={treatmentForm.requires_consent}
                          onCheckedChange={(checked) =>
                            setTreatmentForm({ ...treatmentForm, requires_consent: checked as boolean })
                          }
                        />
                        <Label htmlFor="treatment-consent">Requires special consent</Label>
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
              <TreatmentsTable treatments={treatments} onUpdate={loadData} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Treatment Add-ons</CardTitle>
                  <CardDescription>Manage additional services and enhancements</CardDescription>
                </div>
                <Dialog open={createAddonOpen} onOpenChange={setCreateAddonOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Add-on
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Add-on</DialogTitle>
                      <DialogDescription>Add a new enhancement or additional service</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateAddon} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="addon-name">Name *</Label>
                        <Input
                          id="addon-name"
                          value={addonForm.name}
                          onChange={(e) => setAddonForm({ ...addonForm, name: e.target.value })}
                          placeholder="Add-on name"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="addon-description">Description</Label>
                        <Textarea
                          id="addon-description"
                          value={addonForm.description}
                          onChange={(e) => setAddonForm({ ...addonForm, description: e.target.value })}
                          placeholder="Add-on description"
                          rows={3}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="addon-price">Price ($)</Label>
                        <Input
                          id="addon-price"
                          type="number"
                          step="0.01"
                          value={addonForm.price}
                          onChange={(e) =>
                            setAddonForm({ ...addonForm, price: Number.parseFloat(e.target.value) || 0 })
                          }
                          min="0"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="addon-consent"
                          checked={addonForm.requires_consent}
                          onCheckedChange={(checked) =>
                            setAddonForm({ ...addonForm, requires_consent: checked as boolean })
                          }
                        />
                        <Label htmlFor="addon-consent">Requires special consent</Label>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setCreateAddonOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={creating}>
                          {creating ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Creating...
                            </>
                          ) : (
                            "Create Add-on"
                          )}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <TreatmentAddonManager addons={addons} onUpdate={loadData} />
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
      </Tabs>
    </div>
  )
}
