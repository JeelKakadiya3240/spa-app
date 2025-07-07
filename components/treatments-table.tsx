"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Search, Settings, MoreHorizontal, Edit2, Trash2 } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Checkbox } from "@/components/ui/checkbox"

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
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
}

interface TreatmentAssociation {
  id: string
  treatment_id: string
  addon_id: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

interface TreatmentsTableProps {
  treatments: Treatment[]
  onEdit: (treatment: Treatment) => void
  onDelete: (id: string) => void
  addons: TreatmentAddon[]
  onRefresh: () => void
}

export function TreatmentsTable({ treatments, onEdit, onDelete, addons, onRefresh }: TreatmentsTableProps) {
  const [showAssociationDialog, setShowAssociationDialog] = useState(false)
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [treatmentAssociations, setTreatmentAssociations] = useState<TreatmentAssociation[]>([])
  const [addonCounts, setAddonCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")

  // Load addon counts for all treatments
  useEffect(() => {
    loadAddonCounts()
  }, [treatments])

  const loadAddonCounts = async () => {
    try {
      const counts: Record<string, number> = {}

      for (const treatment of treatments) {
        try {
          const { data, error } = await supabase
            .from("treatment_addon_associations")
            .select("id")
            .eq("treatment_id", treatment.id)
            .eq("is_active", true)

          if (error) {
            console.warn(`Could not load addon count for treatment ${treatment.id}:`, error.message)
            counts[treatment.id] = 0
          } else {
            counts[treatment.id] = data?.length || 0
          }
        } catch (err) {
          console.warn(`Error loading addon count for treatment ${treatment.id}:`, err)
          counts[treatment.id] = 0
        }
      }

      setAddonCounts(counts)
    } catch (error) {
      console.error("Error loading addon counts:", error)
    }
  }

  const handleManageAddons = async (treatment: Treatment) => {
    setSelectedTreatment(treatment)
    setLoading(true)

    try {
      // Load current associations for this treatment
      const { data, error } = await supabase
        .from("treatment_addon_associations")
        .select("*")
        .eq("treatment_id", treatment.id)

      if (error) {
        console.warn("Could not load associations:", error.message)
        toast({
          title: "Warning",
          description: "Could not load existing associations. Starting fresh.",
          variant: "default",
        })
        setTreatmentAssociations([])
      } else {
        setTreatmentAssociations(data || [])
      }

      setShowAssociationDialog(true)
    } catch (error) {
      console.error("Error loading associations:", error)
      toast({
        title: "Warning",
        description: "Could not load existing associations. You can still manage add-ons.",
        variant: "default",
      })
      setTreatmentAssociations([])
      setShowAssociationDialog(true)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleAssociation = async (addonId: string, isCurrentlyAssociated: boolean) => {
    if (!selectedTreatment) return

    try {
      if (isCurrentlyAssociated) {
        // Remove association by setting is_active to false or deleting
        const { error } = await supabase
          .from("treatment_addon_associations")
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq("treatment_id", selectedTreatment.id)
          .eq("addon_id", addonId)

        if (error) {
          // If update fails, try to delete the record
          const { error: deleteError } = await supabase
            .from("treatment_addon_associations")
            .delete()
            .eq("treatment_id", selectedTreatment.id)
            .eq("addon_id", addonId)

          if (deleteError) {
            throw deleteError
          }
        }

        // Update local state
        setTreatmentAssociations((prev) =>
          prev.map((assoc) =>
            assoc.treatment_id === selectedTreatment.id && assoc.addon_id === addonId
              ? { ...assoc, is_active: false }
              : assoc,
          ),
        )

        toast({
          title: "Success",
          description: "Add-on removed from treatment",
        })
      } else {
        // Add association
        const { data, error } = await supabase
          .from("treatment_addon_associations")
          .upsert(
            {
              treatment_id: selectedTreatment.id,
              addon_id: addonId,
              is_active: true,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            {
              onConflict: "treatment_id,addon_id",
            },
          )
          .select()

        if (error) {
          throw error
        }

        // Update local state
        if (data && data[0]) {
          setTreatmentAssociations((prev) => {
            // Remove any existing association first, then add the new one
            const filtered = prev.filter(
              (assoc) => !(assoc.treatment_id === selectedTreatment.id && assoc.addon_id === addonId),
            )
            return [...filtered, data[0]]
          })
        }

        toast({
          title: "Success",
          description: "Add-on added to treatment",
        })
      }

      // Refresh addon counts
      await loadAddonCounts()
    } catch (error) {
      console.error("Error toggling association:", error)
      toast({
        title: "Error",
        description: `Failed to update association: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      })
    }
  }

  const isAddonAssociated = (addonId: string) => {
    return treatmentAssociations.some(
      (assoc) => assoc.treatment_id === selectedTreatment?.id && assoc.addon_id === addonId && assoc.is_active,
    )
  }

  const handleDeleteTreatment = async (id: string) => {
    if (!confirm("Are you sure you want to delete this treatment?")) {
      return
    }

    try {
      const { error } = await supabase.from("treatments").delete().eq("id", id)

      if (error) throw error

      toast({
        title: "Success",
        description: "Treatment deleted successfully",
      })

      onDelete(id)
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())

    return matchesSearch
  })

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Treatments ({treatments.length})</h3>
          <p className="text-sm text-muted-foreground">Manage your clinic's treatment services</p>
        </div>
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
      </div>

      {/* Treatments Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Consent</TableHead>
              <TableHead>Add-ons</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[70px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTreatments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No treatments found. Create your first treatment to get started.
                </TableCell>
              </TableRow>
            ) : (
              filteredTreatments.map((treatment) => (
                <TableRow key={treatment.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{treatment.name}</div>
                      <div className="text-sm text-muted-foreground line-clamp-1">{treatment.description}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {treatment.category ? (
                      <Badge variant="secondary" className="flex items-center gap-1 w-fit">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: treatment.category.color }} />
                        {treatment.category.name}
                      </Badge>
                    ) : (
                      <Badge variant="outline">No Category</Badge>
                    )}
                  </TableCell>
                  <TableCell>{treatment.duration} min</TableCell>
                  <TableCell>${treatment.base_price.toFixed(2)}</TableCell>
                  <TableCell>
                    {treatment.consent_required ? (
                      <Badge variant="destructive">Required</Badge>
                    ) : (
                      <Badge variant="outline">Not Required</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">{addonCounts[treatment.id] || 0} add-ons</Badge>
                      <Button variant="ghost" size="sm" onClick={() => handleManageAddons(treatment)}>
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={treatment.is_active ? "default" : "secondary"}>
                      {treatment.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(treatment)}>
                          <Edit2 className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDeleteTreatment(treatment.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Association Management Dialog */}
      <Dialog open={showAssociationDialog} onOpenChange={setShowAssociationDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Add-ons for {selectedTreatment?.name}</DialogTitle>
            <DialogDescription>Select which add-ons can be offered with this treatment</DialogDescription>
          </DialogHeader>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-sm text-muted-foreground">Loading associations...</div>
            </div>
          ) : (
            <div className="space-y-4">
              {addons.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No add-ons available. Create some add-ons first.
                </div>
              ) : (
                addons
                  .filter((addon) => addon.is_active)
                  .map((addon) => {
                    const isAssociated = isAddonAssociated(addon.id)
                    return (
                      <div key={addon.id} className="flex items-start space-x-3 p-3 border rounded-lg">
                        <Checkbox
                          id={`addon-${addon.id}`}
                          checked={isAssociated}
                          onCheckedChange={(checked) => handleToggleAssociation(addon.id, isAssociated)}
                        />
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center space-x-2">
                            <label htmlFor={`addon-${addon.id}`} className="text-sm font-medium cursor-pointer">
                              {addon.name}
                            </label>
                            <Badge variant="outline">${addon.base_price.toFixed(2)}</Badge>
                            <Badge variant="outline">{addon.duration} min</Badge>
                            {addon.consent_required && (
                              <Badge variant="destructive" className="text-xs">
                                Consent Required
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{addon.description}</p>
                        </div>
                      </div>
                    )
                  })
              )}
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setShowAssociationDialog(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
