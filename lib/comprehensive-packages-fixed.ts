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

// Get available treatments for package creation
export async function getAvailableTreatments(): Promise<Treatment[]> {
  try {
    console.log("🔄 Fetching available treatments...")

    const { data, error } = await supabaseAdmin
      .from("treatments")
      .select("id, name, base_price, duration_minutes as duration, description, is_active")
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ Error fetching treatments:", error)
      throw new Error(`Failed to fetch treatments: ${error.message}`)
    }

    console.log(`✅ Treatments fetched: ${data?.length || 0}`)
    return data || []
  } catch (error) {
    console.error("❌ Error in getAvailableTreatments:", error)
    throw error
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
      throw new Error(`Failed to fetch products: ${error.message}`)
    }

    console.log(`✅ Products fetched: ${data?.length || 0}`)
    return data || []
  } catch (error) {
    console.error("❌ Error in getAvailableProducts:", error)
    throw error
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
      throw new Error(`Failed to fetch locations: ${error.message}`)
    }

    console.log(`✅ Locations fetched: ${data?.length || 0}`)
    return data || []
  } catch (error) {
    console.error("❌ Error in getActiveLocations:", error)
    throw error
  }
}

// Test product inventory system with fallback for missing foreign keys
export async function testProductInventory(): Promise<{
  success: boolean
  message: string
  data?: any
}> {
  try {
    console.log("🧪 Testing product inventory system...")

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

    // Test 2: Try different join approaches
    let joinData = null
    let joinError = null
    let joinMethod = "none"

    // Method 1: Try inner join (preferred)
    try {
      const { data, error } = await supabaseAdmin
        .from("product_inventory")
        .select(`
          id,
          product_id,
          location_id,
          current_stock,
          reorder_level,
          unit_cost,
          location_price,
          quantity_available,
          quantity_reserved,
          products!inner (
            id,
            name,
            sku,
            brand,
            base_retail_price
          )
        `)
        .limit(3)

      if (!error && data) {
        joinData = data
        joinMethod = "inner_join"
      } else {
        joinError = error
      }
    } catch (err) {
      joinError = err as any
    }

    // Method 2: Try left join if inner join fails
    if (!joinData && joinError) {
      try {
        const { data, error } = await supabaseAdmin
          .from("product_inventory")
          .select(`
            id,
            product_id,
            location_id,
            current_stock,
            reorder_level,
            unit_cost,
            location_price,
            quantity_available,
            quantity_reserved,
            products (
              id,
              name,
              sku,
              brand,
              base_retail_price
            )
          `)
          .limit(3)

        if (!error && data) {
          joinData = data
          joinMethod = "left_join"
        } else {
          joinError = error
        }
      } catch (err) {
        joinError = err as any
      }
    }

    // Method 3: Manual join if both fail
    if (!joinData && joinError) {
      try {
        console.log("🔄 Attempting manual join approach...")

        const { data: inventoryOnly, error: invError } = await supabaseAdmin
          .from("product_inventory")
          .select("*")
          .limit(3)

        if (invError) {
          throw invError
        }

        const productIds = inventoryOnly?.map((inv) => inv.product_id) || []
        const { data: productsOnly, error: prodError } = await supabaseAdmin
          .from("products")
          .select("*")
          .in("id", productIds)

        if (prodError) {
          throw prodError
        }

        // Manually join the data
        const productMap = new Map(productsOnly?.map((p) => [p.id, p]) || [])
        joinData = inventoryOnly?.map((inv) => ({
          ...inv,
          products: productMap.get(inv.product_id) || null,
        }))

        joinMethod = "manual_join"
      } catch (err) {
        joinError = err as any
      }
    }

    if (joinData && joinData.length > 0) {
      console.log(`✅ Product inventory joins working via ${joinMethod}, records: ${joinData.length}`)

      return {
        success: true,
        message: `Product inventory system working correctly via ${joinMethod}. Found ${count || 0} inventory records with ${joinData.length} successful joins.`,
        data: {
          inventoryRecords: count || 0,
          joinRecords: joinData.length,
          joinMethod,
          sampleInventory: joinData.slice(0, 3),
        },
      }
    } else {
      console.error("❌ All join methods failed:", joinError)

      return {
        success: false,
        message: `Product inventory joins failed. Error: ${joinError?.message || "Unknown error"}. Foreign key constraint may be missing.`,
        data: {
          inventoryRecords: count || 0,
          joinRecords: 0,
          joinError: joinError?.message || "Unknown error",
          inventorySample: inventoryData?.slice(0, 2) || [],
        },
      }
    }
  } catch (error) {
    console.error("❌ Product inventory test failed:", error)
    return {
      success: false,
      message: `Product inventory test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    }
  }
}

// Get product inventory by location with fallback
export async function getProductInventoryByLocation(locationId: string) {
  try {
    console.log(`🔄 Fetching product inventory for location: ${locationId}`)

    // Try inner join first
    let { data, error } = await supabaseAdmin
      .from("product_inventory")
      .select(`
        *,
        products!inner (
          id,
          name,
          brand,
          base_retail_price,
          sku
        )
      `)
      .eq("location_id", locationId)
      .order("current_stock", { ascending: true })

    // If inner join fails, try left join
    if (error) {
      console.log("🔄 Inner join failed, trying left join...")
      const result = await supabaseAdmin
        .from("product_inventory")
        .select(`
          *,
          products (
            id,
            name,
            brand,
            base_retail_price,
            sku
          )
        `)
        .eq("location_id", locationId)
        .order("current_stock", { ascending: true })

      data = result.data
      error = result.error
    }

    // If both joins fail, do manual join
    if (error) {
      console.log("🔄 Left join failed, doing manual join...")

      const { data: inventoryData, error: invError } = await supabaseAdmin
        .from("product_inventory")
        .select("*")
        .eq("location_id", locationId)
        .order("current_stock", { ascending: true })

      if (invError) {
        throw new Error(`Failed to fetch product inventory: ${invError.message}`)
      }

      const productIds = inventoryData?.map((inv) => inv.product_id) || []
      if (productIds.length > 0) {
        const { data: productsData, error: prodError } = await supabaseAdmin
          .from("products")
          .select("id, name, brand, base_retail_price, sku")
          .in("id", productIds)

        if (!prodError && productsData) {
          const productMap = new Map(productsData.map((p) => [p.id, p]))
          data = inventoryData?.map((inv) => ({
            ...inv,
            products: productMap.get(inv.product_id) || null,
          }))
        } else {
          data = inventoryData
        }
      } else {
        data = inventoryData
      }
    }

    console.log(`✅ Product inventory fetched: ${data?.length || 0} records`)
    return data || []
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

// Placeholder functions for the missing exports (these would need full implementation)
export async function getPackages(filters: { locationId?: string; isActive?: boolean } = {}): Promise<Package[]> {
  // Implementation would go here
  return []
}

export async function createPackage(packageData: CreatePackageData): Promise<Package> {
  // Implementation would go here
  throw new Error("Not implemented")
}

export async function updatePackage(packageId: string, updates: Partial<CreatePackageData>): Promise<Package> {
  // Implementation would go here
  throw new Error("Not implemented")
}

export async function validatePackageAtLocations(
  packageData: CreatePackageData,
  locationIds: string[],
): Promise<ValidationResult> {
  // Implementation would go here
  return { isValid: false, errors: ["Not implemented"], warnings: [] }
}

export async function getLocationAvailability(
  packageData: CreatePackageData,
  locationIds: string[],
): Promise<LocationAvailability[]> {
  // Implementation would go here
  return []
}

export async function calculatePackageValue(
  treatmentItems: Array<{ treatment?: Treatment; quantity: number }>,
  productItems: Array<{ product?: Product; quantity: number }>,
): Promise<{
  treatmentTotal: number
  productTotal: number
  individualTotal: number
}> {
  // Implementation would go here
  return { treatmentTotal: 0, productTotal: 0, individualTotal: 0 }
}

export async function getPackageSessions(locationId?: string): Promise<PackageSession[]> {
  // Implementation would go here
  return []
}

export async function getExpiringPackageSessions(days = 30, locationId?: string): Promise<PackageSession[]> {
  // Implementation would go here
  return []
}

export async function getPackagePerformanceSummary(locationId?: string): Promise<PackagePerformanceSummary[]> {
  // Implementation would go here
  return []
}

export async function createPackageSession(sessionData: CreatePackageSessionData): Promise<PackageSession> {
  // Implementation would go here
  throw new Error("Not implemented")
}

export async function usePackageSession(sessionId: string): Promise<PackageSession | null> {
  // Implementation would go here
  return null
}

export async function deletePackageSession(sessionId: string): Promise<boolean> {
  // Implementation would go here
  return false
}

export async function isPackageExpiringSoon(session: PackageSession, days = 30): Promise<boolean> {
  if (!session.expires_at) return false

  const expiryDate = new Date(session.expires_at)
  const warningDate = new Date()
  warningDate.setDate(warningDate.getDate() + days)

  return expiryDate <= warningDate
}

export async function getDaysUntilExpiration(session: PackageSession): Promise<number> {
  if (!session.expires_at) return Number.POSITIVE_INFINITY

  const expiryDate = new Date(session.expires_at)
  const today = new Date()
  const diffTime = expiryDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  return Math.max(0, diffDays)
}
