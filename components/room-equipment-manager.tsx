"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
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
import { Plus, Trash2, Package, Wrench, AlertTriangle } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import type { Equipment, RoomEquipment } from "@/types/rooms"

interface RoomEquipmentManagerProps {
  roomId: string
  roomName: string
  onUpdate?: () => void
}

export default function RoomEquipmentManager({ roomId, roomName, onUpdate }: RoomEquipmentManagerProps) {
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [roomEquipment, setRoomEquipment] = useState<RoomEquipment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Add equipment form
  const [selectedEquipmentId, setSelectedEquipmentId] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [isBuiltIn, setIsBuiltIn] = useState(true)

  // Delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [equipmentToDelete, setEquipmentToDelete] = useState<RoomEquipment | null>(null)

  useEffect(() => {
    fetchData()
  }, [roomId])

  const fetchData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [equipmentRes, roomEquipmentRes] = await Promise.all([
        fetch("/api/equipment"),
        fetch(`/api/rooms/${roomId}/equipment`),
      ])

      if (!equipmentRes.ok || !roomEquipmentRes.ok) {
        throw new Error("Failed to fetch data")
      }

      const [equipmentData, roomEquipmentData] = await Promise.all([equipmentRes.json(), roomEquipmentRes.json()])

      setEquipment(equipmentData.equipment || [])
      setRoomEquipment(roomEquipmentData.roomEquipment || [])
    } catch (err: any) {
      console.error("Error fetching data:", err)
      setError(err.message || "Failed to load data")
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddEquipment = async () => {
    if (!selectedEquipmentId) {
      toast({
        title: "Error",
        description: "Please select equipment to add",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/rooms/${roomId}/equipment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          equipment_id: selectedEquipmentId,
          quantity,
          is_built_in: isBuiltIn,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to add equipment")
      }

      toast({
        title: "Success",
        description: "Equipment added successfully",
      })

      // Reset form
      setSelectedEquipmentId("")
      setQuantity(1)
      setIsBuiltIn(true)

      await fetchData()
      onUpdate?.()
    } catch (error: any) {
      console.error("Error adding equipment:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to add equipment",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRemoveEquipment = async () => {
    if (!equipmentToDelete) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/rooms/${roomId}/equipment`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          equipment_id: equipmentToDelete.equipment_id,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to remove equipment")
      }

      toast({
        title: "Success",
        description: "Equipment removed successfully",
      })

      setDeleteDialogOpen(false)
      setEquipmentToDelete(null)
      await fetchData()
      onUpdate?.()
    } catch (error: any) {
      console.error("Error removing equipment:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to remove equipment",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getAvailableEquipment = () => {
    const assignedEquipmentIds = roomEquipment.map((re) => re.equipment_id)
    return equipment.filter((eq) => !assignedEquipmentIds.includes(eq.id))
  }

  const openDeleteDialog = (roomEquip: RoomEquipment) => {
    setEquipmentToDelete(roomEquip)
    setDeleteDialogOpen(true)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <AlertTriangle className="h-8 w-8 text-destructive mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">Error Loading Equipment</h3>
        <p className="text-muted-foreground mb-4">{error}</p>
        <Button onClick={fetchData}>Try Again</Button>
      </div>
    )
  }

  const availableEquipment = getAvailableEquipment()

  return (
    <div className="space-y-6">
      {/* Add Equipment Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Add Equipment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Equipment</Label>
              <Select value={selectedEquipmentId} onValueChange={setSelectedEquipmentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select equipment" />
                </SelectTrigger>
                <SelectContent>
                  {availableEquipment.map((eq) => (
                    <SelectItem key={eq.id} value={eq.id}>
                      {eq.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(Number.parseInt(e.target.value) || 1)}
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <div className="flex items-center space-x-2 pt-2">
                <Switch checked={isBuiltIn} onCheckedChange={setIsBuiltIn} />
                <span className="text-sm">{isBuiltIn ? "Built-in" : "Portable"}</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label>&nbsp;</Label>
              <Button onClick={handleAddEquipment} disabled={!selectedEquipmentId || isSubmitting} className="w-full">
                {isSubmitting ? "Adding..." : "Add Equipment"}
              </Button>
            </div>
          </div>
          {availableEquipment.length === 0 && (
            <p className="text-sm text-muted-foreground mt-4">
              All available equipment has been assigned to this room.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Current Equipment */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Current Equipment ({roomEquipment.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {roomEquipment.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Wrench className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No equipment assigned</p>
              <p className="text-sm">Add equipment to get started</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Equipment</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Portable</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roomEquipment.map((roomEquip) => (
                  <TableRow key={roomEquip.id}>
                    <TableCell>
                      <div className="font-medium">{roomEquip.equipment.name}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-muted-foreground">
                        {roomEquip.equipment.description || "No description"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={roomEquip.is_built_in ? "default" : "secondary"}>
                        {roomEquip.is_built_in ? "Built-in" : "Portable"}
                      </Badge>
                    </TableCell>
                    <TableCell>{roomEquip.quantity}</TableCell>
                    <TableCell>
                      <Badge variant={roomEquip.equipment.is_portable ? "default" : "secondary"}>
                        {roomEquip.equipment.is_portable ? "Yes" : "No"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => openDeleteDialog(roomEquip)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Equipment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove "{equipmentToDelete?.equipment.name}" from {roomName}? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveEquipment} disabled={isSubmitting}>
              {isSubmitting ? "Removing..." : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
