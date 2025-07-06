"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Link, Unlink, Search, Plus, DollarSign, Clock, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  associateAddonWithTreatment,
  removeAddonFromTreatment,
  getAvailableAddonsForTreatment,
  type Treatment,
  type TreatmentAddon,
} from "@/lib/treatments"

interface TreatmentAddonManagerProps {
  isOpen: boolean
  onClose: () => void
  treatment: Treatment | null
  onUpdate: () => void
}

export function TreatmentAddonManager({ isOpen, onClose, treatment, onUpdate }: TreatmentAddonManagerProps) {
  const [availableAddons, setAvailableAddons] = useState<TreatmentAddon[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    if (isOpen && treatment) {
      loadAvailableAddons()
    }
  }, [isOpen, treatment])

  const loadAvailableAddons = async () => {
    if (!treatment) return

    try {
      setLoading(true)
      setError(null)
      const addons = await getAvailableAddonsForTreatment(treatment.id)
      setAvailableAddons(addons)
    } catch (error) {
      console.error("Error loading available addons:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to load available add-ons"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAssociateAddon = async (addonId: string) => {
    if (!treatment) return

    try {
      await associateAddonWithTreatment(treatment.id, addonId)
      await loadAvailableAddons()
      onUpdate()
      toast({
        title: "Success",
        description: "Add-on associated with treatment successfully",
      })
    } catch (error) {
      console.error("Error associating addon:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to associate add-on",
        variant: "destructive",
      })
    }
  }

  const handleRemoveAddon = async (addonId: string) => {
    if (!treatment) return

    try {
      await removeAddonFromTreatment(treatment.id, addonId)
      await loadAvailableAddons()
      onUpdate()
      toast({
        title: "Success",
        description: "Add-on removed from treatment successfully",
      })
    } catch (error) {
      console.error("Error removing addon:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to remove add-on",
        variant: "destructive",
      })
    }
  }

  const filteredAvailableAddons = availableAddons.filter(
    (addon) =>
      addon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      addon.description?.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const currentAddons = treatment?.addons || []
  const totalCurrentValue = currentAddons.reduce((sum, addon) => sum + addon.base_price, 0)
  const totalCurrentDuration = currentAddons.reduce((sum, addon) => sum + addon.duration, 0)

  if (!treatment) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link className="h-5 w-5" />
            Manage Add-ons for {treatment.name}
          </DialogTitle>
          <DialogDescription>
            Associate or remove add-ons for this treatment. Add-ons enhance the base treatment with additional services.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Treatment Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Treatment Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Base Price:</span> ${treatment.base_price.toFixed(2)}
                </div>
                <div>
                  <span className="font-medium">Base Duration:</span> {treatment.duration} min
                </div>
                <div>
                  <span className="font-medium">Add-ons Value:</span> ${totalCurrentValue.toFixed(2)}
                </div>
                <div>
                  <span className="font-medium">Add-ons Duration:</span> {totalCurrentDuration} min
                </div>
              </div>
              <Separator className="my-3" />
              <div className="grid grid-cols-2 gap-4 text-sm font-medium">
                <div>
                  <span>Total Price:</span> ${(treatment.base_price + totalCurrentValue).toFixed(2)}
                </div>
                <div>
                  <span>Total Duration:</span> {treatment.duration + totalCurrentDuration} min
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Current Add-ons */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Current Add-ons ({currentAddons.length})</h4>
              </div>

              <ScrollArea className="h-[300px]">
                {currentAddons.length > 0 ? (
                  <div className="space-y-3">
                    {currentAddons.map((addon) => (
                      <Card key={addon.id} className="p-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">{addon.name}</div>
                            {addon.description && (
                              <div className="text-sm text-muted-foreground mt-1 line-clamp-2">{addon.description}</div>
                            )}
                            <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <DollarSign className="h-3 w-3" />
                                {addon.base_price.toFixed(2)}
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {addon.duration} min
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemoveAddon(addon.id)}
                            className="ml-2 shrink-0"
                          >
                            <Unlink className="h-3 w-3 mr-1" />
                            Remove
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-32 text-muted-foreground">
                    <div className="text-center">
                      <Plus className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No add-ons associated</p>
                      <p className="text-xs">Add some from the available list</p>
                    </div>
                  </div>
                )}
              </ScrollArea>
            </div>

            {/* Available Add-ons */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Available Add-ons ({filteredAvailableAddons.length})</h4>
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search available add-ons..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <ScrollArea className="h-[300px]">
                {loading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                  </div>
                ) : filteredAvailableAddons.length > 0 ? (
                  <div className="space-y-3">
                    {filteredAvailableAddons.map((addon) => (
                      <Card key={addon.id} className="p-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">{addon.name}</div>
                            {addon.description && (
                              <div className="text-sm text-muted-foreground mt-1 line-clamp-2">{addon.description}</div>
                            )}
                            <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <DollarSign className="h-3 w-3" />
                                {addon.base_price.toFixed(2)}
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {addon.duration} min
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAssociateAddon(addon.id)}
                            className="ml-2 shrink-0"
                          >
                            <Link className="h-3 w-3 mr-1" />
                            Add
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-32 text-muted-foreground">
                    <div className="text-center">
                      <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">
                        {searchQuery ? "No add-ons match your search" : "All add-ons are already associated"}
                      </p>
                      {searchQuery && <p className="text-xs">Try adjusting your search terms</p>}
                    </div>
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
