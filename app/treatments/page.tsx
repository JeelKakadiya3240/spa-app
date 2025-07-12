"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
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
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Activity,
  CheckCircle,
  DollarSign,
  Clock,
  PackageIcon,
  Sparkles,
  Eye,
  Save,
  Loader2,
  AlertTriangle,
} from "lucide-react"
import { createClient } from "@/lib/supabase"
import { DashboardLayout } from "@/components/dashboard-layout"
import { toast } from "@/hooks/use-toast"
import EnhancedPackageCreation from "@/components/products/enhanced-package-creation"

interface Treatment {
  id: string
  name: string
  description: string | null
  base_price: number
  duration: number
  is_active: boolean
  treatment_categories: string | null
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
    color: string
  }
}

interface TreatmentAddon {
  id: string
  name: string
  description: string | null
  duration: number
  base_price: number
  treatment_id: string | null
  is_active: boolean
  consent_required: boolean
  consent_text: string | null
  created_at: string
  updated_at: string
  treatment?: {
    id: string
    name: string
  }
}

interface Package {
  id: string
  name: string
  description: string | null
  total_price: number
  expires_months: number
  is_active: boolean
  created_at: string
  updated_at: string
}

interface Product {
  id: string
  name: string
  description: string | null
  sku: string
  category_id: string | null
  base_retail_price: number
  brand: string | null
  size_volume: string | null
  unit: string
  is_taxable: boolean
  requires_prescription: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

interface Category {
  id: string
  name: string
  color: string
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

interface ProductCategory {
  id: string
  name: string
  description: string | null
  color: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string | null
  email: string | null
  slug: string
  is_active: boolean
  created_at: string
  updated_at: string
}

const tabOptions = [
  { id: "treatments", label: "Treatments", icon: PackageIcon },
  { id: "add-ons", label: "Add-ons", icon: Sparkles },
  { id: "packages", label: "Packages", icon: PackageIcon },
  { id: "products", label: "Products", icon: Sparkles },
  { id: "categories", label: "Categories", icon: Sparkles },
  { id: "product-categories", label: "Product Categories", icon: Sparkles },
  { id: "location-management", label: "Location Management", icon: Sparkles },
]

export default function TreatmentsPage() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [packagesData, setPackagesData] = useState<Package[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [productCategories, setProductCategories] = useState<ProductCategory[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [activeTab, setActiveTab] = useState("treatments")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<any>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Enhanced package creation dialog
  const [showEnhancedPackageCreation, setShowEnhancedPackageCreation] = useState(false)

  // Form states
  const [formData, setFormData] = useState<any>({})

  useEffect(() => {
    fetchAllData()
  }, [])

  const fetchAllData = async () => {
    setIsLoading(true)
    setError(null)

    try {
      await Promise.all([
        fetchTreatments(),
        fetchAddons(),
        fetchPackages(),
        fetchProducts(),
        fetchCategories(),
        fetchProductCategories(),
        fetchLocations(),
      ])
    } catch (err) {
      console.error("Error fetching data:", err)
      setError("Failed to load data")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchTreatments = async () => {
    try {
      const supabase = createClient()

      // First get treatments
      const { data: treatmentsData, error: treatmentsError } = await supabase
        .from("treatments")
        .select(`
          id,
          name,
          description,
          base_price,
          duration,
          is_active,
          treatment_categories,
          consent_required,
          consent_text,
          created_at,
          updated_at
        `)
        .order("name")

      if (treatmentsError) throw treatmentsError

      // Get categories separately
      const { data: categoriesData, error: categoriesError } = await supabase
        .from("treatment_categories")
        .select("id, name, color")

      if (categoriesError) throw categoriesError

      // Create a map of categories for quick lookup
      const categoryMap = new Map(categoriesData?.map((cat) => [cat.id, cat]) || [])

      // Combine treatments with their categories
      const treatmentsWithCategories =
        treatmentsData?.map((treatment) => ({
          ...treatment,
          category: treatment.treatment_categories ? categoryMap.get(treatment.treatment_categories) : undefined,
        })) || []

      setTreatments(treatmentsWithCategories)
    } catch (err) {
      console.error("Error fetching treatments:", err)
    }
  }

  const fetchAddons = async () => {
    try {
      const supabase = createClient()

      // Get addons with treatment information
      const { data: addonsData, error: addonsError } = await supabase
        .from("treatment_addons")
        .select(`
          id,
          name,
          description,
          duration,
          base_price,
          treatment_id,
          is_active,
          consent_required,
          consent_text,
          created_at,
          updated_at
        `)
        .order("name")

      if (addonsError) throw addonsError

      // Get treatments for lookup
      const { data: treatmentsData, error: treatmentsError } = await supabase.from("treatments").select("id, name")

      if (treatmentsError) throw treatmentsError

      // Create a map of treatments for quick lookup
      const treatmentMap = new Map(treatmentsData?.map((treatment) => [treatment.id, treatment]) || [])

      // Combine addons with their associated treatments
      const addonsWithTreatments =
        addonsData?.map((addon) => ({
          ...addon,
          treatment: addon.treatment_id ? treatmentMap.get(addon.treatment_id) : undefined,
        })) || []

      setAddons(addonsWithTreatments)
    } catch (err) {
      console.error("Error fetching addons:", err)
    }
  }

  const fetchPackages = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from("packages").select("*").order("name")

      if (error) throw error
      setPackagesData(data || [])
    } catch (err) {
      console.error("Error fetching packages:", err)
    }
  }

  const fetchProducts = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from("products").select("*").order("name")

      if (error) throw error
      setProducts(data || [])
    } catch (err) {
      console.error("Error fetching products:", err)
    }
  }

  const fetchCategories = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from("treatment_categories").select("*").order("name")

      if (error) throw error
      setCategories(data || [])
    } catch (err) {
      console.error("Error fetching categories:", err)
    }
  }

  const fetchProductCategories = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from("product_categories").select("*").order("name")

      if (error) throw error
      setProductCategories(data || [])
    } catch (err) {
      console.error("Error fetching product categories:", err)
    }
  }

  const fetchLocations = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.from("locations").select("*").order("name")

      if (error) throw error
      setLocations(data || [])
    } catch (err) {
      console.error("Error fetching locations:", err)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price)
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
    }
    return `${mins}m`
  }

  // CRUD Operations
  const handleCreate = () => {
    // For packages, show the enhanced creation dialog
    if (activeTab === "packages") {
      setShowEnhancedPackageCreation(true)
      return
    }

    setSelectedItem(null)
    setFormData(getDefaultFormData())
    setCreateDialogOpen(true)
  }

  const handleEdit = (item: any) => {
    setSelectedItem(item)
    setFormData(item)
    setEditDialogOpen(true)
  }

  const handleView = (item: any) => {
    setSelectedItem(item)
    setViewDialogOpen(true)
  }

  const handleDelete = (item: any) => {
    setSelectedItem(item)
    setDeleteDialogOpen(true)
  }

  const getDefaultFormData = () => {
    switch (activeTab) {
      case "treatments":
        return {
          name: "",
          description: "",
          base_price: 0,
          duration: 60,
          treatment_categories: "none",
          consent_required: false,
          consent_text: "",
          is_active: true,
        }
      case "add-ons":
        return {
          name: "",
          description: "",
          base_price: 0,
          duration: 15,
          treatment_id: "none",
          consent_required: false,
          consent_text: "",
          is_active: true,
        }
      case "packages":
        return {
          name: "",
          description: "",
          total_price: 0,
          expires_months: 6,
          is_active: true,
        }
      case "products":
        return {
          name: "",
          description: "",
          sku: "",
          category_id: "none",
          base_retail_price: 0,
          brand: "",
          size_volume: "",
          unit: "each",
          is_taxable: true,
          requires_prescription: false,
          is_active: true,
        }
      case "categories":
        return {
          name: "",
          description: "",
          color: "#3b82f6",
          is_active: true,
        }
      case "product-categories":
        return {
          name: "",
          description: "",
          color: "#3b82f6",
          is_active: true,
        }
      case "location-management":
        return {
          name: "",
          address: "",
          city: "",
          state: "",
          zip_code: "",
          phone: "",
          email: "",
          slug: "",
          is_active: true,
        }
      default:
        return {}
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const supabase = createClient()
      let tableName = ""
      const data = { ...formData }

      // Convert "none" values to null for database
      if (data.treatment_categories === "none") data.treatment_categories = null
      if (data.treatment_id === "none") data.treatment_id = null
      if (data.category_id === "none") data.category_id = null

      // Remove any computed fields that shouldn't be saved
      delete data.category
      delete data.treatment

      switch (activeTab) {
        case "treatments":
          tableName = "treatments"
          break
        case "add-ons":
          tableName = "treatment_addons"
          break
        case "packages":
          tableName = "packages"
          break
        case "products":
          tableName = "products"
          break
        case "categories":
          tableName = "treatment_categories"
          break
        case "product-categories":
          tableName = "product_categories"
          break
        case "location-management":
          tableName = "locations"
          // Generate slug from name
          data.slug = data.name
            .toLowerCase()
            .replace(/\s+/g, "-")
            .replace(/[^a-z0-9-]/g, "")
          break
      }

      if (selectedItem) {
        // Update
        const { error } = await supabase.from(tableName).update(data).eq("id", selectedItem.id)
        if (error) throw error
        toast({ title: "Success", description: "Item updated successfully" })
      } else {
        // Create
        const { error } = await supabase.from(tableName).insert(data)
        if (error) throw error
        toast({ title: "Success", description: "Item created successfully" })
      }

      setCreateDialogOpen(false)
      setEditDialogOpen(false)
      await fetchAllData()
    } catch (error: any) {
      console.error("Error saving item:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save item",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedItem) return

    setIsSubmitting(true)
    try {
      const supabase = createClient()
      let tableName = ""

      switch (activeTab) {
        case "treatments":
          tableName = "treatments"
          break
        case "add-ons":
          tableName = "treatment_addons"
          break
        case "packages":
          tableName = "packages"
          break
        case "products":
          tableName = "products"
          break
        case "categories":
          tableName = "treatment_categories"
          break
        case "product-categories":
          tableName = "product_categories"
          break
        case "location-management":
          tableName = "locations"
          break
      }

      const { error } = await supabase.from(tableName).delete().eq("id", selectedItem.id)
      if (error) throw error

      toast({ title: "Success", description: "Item deleted successfully" })
      setDeleteDialogOpen(false)
      await fetchAllData()
    } catch (error: any) {
      console.error("Error deleting item:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to delete item",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderFormFields = () => {
    switch (activeTab) {
      case "treatments":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Treatment name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="base_price">Price *</Label>
                <Input
                  id="base_price"
                  type="number"
                  step="0.01"
                  value={formData.base_price || ""}
                  onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Treatment description"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes) *</Label>
                <Input
                  id="duration"
                  type="number"
                  value={formData.duration || ""}
                  onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                  placeholder="60"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="treatment_categories">Category</Label>
                <Select
                  value={formData.treatment_categories || "none"}
                  onValueChange={(value) => setFormData({ ...formData, treatment_categories: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No category</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="consent_required"
                  checked={formData.consent_required || false}
                  onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
                />
                <Label htmlFor="consent_required">Requires consent</Label>
              </div>
              {formData.consent_required && (
                <div className="space-y-2">
                  <Label htmlFor="consent_text">Consent text</Label>
                  <Textarea
                    id="consent_text"
                    value={formData.consent_text || ""}
                    onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                    placeholder="Consent text that clients must agree to"
                    rows={3}
                  />
                </div>
              )}
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active !== false}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>
          </>
        )

      case "add-ons":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Add-on name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="base_price">Price *</Label>
                <Input
                  id="base_price"
                  type="number"
                  step="0.01"
                  value={formData.base_price || ""}
                  onChange={(e) => setFormData({ ...formData, base_price: Number.parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Add-on description"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (minutes) *</Label>
                <Input
                  id="duration"
                  type="number"
                  value={formData.duration || ""}
                  onChange={(e) => setFormData({ ...formData, duration: Number.parseInt(e.target.value) || 0 })}
                  placeholder="15"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="treatment_id">Associated Treatment</Label>
                <Select
                  value={formData.treatment_id || "none"}
                  onValueChange={(value) => setFormData({ ...formData, treatment_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select treatment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No specific treatment</SelectItem>
                    {treatments.map((treatment) => (
                      <SelectItem key={treatment.id} value={treatment.id}>
                        {treatment.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="consent_required"
                  checked={formData.consent_required || false}
                  onCheckedChange={(checked) => setFormData({ ...formData, consent_required: checked })}
                />
                <Label htmlFor="consent_required">Requires consent</Label>
              </div>
              {formData.consent_required && (
                <div className="space-y-2">
                  <Label htmlFor="consent_text">Consent text</Label>
                  <Textarea
                    id="consent_text"
                    value={formData.consent_text || ""}
                    onChange={(e) => setFormData({ ...formData, consent_text: e.target.value })}
                    placeholder="Consent text that clients must agree to"
                    rows={3}
                  />
                </div>
              )}
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active !== false}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>
          </>
        )

      case "packages":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Package name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="total_price">Total Price *</Label>
                <Input
                  id="total_price"
                  type="number"
                  step="0.01"
                  value={formData.total_price || ""}
                  onChange={(e) => setFormData({ ...formData, total_price: Number.parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Package description"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expires_months">Expires (months) *</Label>
                <Select
                  value={formData.expires_months?.toString() || "6"}
                  onValueChange={(value) => setFormData({ ...formData, expires_months: Number.parseInt(value) })}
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
              <div className="flex items-center space-x-2 pt-8">
                <Switch
                  id="is_active"
                  checked={formData.is_active !== false}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>
          </>
        )

      case "products":
        return (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Product name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sku">SKU *</Label>
                <Input
                  id="sku"
                  value={formData.sku || ""}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  placeholder="Product SKU"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Product description"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="brand">Brand</Label>
                <Input
                  id="brand"
                  value={formData.brand || ""}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  placeholder="Brand name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="size_volume">Size/Volume</Label>
                <Input
                  id="size_volume"
                  value={formData.size_volume || ""}
                  onChange={(e) => setFormData({ ...formData, size_volume: e.target.value })}
                  placeholder="50ml, 100g, etc."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit</Label>
                <Select
                  value={formData.unit || "each"}
                  onValueChange={(value) => setFormData({ ...formData, unit: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="each">Each</SelectItem>
                    <SelectItem value="ml">ml</SelectItem>
                    <SelectItem value="g">g</SelectItem>
                    <SelectItem value="oz">oz</SelectItem>
                    <SelectItem value="lb">lb</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="base_retail_price">Retail Price *</Label>
                <Input
                  id="base_retail_price"
                  type="number"
                  step="0.01"
                  value={formData.base_retail_price || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, base_retail_price: Number.parseFloat(e.target.value) || 0 })
                  }
                  placeholder="0.00"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category_id">Category</Label>
                <Select
                  value={formData.category_id || "none"}
                  onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No category</SelectItem>
                    {productCategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_taxable"
                    checked={formData.is_taxable !== false}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_taxable: checked })}
                  />
                  <Label htmlFor="is_taxable">Taxable</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="requires_prescription"
                    checked={formData.requires_prescription || false}
                    onCheckedChange={(checked) => setFormData({ ...formData, requires_prescription: checked })}
                  />
                  <Label htmlFor="requires_prescription">Requires prescription</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="is_active"
                    checked={formData.is_active !== false}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <Label htmlFor="is_active">Active</Label>
                </div>
              </div>
            </div>
          </>
        )

      case "categories":
      case "product-categories":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Category name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Category description"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="color">Color</Label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    id="color"
                    value={formData.color || "#3b82f6"}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-12 h-10 rounded border"
                  />
                  <Input
                    value={formData.color || "#3b82f6"}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    placeholder="#3b82f6"
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2 pt-8">
                <Switch
                  id="is_active"
                  checked={formData.is_active !== false}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            </div>
          </>
        )

      case "location-management":
        return (
          <>
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Location name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address *</Label>
              <Input
                id="address"
                value={formData.address || ""}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Street address"
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  value={formData.city || ""}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="City"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State *</Label>
                <Input
                  id="state"
                  value={formData.state || ""}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  placeholder="State"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zip_code">ZIP Code *</Label>
                <Input
                  id="zip_code"
                  value={formData.zip_code || ""}
                  onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })}
                  placeholder="ZIP code"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone || ""}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Phone number"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email || ""}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Email address"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active !== false}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </>
        )

      default:
        return null
    }
  }

  const renderTreatmentsTab = () => {
    const filteredTreatments = treatments.filter((treatment) => {
      const matchesSearch =
        treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        treatment.description?.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = selectedCategory === "all" || treatment.treatment_categories === selectedCategory
      return matchesSearch && matchesCategory
    })

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search treatments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full sm:w-[200px]">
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

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Consent</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTreatments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="text-muted-foreground">No treatments found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTreatments.map((treatment) => (
                    <TableRow key={treatment.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{treatment.name}</div>
                          {treatment.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">{treatment.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {treatment.category && (
                          <Badge
                            variant="secondary"
                            className="text-xs"
                            style={{
                              backgroundColor: `${treatment.category.color}20`,
                              color: treatment.category.color,
                              borderColor: `${treatment.category.color}40`,
                            }}
                          >
                            {treatment.category.name}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{formatDuration(treatment.duration)}</TableCell>
                      <TableCell>{formatPrice(treatment.base_price)}</TableCell>
                      <TableCell>
                        {treatment.consent_required ? (
                          <Badge variant="destructive" className="text-xs">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Required
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Not Required
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={treatment.is_active ? "default" : "secondary"}>
                          {treatment.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(treatment)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(treatment)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(treatment)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderAddonsTab = () => {
    const filteredAddons = addons.filter(
      (addon) =>
        addon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        addon.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search add-ons..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Associated Treatment</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Consent</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAddons.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="text-muted-foreground">No add-ons found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAddons.map((addon) => (
                    <TableRow key={addon.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{addon.name}</div>
                          {addon.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">{addon.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {addon.treatment ? (
                          <Badge variant="outline" className="text-xs">
                            {addon.treatment.name}
                          </Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">Any treatment</span>
                        )}
                      </TableCell>
                      <TableCell>{formatDuration(addon.duration)}</TableCell>
                      <TableCell>{formatPrice(addon.base_price)}</TableCell>
                      <TableCell>
                        {addon.consent_required ? (
                          <Badge variant="destructive" className="text-xs">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Required
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Not Required
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={addon.is_active ? "default" : "secondary"}>
                          {addon.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(addon)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(addon)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(addon)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderPackagesTab = () => {
    const filteredPackages = packagesData.filter(
      (pkg) =>
        pkg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pkg.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search packages..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPackages.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="text-muted-foreground">No packages found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPackages.map((pkg) => (
                    <TableRow key={pkg.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{pkg.name}</div>
                          {pkg.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">{pkg.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{formatPrice(pkg.total_price)}</TableCell>
                      <TableCell>{pkg.expires_months} months</TableCell>
                      <TableCell>
                        <Badge variant={pkg.is_active ? "default" : "secondary"}>
                          {pkg.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(pkg)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(pkg)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(pkg)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderProductsTab = () => {
    const filteredProducts = products.filter(
      (product) =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Brand</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="text-muted-foreground">No products found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{product.name}</div>
                          {product.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">{product.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{product.sku}</TableCell>
                      <TableCell>{product.brand || "—"}</TableCell>
                      <TableCell>{formatPrice(product.base_retail_price)}</TableCell>
                      <TableCell>
                        <Badge variant={product.is_active ? "default" : "secondary"}>
                          {product.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(product)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(product)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(product)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderCategoriesTab = () => {
    const filteredCategories = categories.filter(
      (category) =>
        category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Color</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="text-muted-foreground">No categories found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCategories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell>
                        <div className="font-medium">{category.name}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-4 w-4 rounded-full" style={{ backgroundColor: category.color }} />
                          <span className="text-sm text-muted-foreground">{category.color}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground line-clamp-1">{category.description || "—"}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={category.is_active ? "default" : "secondary"}>
                          {category.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(category)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(category)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(category)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderProductCategoriesTab = () => {
    const filteredProductCategories = productCategories.filter(
      (category) =>
        category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search product categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Color</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProductCategories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="text-muted-foreground">No product categories found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProductCategories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell>
                        <div className="font-medium">{category.name}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-4 w-4 rounded-full" style={{ backgroundColor: category.color }} />
                          <span className="text-sm text-muted-foreground">{category.color}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground line-clamp-1">{category.description || "—"}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={category.is_active ? "default" : "secondary"}>
                          {category.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(category)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(category)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(category)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderLocationManagementTab = () => {
    const filteredLocations = locations.filter(
      (location) =>
        location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        location.city.toLowerCase().includes(searchTerm.toLowerCase()),
    )

    return (
      <div className="space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search locations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLocations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="text-muted-foreground">No locations found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLocations.map((location) => (
                    <TableRow key={location.id}>
                      <TableCell>
                        <div className="font-medium">{location.name}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{location.address}</div>
                          <div className="text-muted-foreground">
                            {location.city}, {location.state} {location.zip_code}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{location.phone || "—"}</TableCell>
                      <TableCell>
                        <Badge variant={location.is_active ? "default" : "secondary"}>
                          {location.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-popover border text-popover-foreground shadow-md"
                          >
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleView(location)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEdit(location)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive cursor-pointer"
                              onClick={() => handleDelete(location)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case "treatments":
        return renderTreatmentsTab()
      case "add-ons":
        return renderAddonsTab()
      case "packages":
        return renderPackagesTab()
      case "products":
        return renderProductsTab()
      case "categories":
        return renderCategoriesTab()
      case "product-categories":
        return renderProductCategoriesTab()
      case "location-management":
        return renderLocationManagementTab()
      default:
        return renderTreatmentsTab()
    }
  }

  const getStatsForActiveTab = () => {
    switch (activeTab) {
      case "treatments":
        return {
          total: treatments.length,
          active: treatments.filter((t) => t.is_active).length,
          inactive: treatments.filter((t) => !t.is_active).length,
          average: treatments.length > 0 ? treatments.reduce((sum, t) => sum + t.base_price, 0) / treatments.length : 0,
        }
      case "add-ons":
        return {
          total: addons.length,
          active: addons.filter((a) => a.is_active).length,
          inactive: addons.filter((a) => !a.is_active).length,
          average: addons.length > 0 ? addons.reduce((sum, a) => sum + a.base_price, 0) / addons.length : 0,
        }
      case "packages":
        return {
          total: packagesData.length,
          active: packagesData.filter((p) => p.is_active).length,
          inactive: packagesData.filter((p) => !p.is_active).length,
          average:
            packagesData.length > 0 ? packagesData.reduce((sum, p) => sum + p.total_price, 0) / packagesData.length : 0,
        }
      case "products":
        return {
          total: products.length,
          active: products.filter((p) => p.is_active).length,
          inactive: products.filter((p) => !p.is_active).length,
          average:
            products.length > 0 ? products.reduce((sum, p) => sum + p.base_retail_price, 0) / products.length : 0,
        }
      case "categories":
        return {
          total: categories.length,
          active: categories.filter((c) => c.is_active).length,
          inactive: categories.filter((c) => !c.is_active).length,
          average: 0,
        }
      case "product-categories":
        return {
          total: productCategories.length,
          active: productCategories.filter((c) => c.is_active).length,
          inactive: productCategories.filter((c) => !c.is_active).length,
          average: 0,
        }
      case "location-management":
        return {
          total: locations.length,
          active: locations.filter((l) => l.is_active).length,
          inactive: locations.filter((l) => !l.is_active).length,
          average: 0,
        }
      default:
        return { total: 0, active: 0, inactive: 0, average: 0 }
    }
  }

  const stats = getStatsForActiveTab()

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
            <p className="text-muted-foreground">Loading data...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Products & Services</h1>
            <p className="text-muted-foreground">Manage your spa treatments, services, and packages</p>
          </div>
          <Button className="w-full sm:w-auto" onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add {tabOptions.find((tab) => tab.id === activeTab)?.label.slice(0, -1) || "Item"}
          </Button>
        </div>

        {/* Mobile Tab Selector */}
        <div className="block lg:hidden">
          <Select value={activeTab} onValueChange={setActiveTab}>
            <SelectTrigger className="w-full">
              <div className="flex items-center gap-2">
                {(() => {
                  const currentTab = tabOptions.find((tab) => tab.id === activeTab)
                  const Icon = currentTab?.icon || PackageIcon
                  return (
                    <>
                      <Icon className="h-4 w-4" />
                      <span>{currentTab?.label || "Select Tab"}</span>
                    </>
                  )
                })()}
              </div>
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={4}>
              {tabOptions.map((tab) => {
                const Icon = tab.icon
                return (
                  <SelectItem key={tab.id} value={tab.id}>
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </div>
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>

        {/* Desktop Tabs */}
        <div className="hidden lg:block">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-7">
              {tabOptions.map((tab) => {
                const Icon = tab.icon
                return (
                  <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-2 text-xs xl:text-sm">
                    <Icon className="h-4 w-4" />
                    <span className="hidden xl:inline">{tab.label}</span>
                  </TabsTrigger>
                )
              })}
            </TabsList>
          </Tabs>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total {tabOptions.find((tab) => tab.id === activeTab)?.label}
              </CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">
                {stats.active} active, {stats.inactive} inactive
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Items</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.active}</div>
              <p className="text-xs text-muted-foreground">Currently available</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Price</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.average > 0 ? formatPrice(stats.average) : "—"}</div>
              <p className="text-xs text-muted-foreground">Per item</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Inactive Items</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.inactive}</div>
              <p className="text-xs text-muted-foreground">Not currently available</p>
            </CardContent>
          </Card>
        </div>

        {/* Tab Content */}
        {error ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-destructive mb-4">{error}</p>
              <Button onClick={fetchAllData}>Try Again</Button>
            </CardContent>
          </Card>
        ) : (
          renderTabContent()
        )}

        {/* Enhanced Package Creation Dialog */}
        <Dialog open={showEnhancedPackageCreation} onOpenChange={setShowEnhancedPackageCreation}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Package</DialogTitle>
              <DialogDescription>Create a comprehensive package with treatments and products</DialogDescription>
            </DialogHeader>
            <EnhancedPackageCreation />
          </DialogContent>
        </Dialog>

        {/* Create/Edit Dialog */}
        <Dialog
          open={createDialogOpen || editDialogOpen}
          onOpenChange={(open) => {
            if (!open) {
              setCreateDialogOpen(false)
              setEditDialogOpen(false)
              setFormData({})
              setSelectedItem(null)
            }
          }}
        >
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {selectedItem ? "Edit" : "Create"} {tabOptions.find((tab) => tab.id === activeTab)?.label.slice(0, -1)}
              </DialogTitle>
              <DialogDescription>
                {selectedItem ? "Update the" : "Add a new"} {activeTab.replace("-", " ")} to your system.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              {renderFormFields()}
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCreateDialogOpen(false)
                    setEditDialogOpen(false)
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {selectedItem ? "Updating..." : "Creating..."}
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      {selectedItem ? "Update" : "Create"}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* View Dialog */}
        <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>View {tabOptions.find((tab) => tab.id === activeTab)?.label.slice(0, -1)}</DialogTitle>
            </DialogHeader>
            {selectedItem && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Name</Label>
                    <p className="text-sm">{selectedItem.name}</p>
                  </div>
                  {selectedItem.description && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Description</Label>
                      <p className="text-sm">{selectedItem.description}</p>
                    </div>
                  )}
                </div>
                {(selectedItem.base_price || selectedItem.total_price || selectedItem.base_retail_price) && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Price</Label>
                    <p className="text-sm">
                      {formatPrice(
                        selectedItem.base_price || selectedItem.total_price || selectedItem.base_retail_price,
                      )}
                    </p>
                  </div>
                )}
                {selectedItem.duration && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Duration</Label>
                    <p className="text-sm">{formatDuration(selectedItem.duration)}</p>
                  </div>
                )}
                {selectedItem.consent_required && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Consent Required</Label>
                    <div className="mt-1">
                      <Badge variant="destructive" className="text-xs">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Yes
                      </Badge>
                    </div>
                    {selectedItem.consent_text && (
                      <div className="mt-2">
                        <Label className="text-sm font-medium text-muted-foreground">Consent Text</Label>
                        <p className="text-sm bg-muted p-2 rounded mt-1">{selectedItem.consent_text}</p>
                      </div>
                    )}
                  </div>
                )}
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                  <div className="mt-1">
                    <Badge variant={selectedItem.is_active ? "default" : "secondary"}>
                      {selectedItem.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the {activeTab.replace("-", " ")} "
                {selectedItem?.name}".
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  )
}
