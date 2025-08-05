"use server"

import { createClient } from "@supabase/supabase-js"

// Types
export interface Package {
  id: string
  name: string
  description: string | null
  total_price: number
  expires_months: number
  is_active: boolean
  created_at: string
  updated_at: string
  treatments?: PackageTreatment[]
  products?: PackageProduct[]
  locations?: PackageLocation[]
}

export interface PackageTreatment {
  id: string
  package_id: string
  treatment_id: string
  quantity: number
  treatment?: {
    id: string
    name: string
    base_price: number
    duration: number
    description?: string
  }
}

export interface PackageProduct {
  id: string
  package_id: string
  product_id: string
  quantity: number
  product?: {
    id: string
    name: string
    base_retail_price: number
    brand?: string
    size_volume?: string
    unit?: string
    description?: string
  }
}

export interface PackageLocation {
  id: string
  package_id: string
  location_id: string
  is_active: boolean
  custom_price?: number | null
  created_at: string
  updated_at: string
  assigned_by: string | null
  location?: {
    id: string
    name: string
    address: string
  }
}

export interface Treatment {
  id: string
  name: string
  base_price: number
  duration: number
  description?: string
  is_active: boolean
}

export interface Product {
  id: string
  name: string
  brand?: string
  base_retail_price: number
  size_volume?: string
  unit?: string
  description?: string
  is_active: boolean
}

export interface Location {
  id: string
  name: string
  address?: string
  city?: string
  state?: string
  is_active: boolean
}

export interface CreatePackageData {
  name: string
  description?: string
  total_price: number
  expires_months: number
  treatments: Array<{
    treatment_id: string
    quantity: number
  }>
  products: Array<{
    product_id: string
    quantity: number
  }>
  locations: string[]
  location_prices?: { [locationId: string]: number }
}

export interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
}

export interface LocationAvailability {
  location_id: string
  location_name: string
  available_treatments: string[]
  missing_treatments: string[]
  available_products: string[]
  missing_products: string[]
  low_stock_products: Array<{
    product_id: string
    product_name: string
    current_stock: number
    required_quantity: number
  }>
}

export interface PackageSession {
  id: string
  package_id: string
  client_id: string
  location_id: string
  total_sessions: number
  sessions_remaining: number
  sessions_used: number
  total_paid: number
  purchase_date: string
  expires_at: string
  status: string
  is_active: boolean
  created_at: string
  updated_at: string
  package?: {
    id: string
    name: string
    total_price: number
  }
  client?: {
    id: string
    full_name: string
    first_name: string
    last_name: string
    email: string
    phone: string
  }
  location?: {
    id: string
    name: string
    address: string
  }
}

export interface CreatePackageSessionData {
  package_id: string
  client_id: string
  location_id: string
  total_sessions?: number
  total_paid: number
}

export interface PackagePerformanceSummary {
  package_id: string
  package_name: string
  total_sold: number
  total_revenue: number
  active_sessions: number
  completed_sessions: number
  expired_sessions: number
  utilization_percentage: number
}

export interface PackageRevenue {
  id: string
  package_id: string
  client_id: string
  location_id: string
  amount_paid: number
  sale_date: string
  package?: {
    id: string
    name: string
  }
  client?: {
    id: string
    full_name: string
  }
  location?: {
    id: string
    name: string
  }
}

// Initialize Supabase client
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

// Utility functions
async function safelyUpdateRelationships(table: string, packageId: string, inserts: any[], key: string) {
  try {
    // Delete existing relationships
    await supabaseAdmin.from(table).delete().eq("package_id", packageId)

    // Insert new relationships if any
    if (inserts.length > 0) {
      const { error } = await supabaseAdmin.from(table).insert(inserts)
      if (error) {
        console.error(`Error updating ${table}:`, error)
        throw error
      }
    }
  } catch (error) {
    console.error(`Error in safelyUpdateRelationships for ${table}:`, error)
    throw error
  }
}

// Get available treatments for package creation - FIXED VERSION
export async function getAvailableTreatments(): Promise<Treatment[]> {
  try {
    console.log("🔄 Fetching available treatments...")

    // Try different column name variations for duration
    let { data, error } = await supabaseAdmin
      .from("treatments")
      .select("id, name, base_price, duration, description, is_active")
      .eq("is_active", true)
      .order("name")

    // If duration column doesn't exist, try duration_minutes
    if (error && error.message.includes("duration")) {
      console.log("🔄 Trying duration_minutes column...")
      const result = await supabaseAdmin
        .from("treatments")
        .select("id, name, base_price, duration_minutes, description, is_active")
        .eq("is_active", true)
        .order("name")

      data = result.data?.map((treatment) => ({
        ...treatment,
        duration: treatment.duration_minutes || 60,
      }))
      error = result.error
    }

    // If still error, try without duration column
    if (error) {
      console.log("🔄 Trying without duration column...")
      const result = await supabaseAdmin
        .from("treatments")
        .select("id, name, base_price, description, is_active")
        .eq("is_active", true)
        .order("name")

      data = result.data?.map((treatment) => ({
        ...treatment,
        duration: 60, // Default duration
      }))
      error = result.error
    }

    if (error) {
      console.error("❌ Error fetching treatments:", error)
      // Return empty array instead of throwing to prevent component crashes
      return []
    }

    console.log(`✅ Treatments fetched: ${data?.length || 0}`)
    return data || []
  } catch (error) {
    console.error("❌ Error in getAvailableTreatments:", error)
    // Return empty array instead of throwing
    return []
  }
}

// Get available products for package creation
export async function getAvailableProducts(): Promise<Product[]> {
  try {
    console.log("🔄 Fetching available products...")

    const { data, error } = await supabaseAdmin
      .from("products")
      .select("id, name, brand, base_retail_price, size_volume, unit, description, is_active")
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ Error fetching products:", error)
      return []
    }

    console.log(`✅ Products fetched: ${data?.length || 0}`)
    return data || []
  } catch (error) {
    console.error("❌ Error in getAvailableProducts:", error)
    return []
  }
}

// Get active locations
export async function getActiveLocations(): Promise<Location[]> {
  try {
    console.log("🔄 Fetching active locations...")

    const { data, error } = await supabaseAdmin
      .from("locations")
      .select("id, name, address, city, state, is_active")
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ Error fetching locations:", error)
      return []
    }

    console.log(`✅ Locations fetched: ${data?.length || 0}`)
    return data || []
  } catch (error) {
    console.error("❌ Error in getActiveLocations:", error)
    return []
  }
}

// Get packages with simplified joins to avoid relationship issues - FIXED VERSION
export async function getPackages(filters: { locationId?: string; isActive?: boolean } = {}): Promise<Package[]> {
  try {
    console.log("🔄 getPackages called with filters:", filters)

    // Start with basic package query
    let query = supabaseAdmin.from("packages").select("*").order("created_at", { ascending: false })

    if (filters.isActive !== undefined) {
      query = query.eq("is_active", filters.isActive)
    }

    const { data: packages, error: packagesError } = await query

    if (packagesError) {
      console.error("❌ Error fetching packages:", packagesError)
      return []
    }

    if (!packages || packages.length === 0) {
      console.log("✅ No packages found")
      return []
    }

    // Get package IDs for related data
    const packageIds = packages.map((pkg) => pkg.id)

    // Fetch treatments separately to avoid join issues
    let treatments: any[] = []
    try {
      const { data: treatmentData, error: treatmentError } = await supabaseAdmin
        .from("package_treatments")
        .select(`
          id,
          package_id,
          treatment_id,
          quantity,
          treatments:treatment_id (
            id,
            name,
            base_price,
            duration,
            description
          )
        `)
        .in("package_id", packageIds)

      if (!treatmentError && treatmentData) {
        treatments = treatmentData
      }
    } catch (err) {
      console.warn("Could not fetch package treatments:", err)
    }

    // Fetch products separately to avoid join issues
    let products: any[] = []
    try {
      const { data: productData, error: productError } = await supabaseAdmin
        .from("package_products")
        .select(`
          id,
          package_id,
          product_id,
          quantity,
          products:product_id (
            id,
            name,
            base_retail_price,
            brand,
            size_volume,
            unit,
            description
          )
        `)
        .in("package_id", packageIds)

      if (!productError && productData) {
        products = productData
      }
    } catch (err) {
      console.warn("Could not fetch package products:", err)
    }

    // Fetch locations separately to avoid join issues
    let locations: any[] = []
    try {
      const { data: locationData, error: locationError } = await supabaseAdmin
        .from("package_locations")
        .select(`
          id,
          package_id,
          location_id,
          is_active,
          custom_price,
          created_at,
          updated_at,
          assigned_by,
          locations:location_id (
            id,
            name,
            address
          )
        `)
        .in("package_id", packageIds)

      if (!locationError && locationData) {
        locations = locationData
      }
    } catch (err) {
      console.warn("Could not fetch package locations:", err)
    }

    // Manually combine the data
    const enrichedPackages = packages.map((pkg) => ({
      ...pkg,
      treatments: treatments.filter((t) => t.package_id === pkg.id),
      products: products.filter((p) => p.package_id === pkg.id),
      locations: locations.filter((l) => l.package_id === pkg.id),
    }))

    // Apply location filter if specified
    let filteredPackages = enrichedPackages
    if (filters.locationId) {
      filteredPackages = enrichedPackages.filter((pkg) =>
        pkg.locations.some((loc: any) => loc.location_id === filters.locationId),
      )
    }

    console.log(`✅ Packages fetched: ${filteredPackages.length}`)
    return filteredPackages
  } catch (error) {
    console.error("❌ Error in getPackages:", error)
    return []
  }
}

// Create a new package
export async function createPackage(packageData: CreatePackageData): Promise<Package> {
  try {
    console.log("🔄 Creating new package:", packageData.name)

    // Validate package data
    const validation = await validatePackageAtLocations(packageData, packageData.locations)
    if (!validation.isValid) {
      throw new Error(`Package validation failed: ${validation.errors.join(", ")}`)
    }

    // Create the main package
    const { data: newPackage, error: packageError } = await supabaseAdmin
      .from("packages")
      .insert([
        {
          name: packageData.name,
          description: packageData.description,
          total_price: packageData.total_price,
          expires_months: packageData.expires_months,
          is_active: true,
        },
      ])
      .select()
      .single()

    if (packageError) {
      console.error("❌ Error creating package:", packageError)
      throw new Error(packageError.message || "Failed to create package")
    }

    // Add treatments if provided
    if (packageData.treatments.length > 0) {
      const treatmentInserts = packageData.treatments.map((treatment) => ({
        package_id: newPackage.id,
        treatment_id: treatment.treatment_id,
        quantity: treatment.quantity,
      }))

      const { error: treatmentError } = await supabaseAdmin.from("package_treatments").insert(treatmentInserts)

      if (treatmentError) {
        console.error("❌ Error adding package treatments:", treatmentError)
        throw new Error("Failed to add treatments to package")
      }
    }

    // Add products if provided
    if (packageData.products.length > 0) {
      const productInserts = packageData.products.map((product) => ({
        package_id: newPackage.id,
        product_id: product.product_id,
        quantity: product.quantity,
      }))

      const { error: productError } = await supabaseAdmin.from("package_products").insert(productInserts)

      if (productError) {
        console.error("❌ Error adding package products:", productError)
        throw new Error("Failed to add products to package")
      }
    }

    // Add location assignments if provided
    if (packageData.locations && packageData.locations.length > 0) {
      try {
        const uniqueLocationIds = [...new Set(packageData.locations)]
        const locationInserts = uniqueLocationIds.map((locationId) => ({
          package_id: newPackage.id,
          location_id: locationId,
          is_active: true,
          custom_price: packageData.location_prices?.[locationId] || null,
        }))

        const { error: locationError } = await supabaseAdmin.from("package_locations").insert(locationInserts)

        if (locationError) {
          console.error("Error adding package locations:", locationError)
        } else {
          console.log("✅ Package locations added")
        }
      } catch (error) {
        console.warn("Could not add package locations:", error)
      }
    }

    console.log("✅ Package created successfully")
    return newPackage
  } catch (error) {
    console.error("❌ Error in createPackage:", error)
    throw error
  }
}

// Update an existing package
export async function updatePackage(packageId: string, updates: Partial<CreatePackageData>): Promise<Package> {
  try {
    console.log(`🔄 Updating package: ${packageId}`)

    // Update basic package info
    const { data: updatedPackage, error } = await supabaseAdmin
      .from("packages")
      .update({
        name: updates.name,
        description: updates.description,
        total_price: updates.total_price,
        expires_months: updates.expires_months,
        updated_at: new Date().toISOString(),
      })
      .eq("id", packageId)
      .select()
      .single()

    if (error) {
      console.error("❌ Error updating package:", error)
      throw new Error(error.message || "Failed to update package")
    }

    // Update treatments if provided
    if (updates.treatments) {
      const treatmentInserts = updates.treatments.map((treatment) => ({
        package_id: packageId,
        treatment_id: treatment.treatment_id,
        quantity: treatment.quantity,
      }))

      await safelyUpdateRelationships("package_treatments", packageId, treatmentInserts, "treatment_id")
    }

    // Update products if provided
    if (updates.products) {
      const productInserts = updates.products.map((product) => ({
        package_id: packageId,
        product_id: product.product_id,
        quantity: product.quantity,
      }))

      await safelyUpdateRelationships("package_products", packageId, productInserts, "product_id")
    }

    // Update locations if provided
    if (updates.locations !== undefined) {
      try {
        const uniqueLocationIds = [...new Set(updates.locations)]
        const locationInserts = uniqueLocationIds.map((locationId) => ({
          package_id: packageId,
          location_id: locationId,
          is_active: true,
          custom_price: updates.location_prices?.[locationId] || null,
        }))

        await safelyUpdateRelationships("package_locations", packageId, locationInserts, "location_id")
      } catch (error) {
        console.error("Error updating package locations:", error)
        throw error
      }
    }

    console.log("✅ Package updated successfully")
    return updatedPackage
  } catch (error) {
    console.error("❌ Error in updatePackage:", error)
    throw error
  }
}

// Delete package
export async function deletePackage(packageId: string): Promise<boolean> {
  try {
    console.log(`🔄 Deleting package: ${packageId}`)

    // Soft delete the package
    const { error } = await supabaseAdmin
      .from("packages")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", packageId)

    if (error) {
      console.error("❌ Error deleting package:", error)
      throw new Error(error.message || "Failed to delete package")
    }

    console.log("✅ Package deleted successfully")
    return true
  } catch (error) {
    console.error("❌ Error in deletePackage:", error)
    throw error
  }
}

// Validate package at locations
export async function validatePackageAtLocations(
  packageData: CreatePackageData,
  locationIds: string[],
): Promise<ValidationResult> {
  const errors: string[] = []
  const warnings: string[] = []

  try {
    // Basic validation
    if (!packageData.name?.trim()) {
      errors.push("Package name is required")
    }

    if (packageData.total_price <= 0) {
      errors.push("Package price must be greater than 0")
    }

    if (packageData.treatments.length === 0 && packageData.products.length === 0) {
      errors.push("Package must include at least one treatment or product")
    }

    if (locationIds.length === 0) {
      errors.push("Package must be available at least one location")
    }

    // Validate treatments exist and are active
    if (packageData.treatments.length > 0) {
      const treatmentIds = packageData.treatments.map((t) => t.treatment_id)
      const { data: treatments, error: treatmentError } = await supabaseAdmin
        .from("treatments")
        .select("id, name, is_active")
        .in("id", treatmentIds)

      if (treatmentError) {
        errors.push("Failed to validate treatments")
      } else {
        const foundTreatmentIds = new Set(treatments?.map((t) => t.id) || [])
        const inactiveTreatments = treatments?.filter((t) => !t.is_active) || []

        packageData.treatments.forEach((pt) => {
          if (!foundTreatmentIds.has(pt.treatment_id)) {
            errors.push(`Treatment not found: ${pt.treatment_id}`)
          }
        })

        if (inactiveTreatments.length > 0) {
          warnings.push(`Some treatments are inactive: ${inactiveTreatments.map((t) => t.name).join(", ")}`)
        }
      }
    }

    // Validate products exist and are active
    if (packageData.products.length > 0) {
      const productIds = packageData.products.map((p) => p.product_id)
      const { data: products, error: productError } = await supabaseAdmin
        .from("products")
        .select("id, name, is_active")
        .in("id", productIds)

      if (productError) {
        errors.push("Failed to validate products")
      } else {
        const foundProductIds = new Set(products?.map((p) => p.id) || [])
        const inactiveProducts = products?.filter((p) => !p.is_active) || []

        packageData.products.forEach((pp) => {
          if (!foundProductIds.has(pp.product_id)) {
            errors.push(`Product not found: ${pp.product_id}`)
          }
        })

        if (inactiveProducts.length > 0) {
          warnings.push(`Some products are inactive: ${inactiveProducts.map((p) => p.name).join(", ")}`)
        }
      }
    }

    // Validate locations exist and are active
    const { data: locations, error: locationError } = await supabaseAdmin
      .from("locations")
      .select("id, name, is_active")
      .in("id", locationIds)

    if (locationError) {
      errors.push("Failed to validate locations")
    } else {
      const foundLocationIds = new Set(locations?.map((l) => l.id) || [])
      const inactiveLocations = locations?.filter((l) => !l.is_active) || []

      locationIds.forEach((locationId) => {
        if (!foundLocationIds.has(locationId)) {
          errors.push(`Location not found: ${locationId}`)
        }
      })

      if (inactiveLocations.length > 0) {
        warnings.push(`Some locations are inactive: ${inactiveLocations.map((l) => l.name).join(", ")}`)
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    }
  } catch (error) {
    console.error("Error validating package:", error)
    return {
      isValid: false,
      errors: ["Failed to validate package"],
      warnings: [],
    }
  }
}

// Get location availability for package
export async function getLocationAvailability(
  packageData: CreatePackageData,
  locationIds: string[],
): Promise<LocationAvailability[]> {
  const availability: LocationAvailability[] = []

  try {
    for (const locationId of locationIds) {
      // Get location info
      const { data: location, error: locationError } = await supabaseAdmin
        .from("locations")
        .select("id, name")
        .eq("id", locationId)
        .single()

      if (locationError || !location) {
        continue
      }

      const locationAvailability: LocationAvailability = {
        location_id: locationId,
        location_name: location.name,
        available_treatments: [],
        missing_treatments: [],
        available_products: [],
        missing_products: [],
        low_stock_products: [],
      }

      // Check treatment availability
      if (packageData.treatments.length > 0) {
        const treatmentIds = packageData.treatments.map((t) => t.treatment_id)

        // Get treatments available at this location
        const { data: locationTreatments, error: ltError } = await supabaseAdmin
          .from("treatment_location_settings")
          .select("treatment_id")
          .eq("location_id", locationId)
          .eq("is_available", true)
          .in("treatment_id", treatmentIds)

        if (!ltError && locationTreatments) {
          const availableTreatmentIds = new Set(locationTreatments.map((lt) => lt.treatment_id))

          packageData.treatments.forEach((pt) => {
            if (availableTreatmentIds.has(pt.treatment_id)) {
              locationAvailability.available_treatments.push(pt.treatment_id)
            } else {
              locationAvailability.missing_treatments.push(pt.treatment_id)
            }
          })
        }
      }

      // Check product availability and stock - using manual joins to avoid ambiguity
      if (packageData.products.length > 0) {
        const productIds = packageData.products.map((p) => p.product_id)

        // Get inventory data first
        const { data: inventoryData, error: invError } = await supabaseAdmin
          .from("product_inventory")
          .select("product_id, current_stock, reorder_level")
          .eq("location_id", locationId)
          .in("product_id", productIds)

        if (!invError && inventoryData) {
          // Get product names separately to avoid join issues
          const { data: productData, error: prodError } = await supabaseAdmin
            .from("products")
            .select("id, name")
            .in("id", productIds)

          const productMap = new Map(productData?.map((p) => [p.id, p.name]) || [])
          const availableProductIds = new Set(inventoryData.map((inv) => inv.product_id))

          packageData.products.forEach((pp) => {
            if (availableProductIds.has(pp.product_id)) {
              locationAvailability.available_products.push(pp.product_id)

              // Check stock levels
              const inventory = inventoryData.find((inv) => inv.product_id === pp.product_id)
              if (inventory && inventory.current_stock < pp.quantity) {
                locationAvailability.low_stock_products.push({
                  product_id: pp.product_id,
                  product_name: productMap.get(pp.product_id) || "Unknown Product",
                  current_stock: inventory.current_stock,
                  required_quantity: pp.quantity,
                })
              }
            } else {
              locationAvailability.missing_products.push(pp.product_id)
            }
          })
        }
      }

      availability.push(locationAvailability)
    }

    return availability
  } catch (error) {
    console.error("Error getting location availability:", error)
    return []
  }
}

// Calculate package value from treatments and products
export async function calculatePackageValue(
  treatmentItems: Array<{ treatment?: Treatment; quantity: number }>,
  productItems: Array<{ product?: Product; quantity: number }>,
): Promise<{
  treatmentTotal: number
  productTotal: number
  individualTotal: number
}> {
  const treatmentTotal = treatmentItems.reduce((sum, item) => {
    return sum + (item.treatment?.base_price || 0) * item.quantity
  }, 0)

  const productTotal = productItems.reduce((sum, item) => {
    return sum + (item.product?.base_retail_price || 0) * item.quantity
  }, 0)

  return {
    treatmentTotal,
    productTotal,
    individualTotal: treatmentTotal + productTotal,
  }
}

// Get package sessions
export async function getPackageSessions(locationId?: string): Promise<PackageSession[]> {
  try {
    console.log("🔄 Fetching package sessions...")

    let query = supabaseAdmin
      .from("package_sessions")
      .select(`
        *,
        package:packages(
          id,
          name,
          total_price
        ),
        client:client_profiles(
          id,
          full_name,
          first_name,
          last_name,
          email,
          phone
        ),
        location:locations(
          id,
          name,
          address
        )
      `)
      .order("created_at", { ascending: false })

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data: sessions, error } = await query

    if (error) {
      console.error("❌ Error fetching package sessions:", error)
      return []
    }

    console.log(`✅ Package sessions fetched: ${sessions?.length || 0}`)
    return sessions || []
  } catch (error) {
    console.error("❌ Error in getPackageSessions:", error)
    return []
  }
}

// Get expiring package sessions
export async function getExpiringPackageSessions(days = 30, locationId?: string): Promise<PackageSession[]> {
  try {
    console.log(`🔄 Fetching sessions expiring in ${days} days...`)

    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + days)

    let query = supabaseAdmin
      .from("package_sessions")
      .select(`
        *,
        package:packages(name),
        total_paid,
        status,
        is_active
      `)
      .eq("is_active", true)
      .not("expires_at", "is", null)
      .lte("expires_at", futureDate.toISOString())
      .order("expires_at", { ascending: true })

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data: sessions, error } = await query

    if (error) {
      console.error("❌ Error fetching expiring sessions:", error)
      return []
    }

    console.log(`✅ Expiring sessions fetched: ${sessions?.length || 0}`)
    return sessions || []
  } catch (error) {
    console.error("❌ Error in getExpiringPackageSessions:", error)
    return []
  }
}

// Get package performance summary
export async function getPackagePerformanceSummary(locationId?: string): Promise<PackagePerformanceSummary[]> {
  try {
    console.log("🔄 Fetching package performance summary...")

    let query = supabaseAdmin.from("package_sessions").select(`
        package_id,
        package:packages(name),
        total_paid,
        status,
        is_active
      `)

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data: sessions, error } = await query

    if (error) {
      console.error("❌ Error fetching performance data:", error)
      return []
    }

    // Group by package and calculate metrics
    const packageMap = new Map<
      string,
      {
        package_id: string
        package_name: string
        total_sold: number
        total_revenue: number
        active_sessions: number
        completed_sessions: number
        expired_sessions: number
      }
    >()

    sessions?.forEach((session) => {
      const packageId = session.package_id
      const packageName = session.package?.name || "Unknown Package"

      if (!packageMap.has(packageId)) {
        packageMap.set(packageId, {
          package_id: packageId,
          package_name: packageName,
          total_sold: 0,
          total_revenue: 0,
          active_sessions: 0,
          completed_sessions: 0,
          expired_sessions: 0,
        })
      }

      const packageData = packageMap.get(packageId)!
      packageData.total_sold += 1
      packageData.total_revenue += session.total_paid || 0

      if (session.status === "active") {
        packageData.active_sessions += 1
      } else if (session.status === "completed") {
        packageData.completed_sessions += 1
      } else if (session.status === "expired") {
        packageData.expired_sessions += 1
      }
    })

    // Convert to array and calculate utilization
    const performance: PackagePerformanceSummary[] = Array.from(packageMap.values()).map((pkg) => ({
      ...pkg,
      utilization_percentage: pkg.total_sold > 0 ? (pkg.completed_sessions / pkg.total_sold) * 100 : 0,
    }))

    console.log(`✅ Performance summary calculated for ${performance.length} packages`)
    return performance
  } catch (error) {
    console.error("❌ Error in getPackagePerformanceSummary:", error)
    return []
  }
}

// Create package session
export async function createPackageSession(sessionData: CreatePackageSessionData): Promise<PackageSession> {
  try {
    console.log("🔄 Creating package session...")

    // Get package details to determine default values
    const { data: packageDetails, error: packageError } = await supabaseAdmin
      .from("packages")
      .select("*")
      .eq("id", sessionData.package_id)
      .single()

    if (packageError) {
      console.error("❌ Error fetching package details:", packageError)
      throw new Error("Package not found")
    }

    // Calculate expiry date
    const purchaseDate = new Date()
    const expiryDate = new Date(purchaseDate)
    expiryDate.setMonth(expiryDate.getMonth() + packageDetails.expires_months)

    const newSession = {
      package_id: sessionData.package_id,
      client_id: sessionData.client_id,
      location_id: sessionData.location_id,
      total_sessions: sessionData.total_sessions || 1,
      sessions_remaining: sessionData.total_sessions || 1,
      sessions_used: 0,
      total_paid: sessionData.total_paid,
      purchase_date: purchaseDate.toISOString(),
      expires_at: expiryDate.toISOString(),
      status: "active" as const,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: session, error } = await supabaseAdmin.from("package_sessions").insert([newSession]).select().single()

    if (error) {
      console.error("❌ Error creating package session:", error)
      throw new Error(error.message || "Failed to create package session")
    }

    console.log("✅ Package session created successfully")
    return session
  } catch (error) {
    console.error("❌ Error in createPackageSession:", error)
    throw error
  }
}

// Use package session
export async function usePackageSession(sessionId: string): Promise<PackageSession | null> {
  try {
    console.log(`🔄 Using package session: ${sessionId}`)

    // Get current session
    const { data: currentSession, error: fetchError } = await supabaseAdmin
      .from("package_sessions")
      .select("*")
      .eq("id", sessionId)
      .single()

    if (fetchError) {
      console.error("❌ Error fetching session:", fetchError)
      throw new Error("Session not found")
    }

    if (!currentSession.is_active || currentSession.sessions_remaining <= 0) {
      throw new Error("Session is not active or has no remaining sessions")
    }

    // Update session
    const newSessionsRemaining = currentSession.sessions_remaining - 1
    const newSessionsUsed = currentSession.sessions_used + 1
    const newStatus = newSessionsRemaining === 0 ? "completed" : "active"
    const newIsActive = newSessionsRemaining > 0

    const { data: updatedSession, error: updateError } = await supabaseAdmin
      .from("package_sessions")
      .update({
        sessions_remaining: newSessionsRemaining,
        sessions_used: newSessionsUsed,
        status: newStatus,
        is_active: newIsActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", sessionId)
      .select()
      .single()

    if (updateError) {
      console.error("❌ Error updating session:", updateError)
      throw new Error(updateError.message || "Failed to update session")
    }

    console.log("✅ Package session used successfully")
    return updatedSession
  } catch (error) {
    console.error("❌ Error in usePackageSession:", error)
    throw error
  }
}

// Delete package session
export async function deletePackageSession(sessionId: string): Promise<boolean> {
  try {
    console.log(`🔄 Deleting package session: ${sessionId}`)

    const { error } = await supabaseAdmin.from("package_sessions").delete().eq("id", sessionId)

    if (error) {
      console.error("❌ Error deleting session:", error)
      throw new Error(error.message || "Failed to delete session")
    }

    console.log("✅ Package session deleted successfully")
    return true
  } catch (error) {
    console.error("❌ Error in deletePackageSession:", error)
    throw error
  }
}

// Check if package is expiring soon
export async function isPackageExpiringSoon(session: PackageSession, days = 30): Promise<boolean> {
  if (!session.expires_at) return false

  const expiryDate = new Date(session.expires_at)
  const warningDate = new Date()
  warningDate.setDate(warningDate.getDate() + days)

  return expiryDate <= warningDate
}

// Get days until expiration
export async function getDaysUntilExpiration(session: PackageSession): Promise<number> {
  if (!session.expires_at) return Number.POSITIVE_INFINITY

  const expiryDate = new Date(session.expires_at)
  const today = new Date()
  const diffTime = expiryDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  return Math.max(0, diffDays)
}

// Test product inventory system with improved error handling and manual joins
export async function testProductInventory(): Promise<{
  success: boolean
  message: string
  data?: any
}> {
  try {
    console.log("🧪 Testing product inventory system with manual joins...")

    // Test 1: Check if product_inventory table exists and has data
    const {
      data: inventoryData,
      error: inventoryError,
      count,
    } = await supabaseAdmin.from("product_inventory").select("*", { count: "exact" }).limit(5)

    if (inventoryError) {
      console.error("❌ Product inventory table error:", inventoryError)
      return {
        success: false,
        message: `Product inventory table error: ${inventoryError.message}`,
      }
    }

    console.log(`✅ Product inventory table accessible, records: ${count || 0}`)

    // Test 2: Manual join approach to avoid foreign key ambiguity
    const { data: sampleInventory, error: sampleError } = await supabaseAdmin
      .from("product_inventory")
      .select("*")
      .limit(3)

    if (sampleError) {
      return {
        success: false,
        message: `Failed to fetch sample inventory: ${sampleError.message}`,
      }
    }

    // Get product and location data separately
    const productIds = sampleInventory?.map((inv) => inv.product_id) || []
    const locationIds = sampleInventory?.map((inv) => inv.location_id) || []

    const { data: products, error: productError } = await supabaseAdmin
      .from("products")
      .select("id, name, brand, base_retail_price")
      .in("id", productIds)

    const { data: locations, error: locationError } = await supabaseAdmin
      .from("locations")
      .select("id, name")
      .in("id", locationIds)

    if (productError || locationError) {
      return {
        success: false,
        message: `Failed to fetch related data: ${productError?.message || locationError?.message}`,
      }
    }

    // Create maps for easy lookup
    const productMap = new Map(products?.map((p) => [p.id, p]) || [])
    const locationMap = new Map(locations?.map((l) => [l.id, l]) || [])

    // Manually join the data
    const joinedData = sampleInventory?.map((inv) => ({
      ...inv,
      product: productMap.get(inv.product_id),
      location: locationMap.get(inv.location_id),
    }))

    console.log(`✅ Manual join successful with ${joinedData?.length || 0} records`)

    return {
      success: true,
      message: `Product inventory system working with manual joins. Found ${count || 0} inventory records with ${joinedData?.length || 0} successful manual joins.`,
      data: {
        inventoryRecords: count || 0,
        joinRecords: joinedData?.length || 0,
        sampleInventory: joinedData?.slice(0, 3) || [],
        joinMethod: "manual",
      },
    }
  } catch (error) {
    console.error("❌ Product inventory test failed:", error)
    return {
      success: false,
      message: `Product inventory test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    }
  }
}

// Get product inventory by location using manual joins
export async function getProductInventoryByLocation(locationId: string) {
  try {
    console.log(`🔄 Fetching product inventory for location: ${locationId}`)

    // Get inventory data first
    const { data: inventoryData, error: inventoryError } = await supabaseAdmin
      .from("product_inventory")
      .select("*")
      .eq("location_id", locationId)
      .order("current_stock", { ascending: true })

    if (inventoryError) {
      console.error("❌ Error fetching product inventory:", inventoryError)
      throw new Error(`Failed to fetch product inventory: ${inventoryError.message}`)
    }

    // Get product data separately
    const productIds = inventoryData?.map((inv) => inv.product_id) || []
    const { data: productData, error: productError } = await supabaseAdmin
      .from("products")
      .select("id, name, brand, base_retail_price, sku")
      .in("id", productIds)

    if (productError) {
      console.error("❌ Error fetching product data:", productError)
      throw new Error(`Failed to fetch product data: ${productError.message}`)
    }

    // Create product map for easy lookup
    const productMap = new Map(productData?.map((p) => [p.id, p]) || [])

    // Manually join the data
    const joinedData = inventoryData?.map((inv) => ({
      ...inv,
      products: productMap.get(inv.product_id),
    }))

    console.log(`✅ Product inventory fetched: ${joinedData?.length || 0} records`)
    return joinedData || []
  } catch (error) {
    console.error("❌ Error in getProductInventoryByLocation:", error)
    throw error
  }
}

// Check product availability for packages
export async function checkProductAvailability(
  locationId: string,
  productRequirements: Array<{ product_id: string; quantity: number }>,
) {
  try {
    console.log(`🔄 Checking product availability for location: ${locationId}`)

    const productIds = productRequirements.map((pr) => pr.product_id)

    const { data, error } = await supabaseAdmin
      .from("product_inventory")
      .select("product_id, current_stock, quantity_available")
      .eq("location_id", locationId)
      .in("product_id", productIds)

    if (error) {
      console.error("❌ Error checking product availability:", error)
      throw new Error(`Failed to check product availability: ${error.message}`)
    }

    const inventory = new Map(data?.map((item) => [item.product_id, item]) || [])

    const availability = productRequirements.map((req) => {
      const inventoryItem = inventory.get(req.product_id)
      const availableQuantity = inventoryItem?.quantity_available || inventoryItem?.current_stock || 0

      return {
        product_id: req.product_id,
        required_quantity: req.quantity,
        available_quantity: availableQuantity,
        is_available: availableQuantity >= req.quantity,
      }
    })

    const result = {
      all_available: availability.every((item) => item.is_available),
      items: availability,
    }

    console.log(`✅ Product availability checked: ${availability.length} products`)
    return result
  } catch (error) {
    console.error("❌ Error in checkProductAvailability:", error)
    throw error
  }
}
