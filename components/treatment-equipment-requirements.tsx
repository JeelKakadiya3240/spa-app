"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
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
import { Plus, Trash2, Settings, Star, AlertTriangle } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import type { Equipment } from "@/types/rooms"

interface TreatmentEquipmentRequirement {
  id: string
  treatment_id: string
  equipment_id: string
  is_required: boolean
  is_primary: boolean
  equipment: Equipment
}

interface TreatmentEquipmentRequirementsProps {
  treatmentId: string
  treatmentName: string
  onUpdate?: () => void
}

export default function TreatmentEquipmentRequirements({
  treatmentId,
  treatmentName,
  onUpdate,
}: TreatmentEquipmentRequirementsProps) {
  const [requirements, setRequirements] = useState<TreatmentEquipmentRequirement[]>([])
  const [availableEquipment, setAvailableEquipment] = useState<Equipment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Dialog states
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false)
  const [selectedRequirement, setSelectedRequirement] = useState<TreatmentEquipmentRequirement | null>(null)
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fetchData()
  }, [treatmentId])

  const fetchData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [requirementsRes, equipmentRes] = await Promise.all([
        fetch(`/api/treatments/${treatmentId}/equipment`),
        fetch("/api/equipment"),
      ])

      if (!requirementsRes.ok || !equipmentRes.ok) {
        throw new Error("Failed to fetch data")
      }

      const [requirementsData, equipmentData] = await Promise.all([requirementsRes.json(), equipmentRes.json()])

      setRequirements(requirementsData.requirements || [])
      setAvailableEquipment(equipmentData.equipment || [])
    } catch (err: any) {
      console.error("Error fetching data:", err)
      setError(err.message || "Failed to load data")
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddRequirement = async () => {
    if (!selectedEquipmentId) return
    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/treatments/${treatmentId}/equipment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          equipment_id: selectedEquipmentId,
          is_required: true,
          is_primary: false,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to add equipment requirement")
      }

      toast({
        title: "Success",
        description: "Equipment requirement added successfully",
      })

      setAddDialogOpen(false)
      setSelectedEquipmentId("")
      await fetchData()
      onUpdate?.()
    } catch (error: any) {
      console.error("Error adding requirement:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to add equipment requirement",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateRequirement = async (
    requirement: TreatmentEquipmentRequirement,
    updates: { is_required?: boolean; is_primary?: boolean },
  ) => {
    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/treatments/${treatmentId}/equipment`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          equipment_id: requirement.equipment_id,
          is_required: updates.is_required ?? requirement.is_required,
          is_primary: updates.is_primary ?? requirement.is_primary,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to update equipment requirement")
      }

      toast({
        title: "Success",
        description: "Equipment requirement updated successfully",
      })

      await fetchData()
      onUpdate?.()
    } catch (error: any) {
      console.error("Error updating requirement:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to update equipment requirement",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRemoveRequirement = async () => {
    if (!selectedRequirement) return
    setIsSubmitting(true)

    try {
      const response = await fetch(
        `/api/treatments/${treatmentId}/equipment?equipment_id=${selectedRequirement.equipment_id}`,
        {
          method: "DELETE",
        },
      )

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to remove equipment requirement")
      }

      toast({
        title: "Success",
        description: "Equipment requirement removed successfully",
      })

      setRemoveDialogOpen(false)
      setSelectedRequirement(null)
      await fetchData()
      onUpdate?.()
    } catch (error: any) {
      console.error("Error removing requirement:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to remove equipment requirement",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getUnassignedEquipment = () => {
    const assignedIds = requirements.map((req) => req.equipment_id)
    return availableEquipment.filter((eq) => !assignedIds.includes(eq.id))
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <AlertTriangle className="h-6 w-6 text-destructive mx-auto mb-2" />
          <p className="text-destructive text-sm">{error}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Equipment Requirements
            </CardTitle>
            <CardDescription>Manage equipment required for "{treatmentName}" treatment</CardDescription>
          </div>
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Add Requirement
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Equipment Requirement</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Equipment</label>
                  <Select value={selectedEquipmentId} onValueChange={setSelectedEquipmentId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose equipment..." />
                    </SelectTrigger>
                    <SelectContent>
                      {getUnassignedEquipment().map((equipment) => (
                        <SelectItem key={equipment.id} value={equipment.id}>
                          <div>
                            <div className="font-medium">{equipment.name}</div>
                            {equipment.description && (
                              <div className="text-xs text-muted-foreground">{equipment.description}</div>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                      {getUnassignedEquipment().length === 0 && (
                        <SelectItem value="none" disabled>
                          All equipment already assigned
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setAddDialogOpen(false)
                      setSelectedEquipmentId("")
                    }}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleAddRequirement} disabled={!selectedEquipmentId || isSubmitting}>
                    {isSubmitting ? "Adding..." : "Add Requirement"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {requirements.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Settings className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No equipment requirements defined</p>
            <p className="text-sm">Add equipment requirements to specify what this treatment needs</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Equipment</TableHead>
                <TableHead>Required</TableHead>
                <TableHead>Primary</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requirements.map((requirement) => (
                <TableRow key={requirement.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {requirement.is_primary && <Star className="h-4 w-4 text-yellow-500" />}
                      <div>
                        <div className="font-medium">{requirement.equipment.name}</div>
                        {requirement.equipment.description && (
                          <div className="text-sm text-muted-foreground line-clamp-1">
                            {requirement.equipment.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={requirement.is_required}
                      onCheckedChange={(checked) => handleUpdateRequirement(requirement, { is_required: checked })}
                      disabled={isSubmitting}
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={requirement.is_primary}
                      onCheckedChange={(checked) => handleUpdateRequirement(requirement, { is_primary: checked })}
                      disabled={isSubmitting}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedRequirement(requirement)
                        setRemoveDialogOpen(true)
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {/* Remove Requirement Dialog */}
      <AlertDialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Equipment Requirement</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove the requirement for "{selectedRequirement?.equipment.name}"? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveRequirement} disabled={isSubmitting}>
              {isSubmitting ? "Removing..." : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
