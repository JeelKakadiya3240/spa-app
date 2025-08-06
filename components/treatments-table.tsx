"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Edit, Trash2, Clock, DollarSign, MapPin, AlertCircle, CheckCircle, Eye, RefreshCw, Package, Plus } from 'lucide-react'
import { toast } from "@/hooks/use-toast"

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  treatment_categories: string
  is_active: boolean
  consent_required: boolean
  consent_text?: string
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
    icon?: string
  }
  location_settings?: {
    location_id: string
    location_name: string
    custom_price?: number
    is_available: boolean
  }[]
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  is_active: boolean
}

interface TreatmentsTableProps {
  treatments: Treatment[]
  onEdit: (treatment: Treatment) => void
  onDelete: (treatmentId: string) => void
  addons: TreatmentAddon[]
  onRefresh: () => void
}

export function TreatmentsTable({ 
  treatments, 
  onEdit, 
  onDelete, 
  addons, 
  onRefresh 
}: TreatmentsTableProps) {
  const [viewingTreatment, setViewingTreatment] = useState<Treatment | null>(null)
  const [deletingTreatment, setDeletingTreatment] = useState<Treatment | null>(null)

  const handleDelete = (treatment: Treatment) => {
    setDeletingTreatment(treatment)
  }

  const confirmDelete = () => {
    if (deletingTreatment) {
      onDelete(deletingTreatment.id)
      setDeletingTreatment(null)
    }
  }

  const getLocationAvailability = (treatment: Treatment) => {
    const available = treatment.location_settings?.filter(ls => ls.is_available) || []
    const total = treatment.location_settings?.length || 0
    return { available: available.length, total }
  }

  const getPriceRange = (treatment: Treatment) => {
    const prices = [treatment.base_price]
    treatment.location_settings?.forEach(ls => {
      if (ls.is_available && ls.custom_price) {
        prices.push(ls.custom_price)
      }
    })
    
    const min = Math.min(...prices)
    const max = Math.max(...prices)
    
    if (min === max) {
      return `$${min}`
    }
    return `$${min} - $${max}`
  }

  if (treatments.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Package className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No treatments found</h3>
          <p className="text-muted-foreground text-center mb-4">
            Get started by creating your first treatment service
          </p>
          <Button onClick={onRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Treatments ({treatments.length})
              </CardTitle>
              <CardDescription>
                Manage your spa treatment services and their availability
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={onRefresh}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Treatment</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Clock className="h-4 w-4" />
                      Duration
                    </div>
                  </TableHead>
                  <TableHead className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <DollarSign className="h-4 w-4" />
                      Price
                    </div>
                  </TableHead>
                  <TableHead className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <MapPin className="h-4 w-4" />
                      Locations
                    </div>
                  </TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {treatments.map((treatment) => {
                  const locationAvailability = getLocationAvailability(treatment)
                  const priceRange = getPriceRange(treatment)
                  
                  return (
                    <TableRow key={treatment.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{treatment.name}</div>
                          <div className="text-sm text-muted-foreground max-w-xs truncate">
                            {treatment.description}
                          </div>
                          {treatment.consent_required && (
                            <Badge variant="outline" className="mt-1 text-xs text-orange-600 border-orange-200">
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Consent Required
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {treatment.category ? (
                          <Badge 
                            variant="outline" 
                            className="text-xs"
                            style={{ 
                              borderColor: treatment.category.color + '40',
                              color: treatment.category.color 
                            }}
                          >
                            <div 
                              className="w-2 h-2 rounded-full mr-1" 
                              style={{ backgroundColor: treatment.category.color }}
                            />
                            {treatment.category.name}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center font-mono">
                        {treatment.duration} min
                      </TableCell>
                      <TableCell className="text-center font-mono">
                        {priceRange}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-sm">
                            {locationAvailability.available}/{locationAvailability.total}
                          </span>
                          {locationAvailability.available > 0 ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <AlertCircle className="h-4 w-4 text-orange-500" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={treatment.is_active ? "default" : "secondary"}>
                          {treatment.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setViewingTreatment(treatment)}
                            title="View details"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onEdit(treatment)}
                            title="Edit treatment"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(treatment)}
                            className="text-red-600"
                            title="Delete treatment"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* View Treatment Dialog */}
      <Dialog open={!!viewingTreatment} onOpenChange={() => setViewingTreatment(null)}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              {viewingTreatment?.name}
            </DialogTitle>
            <DialogDescription>
              Treatment details and location availability
            </DialogDescription>
          </DialogHeader>

          {viewingTreatment && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium mb-2">Description</h4>
                <p className="text-sm text-muted-foreground">
                  {viewingTreatment.description || "No description provided"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium mb-2">Duration</h4>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{viewingTreatment.duration} minutes</span>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium mb-2">Base Price</h4>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <span>${viewingTreatment.base_price}</span>
                  </div>
                </div>
              </div>

              {viewingTreatment.category && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Category</h4>
                  <Badge 
                    variant="outline"
                    style={{ 
                      borderColor: viewingTreatment.category.color + '40',
                      color: viewingTreatment.category.color 
                    }}
                  >
                    <div 
                      className="w-2 h-2 rounded-full mr-1" 
                      style={{ backgroundColor: viewingTreatment.category.color }}
                    />
                    {viewingTreatment.category.name}
                  </Badge>
                </div>
              )}

              {viewingTreatment.consent_required && (
                <div>
                  <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-orange-500" />
                    Consent Required
                  </h4>
                  <Alert>
                    <AlertDescription>
                      {viewingTreatment.consent_text || "Consent form required but no text provided"}
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              <div>
                <h4 className="text-sm font-medium mb-2">Location Availability</h4>
                <div className="space-y-2">
                  {viewingTreatment.location_settings?.map((setting) => (
                    <div key={setting.location_id} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{setting.location_name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {setting.custom_price && (
                          <span className="text-sm font-mono">${setting.custom_price}</span>
                        )}
                        <Badge variant={setting.is_available ? "default" : "secondary"}>
                          {setting.is_available ? "Available" : "Unavailable"}
                        </Badge>
                      </div>
                    </div>
                  )) || (
                    <p className="text-sm text-muted-foreground">No location settings configured</p>
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingTreatment(null)}>
              Close
            </Button>
            {viewingTreatment && (
              <Button onClick={() => {
                onEdit(viewingTreatment)
                setViewingTreatment(null)
              }}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Treatment
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingTreatment} onOpenChange={() => setDeletingTreatment(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              Delete Treatment
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deletingTreatment?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This will remove the treatment from all locations and cancel any future appointments.
            </AlertDescription>
          </Alert>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingTreatment(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Treatment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
