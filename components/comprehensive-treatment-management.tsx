'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Checkbox } from '@/components/ui/checkbox'
import { Plus, Edit, Trash2, Search, Filter, Star, Clock, DollarSign, Users, TrendingUp, Package, Sparkles, AlertCircle, CheckCircle, Eye, Settings } from 'lucide-react'
import { toast } from 'sonner'

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  treatment_categories: string
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
}

interface TreatmentCategory {
  id: string
  name: string
  description: string
  display_order: number
  is_active: boolean
}

interface TreatmentStats {
  total_treatments: number
  active_treatments: number
  total_categories: number
  avg_price: number
  avg_duration: number
}

interface AddonStats {
  total_addons: number
  active_addons: number
  avg_price: number
  consent_required_count: number
}

export default function ComprehensiveTreatmentManagement() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [treatmentStats, setTreatmentStats] = useState<TreatmentStats | null>(null)
  const [addonStats, setAddonStats] = useState<AddonStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [showInactive, setShowInactive] = useState(false)
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [selectedAddon, setSelectedAddon] = useState<TreatmentAddon | null>(null)
  const [treatmentAddons, setTreatmentAddons] = useState<any[]>([])

  // Load initial data
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      // Load treatments
      const treatmentsResponse = await fetch('/api/treatments')
      const treatmentsData = await treatmentsResponse.json()
      if (treatmentsData.success) {
        setTreatments(treatmentsData.treatments || [])
      }

      // Load addons
      const addonsResponse = await fetch('/api/treatment-addons')
      const addonsData = await addonsResponse.json()
      if (addonsData.success) {
        setAddons(addonsData.addons || [])
      }

      // Load categories
      const categoriesResponse = await fetch('/api/treatments?action=categories')
      const categoriesData = await categoriesResponse.json()
      if (categoriesData.success) {
        setCategories(categoriesData.categories || [])
      }

      // Load treatment stats
      const treatmentStatsResponse = await fetch('/api/treatments?action=stats')
      const treatmentStatsData = await treatmentStatsResponse.json()
      if (treatmentStatsData.success) {
        setTreatmentStats(treatmentStatsData.stats)
      }

      // Load addon stats
      const addonStatsResponse = await fetch('/api/treatment-addons?action=stats')
      const addonStatsData = await addonStatsResponse.json()
      if (addonStatsData.success) {
        setAddonStats(addonStatsData.stats)
      }

    } catch (error) {
      console.error('Error loading data:', error)
      toast.error('Failed to load treatment data')
    } finally {
      setLoading(false)
    }
  }

  const loadTreatmentAddons = async (treatmentId: string) => {
    try {
      const response = await fetch(`/api/treatment-addons?treatmentId=${treatmentId}`)
      const data = await response.json()
      if (data.success) {
        setTreatmentAddons(data.addons || [])
      }
    } catch (error) {
      console.error('Error loading treatment addons:', error)
    }
  }

  const filteredTreatments = treatments.filter(treatment => {
    const matchesSearch = treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         treatment.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === 'all' || treatment.treatment_categories === selectedCategory
    const matchesStatus = showInactive || treatment.is_active
    return matchesSearch && matchesCategory && matchesStatus
  })

  const filteredAddons = addons.filter(addon => {
    const matchesSearch = addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         addon.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = showInactive || addon.is_active
    return matchesSearch && matchesStatus
  })

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(cat => cat.id === categoryId)
    return category ? category.name : 'Unknown Category'
  }

  const formatPrice = (price: number) => `$${price.toFixed(2)}`
  const formatDuration = (duration: number) => `${duration} min`

  const handleTreatmentClick = async (treatment: Treatment) => {
    setSelectedTreatment(treatment)
    await loadTreatmentAddons(treatment.id)
  }

  const handleAddonClick = (addon: TreatmentAddon) => {
    setSelectedAddon(addon)
  }

  const toggleTreatmentStatus = async (treatmentId: string) => {
    try {
      const response = await fetch(`/api/treatments/${treatmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_status' })
      })

      if (response.ok) {
        toast.success('Treatment status updated')
        loadData()
      } else {
        toast.error('Failed to update treatment status')
      }
    } catch (error) {
      console.error('Error toggling treatment status:', error)
      toast.error('Failed to update treatment status')
    }
  }

  const toggleAddonStatus = async (addonId: string) => {
    try {
      const response = await fetch(`/api/treatment-addons/${addonId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_status' })
      })

      if (response.ok) {
        toast.success('Addon status updated')
        loadData()
      } else {
        toast.error('Failed to update addon status')
      }
    } catch (error) {
      console.error('Error toggling addon status:', error)
      toast.error('Failed to update addon status')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading treatment management system...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Treatment Management</h1>
          <p className="text-muted-foreground">Manage treatments, addons, and their relationships</p>
        </div>
        <div className="flex gap-2">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Treatment
          </Button>
          <Button variant="outline">
            <Package className="h-4 w-4 mr-2" />
            New Addon
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
            <Sparkles className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{treatmentStats?.total_treatments || 0}</div>
            <p className="text-xs text-muted-foreground">
              {treatmentStats?.active_treatments || 0} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Addons</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{addonStats?.total_addons || 0}</div>
            <p className="text-xs text-muted-foreground">
              {addonStats?.active_addons || 0} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Treatment Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {treatmentStats ? formatPrice(treatmentStats.avg_price) : '$0.00'}
            </div>
            <p className="text-xs text-muted-foreground">
              {treatmentStats ? formatDuration(treatmentStats.avg_duration) : '0 min'} avg duration
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories.length}</div>
            <p className="text-xs text-muted-foreground">
              {categories.filter(cat => cat.is_active).length} active
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters & Search</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search treatments or addons..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full md:w-48">
              <Label htmlFor="category">Category</Label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2 pt-6">
              <Switch
                id="show-inactive"
                checked={showInactive}
                onCheckedChange={setShowInactive}
              />
              <Label htmlFor="show-inactive">Show Inactive</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs defaultValue="treatments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="treatments">Treatments ({filteredTreatments.length})</TabsTrigger>
          <TabsTrigger value="addons">Addons ({filteredAddons.length})</TabsTrigger>
          <TabsTrigger value="associations">Treatment-Addon Associations</TabsTrigger>
        </TabsList>

        {/* Treatments Tab */}
        <TabsContent value="treatments">
          <Card>
            <CardHeader>
              <CardTitle>Treatment List</CardTitle>
              <CardDescription>
                Manage your spa treatments and their details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Consent</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTreatments.map((treatment) => (
                      <TableRow key={treatment.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{treatment.name}</div>
                            <div className="text-sm text-muted-foreground line-clamp-1">
                              {treatment.description}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {getCategoryName(treatment.treatment_categories)}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatPrice(treatment.base_price)}</TableCell>
                        <TableCell>{formatDuration(treatment.duration)}</TableCell>
                        <TableCell>
                          <Badge variant={treatment.is_active ? "default" : "secondary"}>
                            {treatment.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {treatment.consent_required ? (
                            <AlertCircle className="h-4 w-4 text-amber-500" />
                          ) : (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleTreatmentClick(treatment)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => toggleTreatmentStatus(treatment.id)}
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Addons Tab */}
        <TabsContent value="addons">
          <Card>
            <CardHeader>
              <CardTitle>Treatment Addons</CardTitle>
              <CardDescription>
                Manage addon services that can be added to treatments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Consent</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAddons.map((addon) => (
                      <TableRow key={addon.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{addon.name}</div>
                            <div className="text-sm text-muted-foreground line-clamp-1">
                              {addon.description}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{formatPrice(addon.base_price)}</TableCell>
                        <TableCell>
                          {addon.duration > 0 ? formatDuration(addon.duration) : 'No time added'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={addon.is_active ? "default" : "secondary"}>
                            {addon.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {addon.consent_required ? (
                            <AlertCircle className="h-4 w-4 text-amber-500" />
                          ) : (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleAddonClick(addon)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => toggleAddonStatus(addon.id)}
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Associations Tab */}
        <TabsContent value="associations">
          <Card>
            <CardHeader>
              <CardTitle>Treatment-Addon Associations</CardTitle>
              <CardDescription>
                View and manage which addons can be used with which treatments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {categories.map((category) => {
                  const categoryTreatments = treatments.filter(
                    t => t.treatment_categories === category.id && t.is_active
                  )
                  
                  return (
                    <Card key={category.id}>
                      <CardHeader>
                        <CardTitle className="text-lg">{category.name}</CardTitle>
                        <CardDescription>
                          {categoryTreatments.length} treatments in this category
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {categoryTreatments.slice(0, 3).map((treatment) => (
                            <div key={treatment.id} className="border rounded-lg p-3">
                              <div className="font-medium mb-2">{treatment.name}</div>
                              <div className="text-sm text-muted-foreground mb-2">
                                {formatPrice(treatment.base_price)} • {formatDuration(treatment.duration)}
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {/* This would show associated addons in a real implementation */}
                                <Badge variant="outline" className="text-xs">
                                  <Star className="h-3 w-3 mr-1" />
                                  Aromatherapy
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  Hot Stones
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  CBD Oil
                                </Badge>
                              </div>
                            </div>
                          ))}
                          {categoryTreatments.length > 3 && (
                            <div className="text-sm text-muted-foreground text-center">
                              +{categoryTreatments.length - 3} more treatments
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Treatment Detail Dialog */}
      <Dialog open={!!selectedTreatment} onOpenChange={() => setSelectedTreatment(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedTreatment?.name}</DialogTitle>
            <DialogDescription>Treatment details and associated addons</DialogDescription>
          </DialogHeader>
          {selectedTreatment && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Category</Label>
                  <p className="text-sm">{getCategoryName(selectedTreatment.treatment_categories)}</p>
                </div>
                <div>
                  <Label>Status</Label>
                  <Badge variant={selectedTreatment.is_active ? "default" : "secondary"}>
                    {selectedTreatment.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div>
                  <Label>Base Price</Label>
                  <p className="text-sm">{formatPrice(selectedTreatment.base_price)}</p>
                </div>
                <div>
                  <Label>Duration</Label>
                  <p className="text-sm">{formatDuration(selectedTreatment.duration)}</p>
                </div>
              </div>
              
              <div>
                <Label>Description</Label>
                <p className="text-sm text-muted-foreground">{selectedTreatment.description}</p>
              </div>

              {selectedTreatment.consent_required && (
                <div>
                  <Label>Consent Information</Label>
                  <p className="text-sm text-muted-foreground bg-amber-50 p-3 rounded-lg">
                    {selectedTreatment.consent_text}
                  </p>
                </div>
              )}

              <Separator />

              <div>
                <Label>Available Addons ({treatmentAddons.length})</Label>
                <div className="mt-2 space-y-2">
                  {treatmentAddons.length > 0 ? (
                    treatmentAddons.map((addon) => (
                      <div key={addon.id} className="flex items-center justify-between p-2 border rounded">
                        <div>
                          <div className="font-medium">{addon.name}</div>
                          <div className="text-sm text-muted-foreground">{addon.description}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{formatPrice(addon.base_price)}</div>
                          {addon.duration > 0 && (
                            <div className="text-sm text-muted-foreground">
                              +{formatDuration(addon.duration)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No addons available for this treatment</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Addon Detail Dialog */}
      <Dialog open={!!selectedAddon} onOpenChange={() => setSelectedAddon(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedAddon?.name}</DialogTitle>
            <DialogDescription>Addon service details</DialogDescription>
          </DialogHeader>
          {selectedAddon && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Price</Label>
                  <p className="text-sm">{formatPrice(selectedAddon.base_price)}</p>
                </div>
                <div>
                  <Label>Duration</Label>
                  <p className="text-sm">
                    {selectedAddon.duration > 0 ? formatDuration(selectedAddon.duration) : 'No time added'}
                  </p>
                </div>
                <div>
                  <Label>Status</Label>
                  <Badge variant={selectedAddon.is_active ? "default" : "secondary"}>
                    {selectedAddon.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div>
                  <Label>Consent Required</Label>
                  <p className="text-sm">{selectedAddon.consent_required ? "Yes" : "No"}</p>
                </div>
              </div>
              
              <div>
                <Label>Description</Label>
                <p className="text-sm text-muted-foreground">{selectedAddon.description}</p>
              </div>

              {selectedAddon.consent_required && selectedAddon.consent_text && (
                <div>
                  <Label>Consent Information</Label>
                  <p className="text-sm text-muted-foreground bg-amber-50 p-3 rounded-lg">
                    {selectedAddon.consent_text}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
