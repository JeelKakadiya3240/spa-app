"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Plus,
  PackageIcon,
  Edit2,
  Trash2,
  MoreHorizontal,
  MapPin,
  DollarSign,
  Users,
  Activity,
  Calendar,
  Loader2,
  AlertCircle,
  CheckCircle,
  X,
} from "lucide-react"
import { toast } from "@/hooks/use-toast"
import {
  getPackages,
  createPackage,
  updatePackage,
  deletePackage,
  assignPackageToLocation,
  removePackageFromLocation,
  validatePackageForLocation,
  type Package,
  type CreatePackageData,
  type UpdatePackageData,
} from "@/lib/packages"
import { getTreatments, type Treatment } from "@/lib/treatments"
import { getAllLocations, type Location } from "@/lib/locations"

interface PackageManagementProps {
  onRefresh?: () => void
}

export function PackageManagement({ onRefresh }: PackageManagementProps) {
  const [packages, setPackages] = useState<Package[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [locationDialogOpen, setLocationDialogOpen] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null)
  const [searchTerm, setSearchTerm] = useState("")

  // Form states
  const [packageForm, setPackageForm] = useState({
    name: "",
    description: "",
    total_price: 0,
    expires_months: 6,
    treatments: [] as Array<{ treatment_id: string; quantity: number }>,
  })

  // Location assignment state
  const [assignmentValidation, setAssignmentValidation] = useState<{
    [locationId: string]: {
      canAssign: boolean
      missingTreatments: Array<{ id: string; name: string; base_price: number; duration: number }>
    }
  }>({})

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)

      const [packagesData, treatmentsData, locationsData] = await Promise.all([
        getPackages({ includeStats: true }),
        getTreatments({ isActive: true }),
        getAllLocations(),
      ])

      setPackages(packagesData)
      setTreatments(treatmentsData)

      if (locationsData.success && locationsData.locations) {
        setLocations(locationsData.locations)
      }
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load package data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const resetPackageForm = () => {
    setPackageForm({
      name: "",
      description: "",
      total_price: 0,
      expires_months: 6,
      treatments: [],
    })
    setSelectedPackage(null)
  }

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!packageForm.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Package name is required",
        variant: "destructive",
      })
      return
    }

    if (packageForm.treatments.length === 0) {
      toast({
        title: "Validation Error",
        description: "Package must include at least one treatment",
        variant: "destructive",
      })
      return
    }

    try {
      setCreating(true)

      const packageData: CreatePackageData = {
        name: packageForm.name.trim(),
        description: packageForm.description.trim() || undefined,
        total_price: packageForm.total_price,
        expires_months: packageForm.expires_months,
        treatments: packageForm.treatments,
      }

      await createPackage(packageData)

      toast({
        title: "Package Created",
        description: `${packageForm.name} has been created successfully`,
      })

      resetPackageForm()
      setCreateDialogOpen(false)
      loadData()
      onRefresh?.()
    } catch (error) {
      console.error("Error creating package:", error)
      toast({
        title: "Error Creating Package",
        description: error instanceof Error ? error.message : "Failed to create package",
        variant: "destructive",
      })
    } finally {
      setCreating(false)
    }
  }

  const handleUpdatePackage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedPackage || !packageForm.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Package name is required",
        variant: "destructive",
      })
      return
    }

    try {
      setCreating(true)

      const updateData: UpdatePackageData = {
        name: packageForm.name.trim(),
        description: packageForm.description.trim() || undefined,
        total_price: packageForm.total_price,
        expires_months: packageForm.expires_months,
      }

      await updatePackage(selectedPackage.id, updateData)

      toast({
        title: "Package Updated",
        description: `${packageForm.name} has been updated successfully`,
      })

      resetPackageForm()
      setEditDialogOpen(false)
      loadData()
      onRefresh?.()
    } catch (error) {
      console.error("Error updating package:", error)
      toast({
        title: "Error Updating Package",
        description: error instanceof Error ? error.message : "Failed to update package",
        variant: "destructive",
      })
    } finally {
      setCreating(false)
    }
  }

  const handleEditPackage = (pkg: Package) => {
    setSelectedPackage(pkg)
    setPackageForm({
      name: pkg.name,
      description: pkg.description || "",
      total_price: pkg.total_price,
      expires_months: pkg.expires_months,
      treatments:
        pkg.treatments?.map((pt) => ({
          treatment_id: pt.treatment_id,
          quantity: pt.quantity,
        })) || [],
    })
    setEditDialogOpen(true)
  }

  const handleDeletePackage = async (pkg: Package) => {
    if (!confirm(`Are you sure you want to delete "${pkg.name}"? This action cannot be undone.`)) {
      return
    }

    try {
      await deletePackage(pkg.id)
      toast({
        title: "Package Deleted",
        description: `${pkg.name} has been deleted successfully`,
      })
      loadData()
      onRefresh?.()
    } catch (error) {
      console.error("Error deleting package:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete package",
        variant: "destructive",
      })
    }
  }

  const handleManageLocations = async (pkg: Package) => {
    setSelectedPackage(pkg)

    // Validate package for each location
    const validations: typeof assignmentValidation = {}

    for (const location of locations) {
      try {
        const validation = await validatePackageForLocation(pkg.id, location.id)
        validations[location.id] = validation
      } catch (error) {
        console.error(`Error validating package for location ${location.name}:`, error)
        validations[location.id] = {
          canAssign: false,
          missingTreatments: [],
        }
      }
    }

    setAssignmentValidation(validations)
    setLocationDialogOpen(true)
  }

  const handleToggleLocationAssignment = async (locationId: string, isCurrentlyAssigned: boolean) => {
    if (!selectedPackage) return

    try {
      if (isCurrentlyAssigned) {
        await removePackageFromLocation(selectedPackage.id, locationId)
        toast({
          title: "Success",
          description: "Package removed from location",
        })
      } else {
        await assignPackageToLocation(selectedPackage.id, locationId)
        toast({
          title: "Success",
          description: "Package assigned to location",
        })
      }

      loadData()
    } catch (error) {
      console.error("Error toggling location assignment:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update location assignment",
        variant: "destructive",
      })
    }
  }

  const addTreatmentToPackage = () => {
    if (treatments.length === 0) return

    const firstTreatment = treatments[0]
    setPackageForm((prev) => ({
      ...prev,
      treatments: [...prev.treatments, { treatment_id: firstTreatment.id, quantity: 1 }],
    }))
  }

  const removeTreatmentFromPackage = (index: number) => {
    setPackageForm((prev) => ({
      ...prev,
      treatments: prev.treatments.filter((_, i) => i !== index),
    }))
  }

  const updateTreatmentInPackage = (index: number, field: "treatment_id" | "quantity", value: string | number) => {
    setPackageForm((prev) => ({
      ...prev,
      treatments: prev.treatments.map((treatment, i) => (i === index ? { ...treatment, [field]: value } : treatment)),
    }))
  }

  const filteredPackages = packages.filter(
    (pkg) =>
      pkg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pkg.description?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const calculatePackageValue = (treatments: Array<{ treatment_id: string; quantity: number }>) => {
    return treatments.reduce((total, pt) => {
      const treatment = treatments.find((t) => t.treatment_id === pt.treatment_id)
      return total + (treatment ? 0 : 0) // We'll need to get treatment prices
    }, 0)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Package Management</h2>
          <p className="text-muted-foreground">Create and manage treatment packages for client memberships</p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetPackageForm}>
              <Plus className="mr-2 h-4 w-4" />
              Create Package
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Package</DialogTitle>
              <DialogDescription>
                Create a treatment package that clients can purchase as a membership
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreatePackage} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="package-name">Package Name *</Label>
                  <Input
                    id="package-name"
                    value={packageForm.name}
                    onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })}
                    placeholder="e.g., Glow Starter Package"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="package-price">Total Price ($) *</Label>
                  <Input
                    id="package-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={packageForm.total_price}
                    onChange={(e) =>
                      setPackageForm({ ...packageForm, total_price: Number.parseFloat(e.target.value) || 0 })
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="package-description">Description</Label>
                <Textarea
                  id="package-description"
                  value={packageForm.description}
                  onChange={(e) => setPackageForm({ ...packageForm, description: e.target.value })}
                  placeholder="Describe what's included in this package..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="expires-months">Expires After (months)</Label>
                <Select
                  value={packageForm.expires_months.toString()}
                  onValueChange={(value) => setPackageForm({ ...packageForm, expires_months: Number.parseInt(value) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3">3 months</SelectItem>
                    <SelectItem value="6">6 months</SelectItem>
                    <SelectItem value="12">12 months</SelectItem>
                    <SelectItem value="24">24 months</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Included Treatments *</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addTreatmentToPackage}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Treatment
                  </Button>
                </div>

                {packageForm.treatments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                    <PackageIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No treatments added yet</p>
                    <p className="text-sm">Click "Add Treatment" to get started</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {packageForm.treatments.map((treatment, index) => (
                      <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                        <div className="flex-1">
                          <Select
                            value={treatment.treatment_id}
                            onValueChange={(value) => updateTreatmentInPackage(index, "treatment_id", value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select treatment" />
                            </SelectTrigger>
                            <SelectContent>
                              {treatments.map((t) => (
                                <SelectItem key={t.id} value={t.id}>
                                  <div className="flex items-center gap-2">
                                    <span>{t.name}</span>
                                    <Badge variant="outline">${t.base_price}</Badge>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="w-20">
                          <Input
                            type="number"
                            min="1"
                            value={treatment.quantity}
                            onChange={(e) =>
                              updateTreatmentInPackage(index, "quantity", Number.parseInt(e.target.value) || 1)
                            }
                            placeholder="Qty"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeTreatmentFromPackage(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={creating}>
                  {creating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Package"
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-sm">
          <Input
            placeholder="Search packages..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Packages Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredPackages.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <PackageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">No packages found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? "No packages match your search." : "Create your first package to get started."}
            </p>
            {!searchTerm && (
              <Button onClick={() => setCreateDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Package
              </Button>
            )}
          </div>
        ) : (
          filteredPackages.map((pkg) => (
            <Card key={pkg.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <PackageIcon className="h-5 w-5" />
                      {pkg.name}
                    </CardTitle>
                    <CardDescription className="mt-1">{pkg.description || "No description provided"}</CardDescription>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEditPackage(pkg)}>
                        <Edit2 className="mr-2 h-4 w-4" />
                        Edit Package
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleManageLocations(pkg)}>
                        <MapPin className="mr-2 h-4 w-4" />
                        Manage Locations
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDeletePackage(pkg)} className="text-destructive">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Package
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Package Details */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-green-600" />
                    <span className="font-medium">${pkg.total_price}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-blue-600" />
                    <span>{pkg.expires_months} months</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-purple-600" />
                    <span>{pkg.treatments?.length || 0} treatments</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-orange-600" />
                    <span>{pkg.active_sessions || 0} active</span>
                  </div>
                </div>

                {/* Status */}
                <div className="flex items-center justify-between">
                  <Badge variant={pkg.is_active ? "default" : "secondary"}>
                    {pkg.is_active ? "Active" : "Inactive"}
                  </Badge>
                  <Badge variant="outline">{pkg.locations?.length || 0} locations</Badge>
                </div>

                {/* Treatments Preview */}
                {pkg.treatments && pkg.treatments.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-muted-foreground">INCLUDED TREATMENTS</Label>
                    <div className="space-y-1">
                      {pkg.treatments.slice(0, 3).map((pt) => (
                        <div key={pt.id} className="flex items-center justify-between text-sm">
                          <span className="truncate">{pt.treatment?.name || "Unknown Treatment"}</span>
                          <Badge variant="outline" className="text-xs">
                            {pt.quantity}x
                          </Badge>
                        </div>
                      ))}
                      {pkg.treatments.length > 3 && (
                        <div className="text-xs text-muted-foreground">
                          +{pkg.treatments.length - 3} more treatments
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Edit Package Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Package</DialogTitle>
            <DialogDescription>Update package information</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdatePackage} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-package-name">Package Name *</Label>
                <Input
                  id="edit-package-name"
                  value={packageForm.name}
                  onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })}
                  placeholder="e.g., Glow Starter Package"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-package-price">Total Price ($) *</Label>
                <Input
                  id="edit-package-price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={packageForm.total_price}
                  onChange={(e) =>
                    setPackageForm({ ...packageForm, total_price: Number.parseFloat(e.target.value) || 0 })
                  }
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-package-description">Description</Label>
              <Textarea
                id="edit-package-description"
                value={packageForm.description}
                onChange={(e) => setPackageForm({ ...packageForm, description: e.target.value })}
                placeholder="Describe what's included in this package..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-expires-months">Expires After (months)</Label>
              <Select
                value={packageForm.expires_months.toString()}
                onValueChange={(value) => setPackageForm({ ...packageForm, expires_months: Number.parseInt(value) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 months</SelectItem>
                  <SelectItem value="6">6 months</SelectItem>
                  <SelectItem value="12">12 months</SelectItem>
                  <SelectItem value="24">24 months</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Package"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Location Management Dialog */}
      <Dialog open={locationDialogOpen} onOpenChange={setLocationDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Package Locations</DialogTitle>
            <DialogDescription>
              Assign "{selectedPackage?.name}" to locations. Packages can only be assigned to locations that have all
              required treatments.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {locations.map((location) => {
              const isAssigned =
                selectedPackage?.locations?.some((pl) => pl.location_id === location.id && pl.is_active) || false
              const validation = assignmentValidation[location.id]
              const canAssign = validation?.canAssign ?? true
              const missingTreatments = validation?.missingTreatments || []

              return (
                <Card key={location.id} className={`${canAssign ? "" : "border-yellow-200 bg-yellow-50"}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-medium">{location.name}</h4>
                          <Badge variant="outline">
                            {location.city}, {location.state}
                          </Badge>
                          {isAssigned && (
                            <Badge variant="default" className="bg-green-600">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Assigned
                            </Badge>
                          )}
                        </div>

                        {!canAssign && missingTreatments.length > 0 && (
                          <div className="mt-2 p-3 bg-yellow-100 border border-yellow-200 rounded-md">
                            <div className="flex items-center gap-2 mb-2">
                              <AlertCircle className="h-4 w-4 text-yellow-600" />
                              <span className="text-sm font-medium text-yellow-800">Missing Required Treatments</span>
                            </div>
                            <div className="space-y-1">
                              {missingTreatments.map((treatment) => (
                                <div
                                  key={treatment.id}
                                  className="text-xs text-yellow-700 flex items-center justify-between"
                                >
                                  <span>{treatment.name}</span>
                                  <span>
                                    ${treatment.base_price} • {treatment.duration}min
                                  </span>
                                </div>
                              ))}
                            </div>
                            <p className="text-xs text-yellow-600 mt-2">
                              Add these treatments to this location first, or assign the package anyway (clients won't
                              be able to book until treatments are added).
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Switch
                          checked={isAssigned}
                          onCheckedChange={() => handleToggleLocationAssignment(location.id, isAssigned)}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <div className="flex justify-end">
            <Button onClick={() => setLocationDialogOpen(false)}>Done</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
