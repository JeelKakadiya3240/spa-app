"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Users, MapPin } from "lucide-react"

interface BulkActionsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedUsers: string[]
  locations: any[]
  onAction: (action: string, data: any) => void
}

export function BulkActionsDialog({ open, onOpenChange, selectedUsers, locations, onAction }: BulkActionsDialogProps) {
  const [selectedAction, setSelectedAction] = useState("")
  const [selectedLocation, setSelectedLocation] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleExecute = async () => {
    if (!selectedAction) return

    setIsLoading(true)
    try {
      if (selectedAction === "assign_location" && selectedLocation) {
        await onAction("assign_location", { locationId: selectedLocation })
      }
    } finally {
      setIsLoading(false)
      onOpenChange(false)
      setSelectedAction("")
      setSelectedLocation("")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Bulk Actions
          </DialogTitle>
          <DialogDescription>Perform actions on {selectedUsers.length} selected users</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <Badge variant="secondary">{selectedUsers.length} users selected</Badge>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Action</label>
            <Select value={selectedAction} onValueChange={setSelectedAction}>
              <SelectTrigger>
                <SelectValue placeholder="Select an action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="assign_location">Assign to Location</SelectItem>
                <SelectItem value="remove_location">Remove from Location</SelectItem>
                <SelectItem value="activate">Activate Users</SelectItem>
                <SelectItem value="deactivate">Deactivate Users</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {selectedAction === "assign_location" && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Location</label>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a location" />
                </SelectTrigger>
                <SelectContent>
                  {locations
                    .filter((loc) => loc.is_active)
                    .map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4" />
                          <span>{location.name}</span>
                          {location.city && <span className="text-gray-500">• {location.city}</span>}
                        </div>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleExecute}
              disabled={!selectedAction || (selectedAction === "assign_location" && !selectedLocation) || isLoading}
            >
              {isLoading ? "Processing..." : "Execute"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
