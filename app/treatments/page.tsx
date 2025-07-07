"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Plus,
  Edit2,
  Trash2,
  DollarSign,
  Clock,
  MapPin,
  AlertCircle,
  Settings,
  TestTube,
  Building2,
} from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { getAllTreatments, createTreatment, updateTreatment, deleteTreatment } from "@/lib/treatments"
import { getAllLocations } from "@/lib/locations"
import { TreatmentSystemTester } from "@/components/treatment-system-tester"
import { LocationSystemTester } from "@/components/location-system-tester"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  category: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface Location {
  id: string
  name: string
  city: string
  state: string
  is_active: boolean
}

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    base_price: 0,
    duration: 60,
    category: "",
    is_active: true,
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    setError(null)

    try {
      const [treatmentsResult, locationsResult] = await Promise.all([getAllTreatments(), getAllLocations()])

      if (treatmentsResult.error) {
        throw new Error(treatmentsResult.error)
      }

      if (locationsResult.error) {
        throw new Error(locationsResult.error)
      }

      setTreatments(treatmentsResult.treatments || [])
      setLocations(locationsResult.locations || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTreatment = async () => {
    try {
      const result = await createTreatment(formData)
      if (result.error) {
        throw new Error(result.error)
      }

      await loadData()
      setIsCreateDialogOpen(false)
      resetForm()
      toast({
        title: "Success",
        description: "Treatment created successfully",
      })
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to create treatment",
        variant: "destructive",
      })
    }
  }

  const handleUpdateTreatment = async () => {
    if (!selectedTreatment) return

    try {
      const result = await updateTreatment(selectedTreatment.id, formData)
      if (result.error) {
        throw new Error(result.error)
      }

      await loadData()
      setIsEditDialogOpen(false)
      setSelectedTreatment(null)
      resetForm()
      toast({
        title: "Success",
        description: "Treatment updated successfully",
      })
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update treatment",
        variant: "destructive",
      })
    }
  }

  const handleDeleteTreatment = async (treatmentId: string) => {
    if (!confirm("Are you sure you want to delete this treatment?")) return

    try {
      const result = await deleteTreatment(treatmentId)
      if (result.error) {
        throw new Error(result.error)
      }

      await loadData()
      toast({
        title: "Success",
        description: "Treatment deleted successfully",
      })
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      base_price: 0,
      duration: 60,
      category: "",
      is_active: true,
    })
  }

  const openEditDialog = (treatment: Treatment) => {
    setSelectedTreatment(treatment)
    setFormData({
      name: treatment.name,
      description: treatment.description,
      base_price: treatment.base_price,
      duration: treatment.duration,
      category: treatment.category,
      is_active: treatment.is_active,
    })
    setIsEditDialogOpen(true)
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || treatment.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const categories = [...new Set(treatments.map((t) => t.category))].filter(Boolean)

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading treatments...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Treatment Management</h1>
          <p className="text-gray-600">Manage treatments and configure them for specific locations</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Add Treatment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Treatment</DialogTitle>
              <DialogDescription>Add a new treatment to your system</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Treatment name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Treatment description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="base_price">Base Price ($)</Label>
                  <Input
                    id="base_price"
                    type="number"
                    step="0.01"
                    value={formData.base_price}
                    onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <Input
                    id="duration"
                    type="number"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 60 })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="Treatment category"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateTreatment}>Create Treatment</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Treatments ({filteredTreatments.length})</TabsTrigger>
          <TabsTrigger value="locations">Location Management ({locations.length})</TabsTrigger>
          <TabsTrigger value="test-treatments">Test Treatments</TabsTrigger>
          <TabsTrigger value="test-locations">Test Locations</TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search treatments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Treatments Grid */}
          {filteredTreatments.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-gray-500">
                No treatments found matching your criteria.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredTreatments.map((treatment) => (
                <Card key={treatment.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{treatment.name}</CardTitle>
                        <CardDescription>{treatment.description}</CardDescription>
                      </div>
                      <Badge variant={treatment.is_active ? "default" : "secondary"}>
                        {treatment.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-4 w-4 text-green-600" />
                        <span className="font-medium">${treatment.base_price}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4 text-blue-600" />
                        <span>{treatment.duration} min</span>
                      </div>
                    </div>
                    {treatment.category && (
                      <Badge variant="outline" className="text-xs">
                        {treatment.category}
                      </Badge>
                    )}
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEditDialog(treatment)}>
                        <Edit2 className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteTreatment(treatment.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="locations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Location Treatment Management
              </CardTitle>
              <CardDescription>
                Configure treatments for specific locations with custom pricing and settings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert>
                  <MapPin className="h-4 w-4" />
                  <AlertDescription>
                    <strong>How to manage location-specific treatments:</strong>
                    <br />
                    1. Go to the <strong>Locations</strong> page
                    <br />
                    2. Click on any location to open the management dialog
                    <br />
                    3. Use the <strong>Treatments</strong> tab to configure location-specific settings
                    <br />
                    4. Set custom pricing, duration, and availability for each treatment
                  </AlertDescription>
                </Alert>

                <div className="grid gap-4 md:grid-cols-2">
                  {locations.map((location) => (
                    <Card key={location.id} className="border-dashed">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-medium">{location.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {location.city}, {location.state}
                            </p>
                          </div>
                          <Button variant="outline" size="sm" asChild>
                            <a href={`/locations/${location.id}/treatments`}>
                              <Settings className="h-4 w-4 mr-1" />
                              Configure
                            </a>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {locations.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No locations found. Create locations first to manage their treatments.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="test-treatments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TestTube className="h-5 w-5" />
                Treatment System Tester
              </CardTitle>
              <CardDescription>Test and debug the treatment management system</CardDescription>
            </CardHeader>
            <CardContent>
              <TreatmentSystemTester />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="test-locations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TestTube className="h-5 w-5" />
                Location System Tester
              </CardTitle>
              <CardDescription>Test and debug the location management system</CardDescription>
            </CardHeader>
            <CardContent>
              <LocationSystemTester />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Treatment</DialogTitle>
            <DialogDescription>Update treatment information</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Treatment name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Treatment description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-base_price">Base Price ($)</Label>
                <Input
                  id="edit-base_price"
                  type="number"
                  step="0.01"
                  value={formData.base_price}
                  onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-duration">Duration (minutes)</Label>
                <Input
                  id="edit-duration"
                  type="number"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 60 })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-category">Category</Label>
              <Input
                id="edit-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="Treatment category"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="edit-is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="edit-is_active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateTreatment}>Update Treatment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
