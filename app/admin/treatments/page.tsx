"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Search, MoreHorizontal, Edit, Trash2, MapPin, Clock, DollarSign } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/dialog"
import { TreatmentFormDialog } from "@/components/treatment-form-dialog"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { useToast } from "@/hooks/use-toast"

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  base_duration_minutes: number
  category_id: string
  category_name?: string
  category_color?: string
  requires_consent: boolean
  consent_text?: string
  is_active: boolean
  created_at: string
  location_settings?: LocationSetting[]
}

interface LocationSetting {
  id: string
  location_id: string
  location_name: string
  is_available: boolean
  price?: number
  duration_minutes?: number
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  price: number
  duration_minutes: number
  requires_consent: boolean
  is_active: boolean
  treatment_count: number
}

interface Location {
  id: string
  name: string
  slug: string
}

interface Category {
  id: string
  name: string
  color: string
}

export default function AdminTreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
  const [showTreatmentDialog, setShowTreatmentDialog] = useState(false)
  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(null)
  const [deletingTreatment, setDeletingTreatment] = useState<Treatment | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)

      // Load treatments
      const treatmentsResponse = await fetch("/api/treatments/enhanced")
      const treatmentsData = await treatmentsResponse.json()

      // Load addons
      const addonsResponse = await fetch("/api/treatment-addons")
      const addonsData = await addonsResponse.json()

      // Load locations
      const locationsResponse = await fetch("/api/locations")
      const locationsData = await locationsResponse.json()

      // Load categories
      const categoriesResponse = await fetch("/api/categories")
      const categoriesData = await categoriesResponse.json()

      setTreatments(treatmentsData.treatments || [])
      setAddons(addonsData.addons || [])
      setLocations(locationsData.locations || [])
      setCategories(categoriesData.categories || [])
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "Failed to load treatments data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTreatment = () => {
    setEditingTreatment(null)
    setShowTreatmentDialog(true)
  }

  const handleEditTreatment = (treatment: Treatment) => {
    setEditingTreatment(treatment)
    setShowTreatmentDialog(true)
  }

  const handleDeleteTreatment = async (treatment: Treatment) => {
    try {
      const response = await fetch(`/api/treatments/${treatment.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete treatment")
      }

      await loadData()
      setDeletingTreatment(null)
      toast({
        title: "Success",
        description: "Treatment deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting treatment:", error)
      toast({
        title: "Error",
        description: "Failed to delete treatment",
        variant: "destructive",
      })
    }
  }

  const handleTreatmentSaved = () => {
    loadData()
    setShowTreatmentDialog(false)
    setEditingTreatment(null)
  }

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || treatment.category_id === selectedCategory
    const matchesLocation =
      selectedLocation === "all" ||
      treatment.location_settings?.some((ls) => ls.location_id === selectedLocation && ls.is_available)

    return matchesSearch && matchesCategory && matchesLocation
  })

  const stats = {
    totalTreatments: treatments.length,
    activeTreatments: treatments.filter((t) => t.is_active).length,
    totalAddons: addons.length,
    activeAddons: addons.filter((a) => a.is_active).length,
    withLocations: treatments.filter((t) => t.location_settings && t.location_settings.length > 0).length,
    avgDuration:
      treatments.length > 0
        ? Math.round(treatments.reduce((sum, t) => sum + t.base_duration_minutes, 0) / treatments.length)
        : 0,
    avgPrice:
      treatments.length > 0 ? Math.round(treatments.reduce((sum, t) => sum + t.base_price, 0) / treatments.length) : 0,
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading treatments...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Treatment Management</h1>
          <p className="text-muted-foreground">Manage treatments, add-ons, and location settings</p>
        </div>
        <Button onClick={handleCreateTreatment}>
          <Plus className="h-4 w-4 mr-2" />
          Add Treatment
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTreatments}</div>
            <p className="text-xs text-muted-foreground">{stats.activeTreatments} active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Add-ons</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAddons}</div>
            <p className="text-xs text-muted-foreground">{stats.activeAddons} active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">With Locations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.withLocations}</div>
            <p className="text-xs text-muted-foreground">assigned to locations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgDuration}</div>
            <p className="text-xs text-muted-foreground">minutes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Price</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.avgPrice}</div>
            <p className="text-xs text-muted-foreground">base price</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories.length}</div>
            <p className="text-xs text-muted-foreground">available</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Locations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{locations.length}</div>
            <p className="text-xs text-muted-foreground">available</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Treatments</TabsTrigger>
          <TabsTrigger value="addons">Add-ons</TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search treatments..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                          {category.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="All Locations" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Locations</SelectItem>
                    {locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Treatments Table */}
          <Card>
            <CardHeader>
              <CardTitle>Treatments ({filteredTreatments.length})</CardTitle>
              <CardDescription>Manage your spa treatments and their settings</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Locations</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTreatments.map((treatment) => (
                    <TableRow key={treatment.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{treatment.name}</div>
                          <div className="text-sm text-muted-foreground line-clamp-1">{treatment.description}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {treatment.category_name && (
                          <Badge
                            variant="secondary"
                            style={{
                              backgroundColor: treatment.category_color + "20",
                              color: treatment.category_color,
                              borderColor: treatment.category_color + "40",
                            }}
                          >
                            {treatment.category_name}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {treatment.base_price}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {treatment.base_duration_minutes}m
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {treatment.location_settings?.filter((ls) => ls.is_available).length || 0}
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
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditTreatment(treatment)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeletingTreatment(treatment)}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {filteredTreatments.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No treatments found matching your criteria</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="addons">
          <TreatmentAddonManager addons={addons} treatments={treatments} onAddonsChange={loadData} />
        </TabsContent>
      </Tabs>

      {/* Treatment Form Dialog */}
      <TreatmentFormDialog
        open={showTreatmentDialog}
        onOpenChange={setShowTreatmentDialog}
        treatment={editingTreatment}
        locations={locations}
        categories={categories}
        onSaved={handleTreatmentSaved}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingTreatment} onOpenChange={() => setDeletingTreatment(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Treatment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingTreatment?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingTreatment && handleDeleteTreatment(deletingTreatment)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
