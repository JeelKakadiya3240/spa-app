"use server"

import { createClient } from "@supabase/supabase-js"

// Initialize Supabase client
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export type Package = {
  id: string
  name: string
  description: string | null
  total_price: number
  expires_months: number
  location_ids: string[]
  treatments: string[]
  products: string[]
  is_active: boolean
  created_at: string
  updated_at: string
  // Add location data for editing
  locations?: PackageLocation[]
}

export interface PackageTreatment {
  id: string
  package_id: string
  treatment_id: string
  quantity: number
  created_at: string
  // Joined treatment data
  treatment?: {
    id: string
    name: string
    description: string | null
    duration: number
    base_price: number
    category?: {
      id: string
      name: string
      color: string
    }
  }
}

export interface PackageProduct {
  id: string
  package_id: string
  product_id: string
  quantity: number
  created_at: string
  // Joined product data
  product?: {
    id: string
    name: string
    brand: string | null
    base_retail_price: number
    size_volume: string | null
    unit: string | null
    description: string | null
  }
}

export interface PackageLocation {
  id: string
  package_id: string
  location_id: string
  is_active: boolean
  custom_price?: number | null // Add custom price field
  created_at: string
  updated_at: string
  assigned_by: string | null
  // Joined location data
  location?: {
    id: string
    name: string
    city: string
    state: string
    slug: string
  }
}

export interface SimplePackage {
  id: string
  name: string
  description?: string
  price: number
  sessions: number
  expires_months: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface PackageSession {
  id: string
  package_id: string
  client_id: string
  location_id: string
  sessions_remaining: number
  sessions_used: number
  total_paid: number
  purchase_date: string
  expires_at: string
  is_active: boolean
  created_at: string
  updated_at: string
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
  location_ids?: string[]
  location_prices?: { [locationId: string]: number }
}

export interface UpdatePackageData {
  name?: string
  description?: string
  total_price?: number
  expires_months?: number
  is_active?: boolean
  treatments?: Array<{
    treatment_id: string
    quantity: number
  }>
  products?: Array<{
    product_id: string
    quantity: number
  }>
  location_ids?: string[]
  location_prices?: { [locationId: string]: number }
}

export interface CreatePackageSessionData {
  client_id: string
  package_id: string
  location_id: string
  total_paid: number
  payment_method?: string
  payment_reference?: string
  notes?: string
}

export interface PackageSessionUsage {
  id: string
  package_session_id: string
  treatment_id: string
  appointment_id: string | null
  used_at: string
  location_id: string
  notes: string | null
  created_at: string
  // Joined data
  treatment?: {
    id: string
    name: string
    duration: number
  }
  location?: {
    id: string
    name: string
  }
}

// Helper function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

// Helper function to deduplicate treatments/products by ID
function deduplicateById<T extends { treatment_id?: string; product_id?: string }>(items: T[]): T[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    const id = item.treatment_id || item.product_id
    if (!id || seen.has(id)) {
      return false
    }
    seen.add(id)
    return true
  })
}

// Helper function to safely update package relationships
async function safelyUpdateRelationships(
  tableName: string,
  packageId: string,
  newItems: any[],
  itemIdField: string,
): Promise<void> {
  try {
    console.log(`🔄 Safely updating ${tableName} for package ${packageId}`)

    // Step 1: Get existing items
    const { data: existingItems, error: fetchError } = await supabaseAdmin
      .from(tableName)
      .select("*")
      .eq("package_id", packageId)

    if (fetchError) {
      console.error(`Error fetching existing ${tableName}:`, fetchError)
      throw new Error(`Failed to fetch existing ${tableName}: ${fetchError.message}`)
    }

    const existingIds = new Set(existingItems?.map((item) => item[itemIdField]) || [])
    const newIds = new Set(newItems.map((item) => item[itemIdField]))

    console.log(`📊 ${tableName}: ${existingIds.size} existing, ${newIds.size} new`)

    // Step 2: Delete items that are no longer needed
    const toDelete = existingItems?.filter((item) => !newIds.has(item[itemIdField])) || []
    if (toDelete.length > 0) {
      console.log(`🗑️ Deleting ${toDelete.length} ${tableName} items`)

      for (const item of toDelete) {
        const { error: deleteError } = await supabaseAdmin.from(tableName).delete().eq("id", item.id)

        if (deleteError) {
          console.error(`Error deleting ${tableName} item:`, deleteError)
          // Continue with other deletions instead of failing completely
        }
      }
    }

    // Step 3: Insert new items that don't exist yet
    const toInsert = newItems.filter((item) => !existingIds.has(item[itemIdField]))
    if (toInsert.length > 0) {
      console.log(`➕ Inserting ${toInsert.length} new ${tableName} items`)

      // Insert items one by one to avoid batch conflicts
      for (const item of toInsert) {
        const { error: insertError } = await supabaseAdmin.from(tableName).insert(item)

        if (insertError) {
          console.error(`Error inserting ${tableName} item:`, insertError)
          // If it's a duplicate key error, it might already exist, so continue
          if (!insertError.message.includes("duplicate key")) {
            throw new Error(`Failed to insert ${tableName} item: ${insertError.message}`)
          }
        }
      }
    }

    // Step 4: Update existing items if needed
    if (tableName === "package_treatments" || tableName === "package_products") {
      const toUpdate = newItems.filter((item) => existingIds.has(item[itemIdField]))
      for (const newItem of toUpdate) {
        const existingItem = existingItems?.find((item) => item[itemIdField] === newItem[itemIdField])
        if (existingItem && existingItem.quantity !== newItem.quantity) {
          console.log(`🔄 Updating quantity for ${tableName} item`)

          const updateData: any = { quantity: newItem.quantity }

          const { error: updateError } = await supabaseAdmin
            .from(tableName)
            .update(updateData)
            .eq("id", existingItem.id)

          if (updateError) {
            console.error(`Error updating ${tableName} item:`, updateError)
            // Don't throw here, just log the error and continue
          }
        }
      }
    } else if (tableName === "package_locations") {
      // Special handling for package_locations to update custom_price
      const toUpdate = newItems.filter((item) => existingIds.has(item[itemIdField]))
      for (const newItem of toUpdate) {
        const existingItem = existingItems?.find((item) => item[itemIdField] === newItem[itemIdField])
        if (existingItem) {
          // Check if custom_price has changed
          const existingPrice = existingItem.custom_price
          const newPrice = newItem.custom_price

          if (existingPrice !== newPrice) {
            console.log(`🔄 Updating custom_price for location ${newItem.location_id}: ${existingPrice} -> ${newPrice}`)

            const updateData: any = {
              custom_price: newPrice,
              updated_at: new Date().toISOString(),
            }

            const { error: updateError } = await supabaseAdmin
              .from(tableName)
              .update(updateData)
              .eq("id", existingItem.id)

            if (updateError) {
              console.error(`Error updating ${tableName} item:`, updateError)
              // Don't throw here, just log the error and continue
            }
          }
        }
      }
    }

    console.log(`✅ Successfully updated ${tableName}`)
  } catch (error) {
    console.error(`Error in safelyUpdateRelationships for ${tableName}:`, error)
    throw error
  }
}

// Manual join for package treatments to avoid relationship issues
async function getPackageTreatmentsManual(packageId: string): Promise<PackageTreatment[]> {
  try {
    // Get package treatments
    const { data: packageTreatments, error: ptError } = await supabaseAdmin
      .from("package_treatments")
      .select("*")
      .eq("package_id", packageId)
      .order("created_at", { ascending: true })

    if (ptError) {
      console.error("Error fetching package treatments:", ptError)
      return []
    }

    if (!packageTreatments || packageTreatments.length === 0) {
      return []
    }

    // Get treatment details
    const treatmentIds = packageTreatments.map((pt) => pt.treatment_id)
    const { data: treatments, error: treatmentsError } = await supabaseAdmin
      .from("treatments")
      .select(`
        id,
        name,
        description,
        duration,
        base_price,
        treatment_categories,
        category:treatment_categories(
          id,
          name,
          color
        )
      `)
      .in("id", treatmentIds)

    if (treatmentsError) {
      console.error("Error fetching treatments:", treatmentsError)
      return packageTreatments.map((pt) => ({ ...pt, treatment: undefined }))
    }

    // Manually join the data
    return packageTreatments.map((pt) => {
      const treatment = treatments?.find((t) => t.id === pt.treatment_id)
      return {
        ...pt,
        treatment: treatment || undefined,
      }
    })
  } catch (error) {
    console.error("Error in getPackageTreatmentsManual:", error)
    return []
  }
}

// Manual join for package products to avoid relationship issues
async function getPackageProductsManual(packageId: string): Promise<PackageProduct[]> {
  try {
    // Get package products
    const { data: packageProducts, error: ppError } = await supabaseAdmin
      .from("package_products")
      .select("*")
      .eq("package_id", packageId)
      .order("created_at", { ascending: true })

    if (ppError) {
      console.error("Error fetching package products:", ppError)
      return []
    }

    if (!packageProducts || packageProducts.length === 0) {
      return []
    }

    // Get product details
    const productIds = packageProducts.map((pp) => pp.product_id)
    const { data: products, error: productsError } = await supabaseAdmin
      .from("products")
      .select(`
        id,
        name,
        brand,
        base_retail_price,
        size_volume,
        unit,
        description
      `)
      .in("id", productIds)

    if (productsError) {
      console.error("Error fetching products:", productsError)
      return packageProducts.map((pp) => ({ ...pp, product: undefined }))
    }

    // Manually join the data
    return packageProducts.map((pp) => {
      const product = products?.find((p) => p.id === pp.product_id)
      return {
        ...pp,
        product: product || undefined,
      }
    })
  } catch (error) {
    console.error("Error in getPackageProductsManual:", error)
    return []
  }
}

// Manual join for package locations to avoid relationship issues
async function getPackageLocationsManual(packageId: string): Promise<PackageLocation[]> {
  try {
    // Get package locations (including custom_price)
    const { data: packageLocations, error: plError } = await supabaseAdmin
      .from("package_locations")
      .select("*") // This will now include custom_price
      .eq("package_id", packageId)
      .eq("is_active", true)
      .order("created_at", { ascending: true })

    if (plError) {
      console.error("Error fetching package locations:", plError)
      return []
    }

    if (!packageLocations || packageLocations.length === 0) {
      return []
    }

    // Get location details
    const locationIds = packageLocations.map((pl) => pl.location_id)
    const { data: locations, error: locationsError } = await supabaseAdmin
      .from("locations")
      .select(`
        id,
        name,
        city,
        state,
        slug
      `)
      .in("id", locationIds)

    if (locationsError) {
      console.error("Error fetching locations:", locationsError)
      return packageLocations.map((pl) => ({ ...pl, location: undefined }))
    }

    // Manually join the data
    return packageLocations.map((pl) => {
      const location = locations?.find((l) => l.id === pl.location_id)
      return {
        ...pl,
        location: location || undefined,
      }
    })
  } catch (error) {
    console.error("Error in getPackageLocationsManual:", error)
    return []
  }
}

// REQUIRED EXPORT: Get all packages (alias for getPackagesWithDetails)
export async function getPackages(): Promise<Package[]> {
  return getPackagesWithDetails()
}

// Get all packages with manual joins to avoid relationship issues
export async function getPackagesWithDetails(): Promise<Package[]> {
  try {
    console.log("🔄 getPackagesWithDetails called")

    // Get basic packages first
    const { data: packages, error: packagesError } = await supabaseAdmin
      .from("packages")
      .select("*")
      .eq("is_active", true)
      .order("name")

    if (packagesError) {
      console.error("Error fetching packages:", packagesError)
      if (packagesError.message.includes("does not exist")) {
        console.log("Packages table doesn't exist yet, returning empty array")
        return []
      }
      throw new Error(packagesError.message)
    }

    if (!packages || packages.length === 0) {
      console.log("No packages found")
      return []
    }

    // Enhance each package with related data using separate queries
    const enhancedPackages = await Promise.all(
      packages.map(async (pkg) => {
        const packageData: Package = {
          ...pkg,
          treatments: [],
          products: [],
          location_ids: [],
          locations: [], // Add locations array for editing
        }

        try {
          // Get package treatments with manual join
          const treatments = await getPackageTreatmentsManual(pkg.id)
          packageData.treatments = treatments

          // Get package products with manual join
          const products = await getPackageProductsManual(pkg.id)
          packageData.products = products

          // Get package locations with manual join (including custom prices)
          const locations = await getPackageLocationsManual(pkg.id)
          packageData.location_ids = locations.map((loc) => loc.location_id)
          packageData.locations = locations // Store full location data for editing
        } catch (error) {
          console.warn(`Warning: Could not load related data for package ${pkg.id}:`, error)
        }

        return packageData
      }),
    )

    console.log(`✅ Packages fetched: ${enhancedPackages.length}`)
    return enhancedPackages
  } catch (err) {
    console.error("Error in getPackagesWithDetails:", err)
    return []
  }
}

// Get package by ID
export async function getPackageById(id: string): Promise<Package | null> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid package ID format")
    }

    const { data, error } = await supabaseAdmin.from("packages").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("Error fetching package:", error)
      throw error
    }

    // Transform the data to match the expected format
    const packageData: Package = {
      ...data,
      location_ids: [],
      treatments: [],
      products: [],
      locations: [],
    }

    try {
      // Get treatments
      const treatments = await getPackageTreatmentsManual(id)
      packageData.treatments = treatments
    } catch (error) {
      console.warn("Could not load package treatments:", error)
      packageData.treatments = []
    }

    try {
      // Get products
      const products = await getPackageProductsManual(id)
      packageData.products = products
    } catch (error) {
      console.warn("Could not load package products:", error)
      packageData.products = []
    }

    try {
      // Get locations (including custom prices)
      const locations = await getPackageLocationsManual(id)
      packageData.location_ids = locations.map((loc) => loc.location_id)
      packageData.locations = locations // Store full location data
    } catch (error) {
      console.warn("Could not load package locations:", error)
      packageData.location_ids = []
      packageData.locations = []
    }

    return packageData
  } catch (error) {
    console.error("Error in getPackageById:", error)
    throw error
  }
}

// Get package treatments (using manual join)
export async function getPackageTreatments(packageId: string): Promise<PackageTreatment[]> {
  return getPackageTreatmentsManual(packageId)
}

// Get package products (using manual join)
export async function getPackageProducts(packageId: string): Promise<PackageProduct[]> {
  return getPackageProductsManual(packageId)
}

// Get package locations (using manual join)
export async function getPackageLocations(packageId: string): Promise<PackageLocation[]> {
  return getPackageLocationsManual(packageId)
}

// Get package statistics
export async function getPackageStats(packageId: string): Promise<{
  total_sessions: number
  active_sessions: number
  expired_sessions: number
  completed_sessions: number
  total_revenue: number
}> {
  try {
    if (!isValidUUID(packageId)) {
      throw new Error("Invalid package ID format")
    }

    const { data, error } = await supabaseAdmin
      .from("package_sessions")
      .select("status, total_paid")
      .eq("package_id", packageId)

    if (error) {
      console.error("Error fetching package stats:", error)
      if (error.message.includes("does not exist")) {
        return {
          total_sessions: 0,
          active_sessions: 0,
          expired_sessions: 0,
          completed_sessions: 0,
          total_revenue: 0,
        }
      }
      throw error
    }

    const sessions = data || []
    const stats = {
      total_sessions: sessions.length,
      active_sessions: sessions.filter((s) => s.status === "active").length,
      expired_sessions: sessions.filter((s) => s.status === "expired").length,
      completed_sessions: sessions.filter((s) => s.status === "completed").length,
      total_revenue: sessions.reduce((sum, s) => sum + s.total_paid, 0),
    }

    return stats
  } catch (error) {
    console.error("Error in getPackageStats:", error)
    return {
      total_sessions: 0,
      active_sessions: 0,
      expired_sessions: 0,
      completed_sessions: 0,
      total_revenue: 0,
    }
  }
}

// Create new package
export async function createPackage(packageData: CreatePackageData): Promise<Package> {
  try {
    console.log("🔄 Creating package:", packageData.name)

    // Create the main package record
    const { data: newPackage, error: packageError } = await supabaseAdmin
      .from("packages")
      .insert([
        {
          name: packageData.name?.trim() || "",
          description: packageData.description?.trim() || null,
          total_price: packageData.total_price || 0,
          expires_months: packageData.expires_months || 6,
          is_active: true,
        },
      ])
      .select()
      .single()

    if (packageError) {
      console.error("Error creating package:", packageError)
      throw new Error(packageError.message)
    }

    console.log("✅ Package created:", newPackage.id)

    // Add treatments if provided (deduplicate first)
    if (packageData.treatments && packageData.treatments.length > 0) {
      try {
        const uniqueTreatments = deduplicateById(packageData.treatments)
        const treatmentInserts = uniqueTreatments.map((treatment) => ({
          package_id: newPackage.id,
          treatment_id: treatment.treatment_id,
          quantity: treatment.quantity,
        }))

        const { error: treatmentError } = await supabaseAdmin.from("package_treatments").insert(treatmentInserts)

        if (treatmentError) {
          console.error("Error adding package treatments:", treatmentError)
        } else {
          console.log("✅ Package treatments added")
        }
      } catch (error) {
        console.warn("Could not add package treatments:", error)
      }
    }

    // Add products if provided (deduplicate first)
    if (packageData.products && packageData.products.length > 0) {
      try {
        const uniqueProducts = deduplicateById(packageData.products)
        const productInserts = uniqueProducts.map((product) => ({
          package_id: newPackage.id,
          product_id: product.product_id,
          quantity: product.quantity,
        }))

        const { error: productError } = await supabaseAdmin.from("package_products").insert(productInserts)

        if (productError) {
          console.error("Error adding package products:", productError)
        } else {
          console.log("✅ Package products added")
        }
      } catch (error) {
        console.warn("Could not add package products:", error)
      }
    }

    // Add location assignments if provided (deduplicate first)
    if (packageData.location_ids && packageData.location_ids.length > 0) {
      try {
        const uniqueLocationIds = [...new Set(packageData.location_ids)]
        const locationInserts = uniqueLocationIds.map((locationId) => ({
          package_id: newPackage.id,
          location_id: locationId,
          is_active: true,
          custom_price: packageData.location_prices?.[locationId] || null, // Add custom price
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

    return newPackage
  } catch (err) {
    console.error("Error in createPackage:", err)
    throw new Error("Failed to create package")
  }
}

// Update package
export async function updatePackage(id: string, packageData: UpdatePackageData): Promise<Package> {
  try {
    console.log(`🔄 Updating package: ${id}`)
    console.log("🔄 Package data:", packageData)

    // Update basic package info
    const updateData: any = {}
    if (packageData.name !== undefined) updateData.name = packageData.name?.trim() || ""
    if (packageData.description !== undefined) updateData.description = packageData.description?.trim() || null
    if (packageData.total_price !== undefined) updateData.total_price = packageData.total_price || 0
    if (packageData.expires_months !== undefined) updateData.expires_months = packageData.expires_months || 6
    if (packageData.is_active !== undefined) updateData.is_active = packageData.is_active
    updateData.updated_at = new Date().toISOString()

    const { data: updatedPackage, error } = await supabaseAdmin
      .from("packages")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating package:", error)
      throw new Error(error.message)
    }

    console.log("✅ Package basic info updated")

    // Update treatments if provided
    if (packageData.treatments !== undefined) {
      try {
        // Deduplicate treatments to avoid unique constraint violations
        const uniqueTreatments = deduplicateById(packageData.treatments)

        const treatmentInserts = uniqueTreatments.map((treatment) => ({
          package_id: id,
          treatment_id: treatment.treatment_id,
          quantity: treatment.quantity,
        }))

        await safelyUpdateRelationships("package_treatments", id, treatmentInserts, "treatment_id")
      } catch (error) {
        console.error("Error updating package treatments:", error)
        throw error
      }
    }

    // Update products if provided
    if (packageData.products !== undefined) {
      try {
        // Deduplicate products to avoid unique constraint violations
        const uniqueProducts = deduplicateById(packageData.products)

        const productInserts = uniqueProducts.map((product) => ({
          package_id: id,
          product_id: product.product_id,
          quantity: product.quantity,
        }))

        await safelyUpdateRelationships("package_products", id, productInserts, "product_id")
      } catch (error) {
        console.error("Error updating package products:", error)
        throw error
      }
    }

    // Update locations if provided
    if (packageData.location_ids !== undefined) {
      try {
        console.log("🔄 Updating package locations...")
        console.log("🔄 Location IDs:", packageData.location_ids)
        console.log("🔄 Location prices:", packageData.location_prices)

        // Deduplicate location IDs to avoid unique constraint violations
        const uniqueLocationIds = [...new Set(packageData.location_ids)]

        const locationInserts = uniqueLocationIds.map((locationId) => ({
          package_id: id,
          location_id: locationId,
          is_active: true,
          custom_price: packageData.location_prices?.[locationId] || null, // Add custom price
        }))

        console.log("🔄 Location inserts:", locationInserts)

        await safelyUpdateRelationships("package_locations", id, locationInserts, "location_id")
      } catch (error) {
        console.error("Error updating package locations:", error)
        throw error
      }
    }

    return updatedPackage
  } catch (err) {
    console.error("Error in updatePackage:", err)
    throw err
  }
}

// Delete package (soft delete)
export async function deletePackage(id: string): Promise<boolean> {
  try {
    console.log(`🔄 Deleting package: ${id}`)

    const { error } = await supabaseAdmin.from("packages").update({ is_active: false }).eq("id", id)

    if (error) {
      console.error("Error deleting package:", error)
      throw new Error(error.message)
    }

    console.log("✅ Package deleted successfully")
    return true
  } catch (err) {
    console.error("Error in deletePackage:", err)
    throw new Error("Failed to delete package")
  }
}

// Purchase package (create package session)
export async function purchasePackage(sessionData: CreatePackageSessionData): Promise<PackageSession> {
  try {
    console.log("🔄 Creating package session:", sessionData)

    // Validate required fields
    if (!isValidUUID(sessionData.client_id)) {
      throw new Error("Invalid client ID format")
    }
    if (!isValidUUID(sessionData.package_id)) {
      throw new Error("Invalid package ID format")
    }
    if (!isValidUUID(sessionData.location_id)) {
      throw new Error("Invalid location ID format")
    }
    if (sessionData.total_paid < 0) {
      throw new Error("Payment amount cannot be negative")
    }

    // Get package details to calculate total sessions and expiration
    const packageDetails = await getPackageById(sessionData.package_id)
    if (!packageDetails) {
      throw new Error("Package not found")
    }

    // Calculate total sessions from package treatments
    const totalSessions = packageDetails.treatments?.reduce((sum, pt) => sum + pt.quantity, 0) || 0
    if (totalSessions === 0) {
      throw new Error("Package has no treatments configured")
    }

    // Calculate expiration date
    const expiresAt = new Date()
    expiresAt.setMonth(expiresAt.getMonth() + packageDetails.expires_months)

    const { data, error } = await supabaseAdmin
      .from("package_sessions")
      .insert({
        client_id: sessionData.client_id,
        package_id: sessionData.package_id,
        location_id: sessionData.location_id,
        total_paid: sessionData.total_paid,
        sessions_remaining: totalSessions,
        total_sessions: totalSessions,
        expires_at: expiresAt.toISOString(),
        status: "active",
        payment_method: sessionData.payment_method || null,
        payment_reference: sessionData.payment_reference || null,
        notes: sessionData.notes || null,
      })
      .select("*")
      .single()

    if (error) {
      console.error("Error creating package session:", error)
      throw new Error(`Failed to purchase package: ${error.message}`)
    }

    console.log("✅ Package session created successfully:", data.id)
    return data as PackageSession
  } catch (error) {
    console.error("❌ Error in purchasePackage:", error)
    throw error
  }
}

// Get client package sessions
export async function getClientPackageSessions(
  clientId: string,
  filters: {
    status?: "active" | "expired" | "cancelled" | "completed"
    locationId?: string
  } = {},
): Promise<PackageSession[]> {
  try {
    if (!isValidUUID(clientId)) {
      throw new Error("Invalid client ID format")
    }

    let query = supabaseAdmin.from("package_sessions").select("*").eq("client_id", clientId)

    if (filters.status) {
      query = query.eq("status", filters.status)
    }

    if (filters.locationId) {
      query = query.eq("location_id", filters.locationId)
    }

    const { data, error } = await query.order("purchased_at", { ascending: false })

    if (error) {
      console.error("Error fetching client package sessions:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getClientPackageSessions:", error)
    return []
  }
}

// Use package session (decrement remaining sessions)
export async function usePackageSession(
  sessionId: string,
  treatmentId: string,
  locationId: string,
  appointmentId?: string,
  notes?: string,
): Promise<void> {
  try {
    if (!isValidUUID(sessionId) || !isValidUUID(treatmentId) || !isValidUUID(locationId)) {
      throw new Error("Invalid ID format")
    }

    // Get current session
    const { data: session, error: sessionError } = await supabaseAdmin
      .from("package_sessions")
      .select("sessions_remaining, status")
      .eq("id", sessionId)
      .single()

    if (sessionError) {
      console.error("Error fetching package session:", sessionError)
      throw new Error("Package session not found")
    }

    if (session.status !== "active") {
      throw new Error("Package session is not active")
    }

    if (session.sessions_remaining <= 0) {
      throw new Error("No sessions remaining in package")
    }

    // Record usage
    const { error: usageError } = await supabaseAdmin.from("package_session_usage").insert({
      package_session_id: sessionId,
      treatment_id: treatmentId,
      appointment_id: appointmentId || null,
      location_id: locationId,
      notes: notes || null,
    })

    if (usageError) {
      console.error("Error recording package usage:", usageError)
      throw new Error("Failed to record package usage")
    }

    // Decrement remaining sessions
    const newRemaining = session.sessions_remaining - 1
    const newStatus = newRemaining === 0 ? "completed" : "active"

    const { error: updateError } = await supabaseAdmin
      .from("package_sessions")
      .update({
        sessions_remaining: newRemaining,
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", sessionId)

    if (updateError) {
      console.error("Error updating package session:", updateError)
      throw new Error("Failed to update package session")
    }
  } catch (error) {
    console.error("Error in usePackageSession:", error)
    throw error
  }
}

// Get package session usage history
export async function getPackageSessionUsage(sessionId: string): Promise<PackageSessionUsage[]> {
  try {
    if (!isValidUUID(sessionId)) {
      throw new Error("Invalid session ID format")
    }

    const { data, error } = await supabaseAdmin
      .from("package_session_usage")
      .select("*")
      .eq("package_session_id", sessionId)
      .order("used_at", { ascending: false })

    if (error) {
      console.error("Error fetching package usage:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getPackageSessionUsage:", error)
    return []
  }
}

// REQUIRED EXPORT: Check if package can be assigned to location (all treatments available)
export async function validatePackageForLocation(
  packageId: string,
  locationId: string,
): Promise<{
  canAssign: boolean
  missingTreatments: Array<{
    id: string
    name: string
    base_price: number
    duration: number
  }>
  availableTreatments: Array<{
    id: string
    name: string
  }>
}> {
  try {
    if (!isValidUUID(packageId) || !isValidUUID(locationId)) {
      throw new Error("Invalid package ID or location ID format")
    }

    // Get package treatments
    const packageTreatments = await getPackageTreatments(packageId)

    // Get location treatments
    const { data: locationTreatments, error: locationError } = await supabaseAdmin
      .from("treatment_location_settings")
      .select("treatment_id")
      .eq("location_id", locationId)
      .eq("is_available", true)

    if (locationError) {
      console.error("Error fetching location treatments:", locationError)
      return {
        canAssign: false,
        missingTreatments: [],
        availableTreatments: [],
      }
    }

    const locationTreatmentIds = new Set(locationTreatments?.map((lt) => lt.treatment_id) || [])

    const missingTreatments: any[] = []
    const availableTreatments: any[] = []

    for (const pt of packageTreatments) {
      if (pt.treatment && locationTreatmentIds.has(pt.treatment.id)) {
        availableTreatments.push({
          id: pt.treatment.id,
          name: pt.treatment.name,
        })
      } else if (pt.treatment) {
        missingTreatments.push({
          id: pt.treatment.id,
          name: pt.treatment.name,
          base_price: pt.treatment.base_price,
          duration: pt.treatment.duration,
        })
      }
    }

    return {
      canAssign: missingTreatments.length === 0,
      missingTreatments,
      availableTreatments,
    }
  } catch (error) {
    console.error("Error in validatePackageForLocation:", error)
    return {
      canAssign: false,
      missingTreatments: [],
      availableTreatments: [],
    }
  }
}

// REQUIRED EXPORT: Assign package to location
export async function assignPackageToLocation(packageId: string, locationId: string): Promise<boolean> {
  try {
    console.log(`🔄 Assigning package ${packageId} to location ${locationId}`)

    const { error } = await supabaseAdmin.from("package_locations").upsert(
      {
        package_id: packageId,
        location_id: locationId,
        is_active: true,
      },
      {
        onConflict: "package_id,location_id",
      },
    )

    if (error) {
      console.error("❌ Error assigning package to location:", error)
      throw new Error(error.message || "Failed to assign package to location")
    }

    console.log("✅ Package assigned to location successfully")
    return true
  } catch (error) {
    console.error("❌ Error in assignPackageToLocation:", error)
    throw error
  }
}

// REQUIRED EXPORT: Remove package from location
export async function removePackageFromLocation(packageId: string, locationId: string): Promise<boolean> {
  try {
    console.log(`🔄 Removing package ${packageId} from location ${locationId}`)

    const { error } = await supabaseAdmin
      .from("package_locations")
      .update({ is_active: false })
      .eq("package_id", packageId)
      .eq("location_id", locationId)

    if (error) {
      console.error("❌ Error removing package from location:", error)
      throw new Error(error.message || "Failed to remove package from location")
    }

    console.log("✅ Package removed from location successfully")
    return true
  } catch (error) {
    console.error("❌ Error in removePackageFromLocation:", error)
    throw error
  }
}

// Get packages by location
export async function getPackagesByLocation(locationId: string): Promise<Package[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("packages")
      .select(`
        *,
        package_locations!inner(location_id)
      `)
      .eq("package_locations.location_id", locationId)
      .eq("package_locations.is_active", true)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching packages by location:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in getPackagesByLocation:", error)
    throw error
  }
}

// Get package analytics
export async function getPackageAnalytics(locationId?: string): Promise<any> {
  try {
    let query = supabaseAdmin.from("package_sessions").select(`
        *,
        package:packages(name),
        client:client_profiles(full_name)
      `)

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching package analytics:", error)
      throw new Error(error.message)
    }

    // Calculate analytics
    const totalSessions = data?.length || 0
    const totalRevenue = data?.reduce((sum, session) => sum + (session.total_paid || 0), 0) || 0
    const activeSessions = data?.filter((session) => session.is_active && session.sessions_remaining > 0).length || 0
    const expiredSessions = data?.filter((session) => new Date(session.expires_at) < new Date()).length || 0

    return {
      totalSessions,
      totalRevenue,
      activeSessions,
      expiredSessions,
      sessions: data || [],
    }
  } catch (error) {
    console.error("Error in getPackageAnalytics:", error)
    throw error
  }
}
