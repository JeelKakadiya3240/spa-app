"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Plus, Search, Clock, DollarSign, AlertCircle, RefreshCw, Link, Unlink } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  getAvailableAddonsForTreatment,
  createTreatmentAddon,
  associateAddonWithTreatment,
  removeAddonFromTreatment,
  type Treatment,
  type TreatmentAddon,
  type CreateAddonData,
} from "@/lib/treatments"

interface TreatmentAddonManagerProps {
  isOpen: boolean
  onClose: () => void
  treatment: Treatment | null
  onUpdate: () => void
}

export function TreatmentAddonManager({ isOpen, onClose, treatment, onUpdate }: TreatmentAddonManagerProps) {
  const [associatedAddons, setAssociatedAddons] = useState<TreatmentAddon[]>([])
  const [availableAddons, setAvailableAddons] = useState<TreatmentAddon[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("associated")
  const [isCreating, setIsCreating] = useState(false)
  const [newAddonData, setNewAddonData] = useState({
    name: "",
    description: "",
    duration: 0,
    base_price: 0,
  })
  const { toast } = useToast()

  useEffect(() => {
    if (isOpen && treatment) {
      loadData()
    }
  }, [isOpen, treatment])

  const loadData = async () => {
    if (!treatment) return

    try {
      setLoading(true)
      setError(null)

      console.log("🔄 Loading addon data for treatment:", treatment.name)

      // Load associated addons (from treatment.addons if available)
      const associated = treatment.addons || []
      setAssociatedAddons(associated)

      // Load available addons
      const available = await getAvailableAddonsForTreatment(treatment.id)
      setAvailableAddons(available)

      console.log("✅ Addon data loaded:", {
        associated: associated.length,
        available: available.length,
      })
    } catch (error) {
      console.error("❌ Error loading addon data:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to load addon data"
      setError(errorMessage)
      toast({
        title: "Error Loading Add-ons",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAssociateAddon = async (addon: TreatmentAddon) => {
    if (!treatment) return

    try {
      console.log("🔗 Associating addon:", addon.name, "with treatment:", treatment.name)

      await associateAddonWithTreatment(treatment.id, addon.id)

      // Move addon from available to associated
      setAvailableAddons(availableAddons.filter((a) => a.id !== addon.id))
      setAssociatedAddons([...associatedAddons, addon])

      toast({
        title: "Success",
        description: `${addon.name} associated with ${treatment.name}`,
      })

      onUpdate()
    } catch (error) {
      console.error("❌ Error associating addon:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to associate add-on",
        variant: "destructive",
      })
    }
  }

  const handleRemoveAddon = async (addon: TreatmentAddon) => {
    if (!treatment) return

    try {
      console.log("🔗 Removing addon:", addon.name, "from treatment:", treatment.name)

      await removeAddonFromTreatment(treatment.id, addon.id)

      // Move addon from associated to available
      setAssociatedAddons(associatedAddons.filter((a) => a.id !== addon.id))
      setAvailableAddons([...availableAddons, addon])

      toast({
        title: "Success",
        description: `${addon.name} removed from ${treatment.name}`,
      })

      onUpdate()
    } catch (error) {
      console.error("❌ Error removing addon:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to remove add-on",
        variant: "destructive",
      })
    }
  }

  const handleCreateAddon = async () => {
    if (!treatment) return

    try {
      if (!newAddonData.name.trim()) {
        toast({
          title: "Validation Error",
          description: "Add-on name is required",
          variant: "destructive",
        })
        return
      }

      console.log("➕ Creating new addon for treatment:", treatment.name)

      const addonData: CreateAddonData = {
        name: newAddonData.name.trim(),
        description: newAddonData.description.trim() || undefined,
        duration: newAddonData.duration,
        base_price: newAddonData.base_price,
        treatment_id: treatment.id,
      }

      const newAddon = await createTreatmentAddon(addonData)

      // Add to associated addons
      setAssociatedAddons([...associatedAddons, newAddon])

      // Reset form
      setNewAddonData({
        name: "",
        description: "",
        duration: 0,
        base_price: 0,
      })
      setIsCreating(false)

      toast({
        title: "Success",
        description: `${newAddon.name} created and associated with ${treatment.name}`,
      })

      onUpdate()
    } catch (error) {
      console.error("❌ Error creating addon:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create add-on",
        variant: "destructive",
      })
    }
  }

  const filteredAvailableAddons = availableAddons.filter(
    (addon) =>
      addon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      addon.description?.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const filteredAssociatedAddons = associatedAddons.filter(
    (addon) =>
      addon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      addon.description?.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  if (!treatment) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Manage Add-ons for {treatment.name}</DialogTitle>
          <DialogDescription>
            Associate existing add-ons with this treatment or create new ones specifically for it.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <span>{error}</span>
                  <Button variant="outline" size="sm" onClick={loadData}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Retry
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center space-y-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <div className="text-sm text-muted-foreground">Loading add-ons...</div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search add-ons..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="associated">Associated ({filteredAssociatedAddons.length})</TabsTrigger>
                  <TabsTrigger value="available">Available ({filteredAvailableAddons.length})</TabsTrigger>
                  <TabsTrigger value="create">Create New</TabsTrigger>
                </TabsList>

                <div className="mt-4 max-h-96 overflow-y-auto">
                  <TabsContent value="associated" className="space-y-3">
                    {filteredAssociatedAddons.length === 0 ? (
                      <Card>
                        <CardContent className="flex flex-col items-center justify-center py-8">
                          <div className="text-muted-foreground text-center">
                            <p className="text-sm">
                              {searchQuery
                                ? "No associated add-ons match your search"
                                : "No add-ons associated with this treatment"}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    ) : (
                      filteredAssociatedAddons.map((addon) => (
                        <Card key={addon.id} className="hover:shadow-sm transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-medium truncate">{addon.name}</h4>
                                  <Badge variant="outline" className="text-xs">
                                    <Link className="h-3 w-3 mr-1" />
                                    Associated
                                  </Badge>
                                </div>
                                {addon.description && (
                                  <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{addon.description}</p>
                                )}
                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {addon.duration} min
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <DollarSign className="h-3 w-3" />${addon.base_price.toFixed(2)}
                                  </div>
                                </div>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRemoveAddon(addon)}
                                className="ml-4"
                              >
                                <Unlink className="h-4 w-4 mr-1" />
                                Remove
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </TabsContent>

                  <TabsContent value="available" className="space-y-3">
                    {filteredAvailableAddons.length === 0 ? (
                      <Card>
                        <CardContent className="flex flex-col items-center justify-center py-8">
                          <div className="text-muted-foreground text-center">
                            <p className="text-sm">
                              {searchQuery
                                ? "No available add-ons match your search"
                                : "No add-ons available to associate"}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    ) : (
                      filteredAvailableAddons.map((addon) => (
                        <Card key={addon.id} className="hover:shadow-sm transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-medium truncate">{addon.name}</h4>
                                  <Badge variant="secondary" className="text-xs">
                                    Available
                                  </Badge>
                                </div>
                                {addon.description && (
                                  <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{addon.description}</p>
                                )}
                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {addon.duration} min
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <DollarSign className="h-3 w-3" />${addon.base_price.toFixed(2)}
                                  </div>
                                </div>
                              </div>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleAssociateAddon(addon)}
                                className="ml-4"
                              >
                                <Link className="h-4 w-4 mr-1" />
                                Associate
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </TabsContent>

                  <TabsContent value="create" className="space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Create New Add-on</CardTitle>
                        <CardDescription>Create a new add-on specifically for {treatment.name}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid gap-2">
                          <Label htmlFor="new-addon-name">Name</Label>
                          <Input
                            id="new-addon-name"
                            value={newAddonData.name}
                            onChange={(e) => setNewAddonData({ ...newAddonData, name: e.target.value })}
                            placeholder="Add-on name"
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="new-addon-description">Description</Label>
                          <Textarea
                            id="new-addon-description"
                            value={newAddonData.description}
                            onChange={(e) => setNewAddonData({ ...newAddonData, description: e.target.value })}
                            placeholder="Add-on description"
                            rows={3}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="grid gap-2">
                            <Label htmlFor="new-addon-duration">Duration (minutes)</Label>
                            <Input
                              id="new-addon-duration"
                              type="number"
                              value={newAddonData.duration}
                              onChange={(e) =>
                                setNewAddonData({ ...newAddonData, duration: Number.parseInt(e.target.value) || 0 })
                              }
                              placeholder="0"
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="new-addon-price">Price</Label>
                            <Input
                              id="new-addon-price"
                              type="number"
                              step="0.01"
                              value={newAddonData.base_price}
                              onChange={(e) =>
                                setNewAddonData({ ...newAddonData, base_price: Number.parseFloat(e.target.value) || 0 })
                              }
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                        <Button onClick={handleCreateAddon} className="w-full">
                          <Plus className="h-4 w-4 mr-2" />
                          Create Add-on
                        </Button>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          )}
        </div>

        <DialogFooter>
          <div className="flex items-center justify-between w-full">
            <div className="text-sm text-muted-foreground">
              {associatedAddons.length} add-on{associatedAddons.length !== 1 ? "s" : ""} associated with{" "}
              {treatment.name}
            </div>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
