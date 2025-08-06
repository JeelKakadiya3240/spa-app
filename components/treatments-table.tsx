"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Eye, Edit, Trash2, MapPin, Clock, DollarSign, AlertCircle, CheckCircle, RefreshCw, Package } from 'lucide-react'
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

  const getPriceDisplay = (treatment: Treatment) => {
    const locationPrices = treatment.location_settings
      ?.filter(ls => ls.is_available && ls.custom_price)
      ?.map(ls => ls.custom_price!) || []

    if (locationPrices.length === 0) {
      return `$${treatment.base_price}`
    }

    const allPrices = [treatment.base_price, ...locationPrices]
    const minPrice = Math.min(...allPrices)
    const maxPrice = Math.max(...allPrices)

    if (minPrice === maxPrice) {
      return `$${minPrice}`
    }

    return `$${minPrice} - $${maxPrice}`
  }

  const getAvailableLocations = (treatment: Treatment) => {
    return treatment.location_settings?.filter(ls => ls.is_available) || []
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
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
          {treatments.length === 0 ? (
            <div className="text-center py-8">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-muted-foreground mb-2">No treatments found</h3>
              <p className="text-sm text-muted-foreground">
                Create your first treatment to get started.
              </p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Treatment</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Locations</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {treatments.map((treatment) => {
                    const availableLocations = getAvailableLocations(treatment)
                    
                    return (
                      <TableRow key={treatment.id}>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="font-medium">{treatment.name}</div>
                            <div className="text-sm text-muted-foreground line-clamp-2">
                              {treatment.description}
                            </div>
                            {treatment.consent_required && (
                              <Badge variant="outline" className="text-orange-600 border-orange-600">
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
                              style={{ 
                                borderColor: treatment.category.color,
                                color: treatment.category.color 
                              }}
                            >
                              {treatment.category.name}
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Uncategorized</Badge>
                          )}
                        </TableCell>
                        
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            {treatment.duration} min
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            {getPriceDisplay(treatment)}
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {availableLocations.length === 0 ? (
                              <Badge variant="secondary" className="text-xs">
                                No locations
                              </Badge>
                            ) : availableLocations.length <= 2 ? (
                              availableLocations.map((location) => (
                                <Badge key={location.location_id} variant="outline" className="text-xs">
                                  <MapPin className="h-3 w-3 mr-1" />
                                  {location.location_name}
                                  {location.custom_price && (
                                    <span className="ml-1">${location.custom_price}</span>
                                  )}
                                </Badge>
                              ))
                            ) : (
                              <Badge variant="outline" className="text-xs">
                                <MapPin className="h-3 w-3 mr-1" />
                                {availableLocations.length} locations
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <Badge 
                            variant={treatment.is_active ? "default" : "secondary"}
                            className="flex items-center gap-1 w-fit"
                          >
                            {treatment.is_active ? (
                              <CheckCircle className="h-3 w-3" />
                            ) : (
                              <AlertCircle className="h-3 w-3" />
                            )}
                            {treatment.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setViewingTreatment(treatment)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onEdit(treatment)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(treatment)}
                              className="text-red-600 hover:text-red-700"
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
          )}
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">Basic Information</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Duration:</span>
                      <span>{viewingTreatment.duration} minutes</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Base Price:</span>
                      <span>${viewingTreatment.base_price}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Category:</span>
                      <span>{viewingTreatment.category?.name || "Uncategorized"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Status:</span>
                      <Badge variant={viewingTreatment.is_active ? "default" : "secondary"}>
                        {viewingTreatment.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Requirements</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Consent Required:</span>
                      <Badge variant={viewingTreatment.consent_required ? "outline" : "secondary"}>
                        {viewingTreatment.consent_required ? "Yes" : "No"}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-2">Description</h4>
                <p className="text-sm text-muted-foreground">
                  {viewingTreatment.description || "No description provided."}
                </p>
              </div>
              
              {viewingTreatment.consent_required && viewingTreatment.consent_text && (
                <div>
                  <h4 className="font-medium mb-2">Consent Text</h4>
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      {viewingTreatment.consent_text}
                    </AlertDescription>
                  </Alert>
                </div>
              )}
              
              <div>
                <h4 className="font-medium mb-2">Location Availability</h4>
                <div className="space-y-2">
                  {getAvailableLocations(viewingTreatment).length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Not available at any locations.
                    </p>
                  ) : (
                    getAvailableLocations(viewingTreatment).map((location) => (
                      <div key={location.location_id} className="flex items-center justify-between p-2 border rounded">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{location.location_name}</span>
                        </div>
                        <div className="text-sm">
                          {location.custom_price ? (
                            <span className="font-medium">${location.custom_price}</span>
                          ) : (
                            <span className="text-muted-foreground">
                              ${viewingTreatment.base_price} (base)
                            </span>
                          )}
                        </div>
                      </div>
                    ))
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
            <DialogTitle>Delete Treatment</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deletingTreatment?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This will deactivate the treatment and make it unavailable for booking.
            </AlertDescription>
          </Alert>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingTreatment(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete Treatment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
