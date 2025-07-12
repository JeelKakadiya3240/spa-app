import { createClient } from "@/lib/supabase"

export interface PackageType {
  id: string
  name: string
  description: string | null
  total_price: number
  expires_months: number
  is_active: boolean
  created_at: string
  updated_at: string
  created_by?: string
  treatments?: PackageTreatment[]
  products?: PackageProduct[]
  locations?: PackageLocation[]
}

export interface PackageTreatment {
  id: string
  package_id: string
  treatment_id: string
  quantity: number
  created_at: string
  treatment?: {
    id: string
    name: string
    base_price: number
    duration: number
  }
}

export interface PackageProduct {
  id: string
  package_id: string
  product_id: string
  quantity: number
  created_at: string
  product?: {
    id: string
    name: string
    sku: string | null
    base_retail_price: number
    brand: string | null
    size_volume: string | null
    unit: string
  }
}

export interface PackageLocation {
  id: string
  package_id: string
  location_id: string
  is_active: boolean
  assigned_by: string
  created_at: string
  location?: {
    id: string
    name: string
    slug: string
  }
}

export interface CreatePackageData {
  name: string
  description?: string
  total_price: number
  expires_months: number
  treatments?: {
    treatment_id: string
    quantity: number
  }[]
  products?: {
    product_id: string
    quantity: number
  }[]
  location_ids?: string[]
}

export interface UpdatePackageData {
  name?: string
  description?: string
  total_price?: number
  expires_months?: number
  is_active?: boolean
}

// Get all packages with related data
export async function getPackages(filters?: {
  locationId?: string
  isActive?: boolean
}): Promise<PackageType[]> {
  const supabase = createClient()

  try {
    console.log("Fetching packages with filters:", filters)

    // First, get basic packages
    let query = supabase.from("packages").select("*").order("name")

    if (filters?.isActive !== undefined) {
      query = query.eq("is_active", filters.isActive)
    }

    const { data: packages, error: packagesError } = await query

    if (packagesError) {
      console.error("Error fetching packages:", packagesError)
      throw packagesError
    }

    if (!packages || packages.length === 0) {
      console.log("No packages found")
      return []
    }

    console.log(`Found ${packages.length} packages`)

    // Get package IDs for related data
    const packageIds = packages.map((p) => p.id)

    // Fetch treatments for packages
    const { data: packageTreatments } = await supabase
      .from("package_treatments")
      .select(`
        id,
        package_id,
        treatment_id,
        quantity,
        created_at
      `)
      .in("package_id", packageIds)

    // Fetch products for packages
    const { data: packageProducts } = await supabase
      .from("package_products")
      .select(`
        id,
        package_id,
        product_id,
        quantity,
        created_at
      `)
      .in("package_id", packageIds)

    // Fetch locations for packages
    let packageLocations: any[] = []
    const { data: locationData } = await supabase
      .from("package_locations")
      .select(`
        id,
        package_id,
        location_id,
        is_active,
        assigned_by,
        created_at
      `)
      .in("package_id", packageIds)

    if (locationData) {
      packageLocations = locationData
    }

    // Get unique treatment IDs and fetch treatment details
    const treatmentIds = [...new Set(packageTreatments?.map((pt) => pt.treatment_id) || [])]
    let treatments: any[] = []
    if (treatmentIds.length > 0) {
      const { data: treatmentData } = await supabase
        .from("treatments")
        .select("id, name, base_price, duration")
        .in("id", treatmentIds)
      treatments = treatmentData || []
    }

    // Get unique product IDs and fetch product details
    const productIds = [...new Set(packageProducts?.map((pp) => pp.product_id) || [])]
    let products: any[] = []
    if (productIds.length > 0) {
      const { data: productData } = await supabase
        .from("products")
        .select("id, name, sku, base_retail_price, brand, size_volume, unit")
        .in("id", productIds)
      products = productData || []
    }

    // Get unique location IDs and fetch location details
    const locationIds = [...new Set(packageLocations.map((pl) => pl.location_id))]
    let locations: any[] = []
    if (locationIds.length > 0) {
      const { data: locationData } = await supabase.from("locations").select("id, name, slug").in("id", locationIds)
      locations = locationData || []
    }

    // Combine all data
    const enrichedPackages: PackageType[] = packages.map((pkg) => ({
      ...pkg,
      treatments:
        packageTreatments
          ?.filter((pt) => pt.package_id === pkg.id)
          .map((pt) => ({
            ...pt,
            treatment: treatments.find((t) => t.id === pt.treatment_id),
          })) || [],
      products:
        packageProducts
          ?.filter((pp) => pp.package_id === pkg.id)
          .map((pp) => ({
            ...pp,
            product: products.find((p) => p.id === pp.product_id),
          })) || [],
      locations: packageLocations
        .filter((pl) => pl.package_id === pkg.id)
        .map((pl) => ({
          ...pl,
          location: locations.find((l) => l.id === pl.location_id),
        })),
    }))

    // Filter by location if specified
    if (filters?.locationId) {
      return enrichedPackages.filter((pkg) =>
        pkg.locations?.some((loc) => loc.location_id === filters.locationId && loc.is_active),
      )
    }

    console.log(`Returning ${enrichedPackages.length} enriched packages`)
    return enrichedPackages
  } catch (error) {
    console.error("Error in getPackages:", error)
    throw error
  }
}

// Get a single package by ID
export async function getPackage(id: string): Promise<PackageType | null> {
  const packages = await getPackages()
  return packages.find((p) => p.id === id) || null
}

// Create a new package
export async function createPackage(packageData: CreatePackageData): Promise<PackageType> {
  const supabase = createClient()

  try {
    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error("User not authenticated")

    // Create the package
    const { data: packageRecord, error: packageError } = await supabase
      .from("packages")
      .insert({
        name: packageData.name,
        description: packageData.description || null,
        total_price: packageData.total_price,
        expires_months: packageData.expires_months,
        created_by: user.id,
        is_active: true,
      })
      .select()
      .single()

    if (packageError) throw packageError

    // Add treatments if provided
    if (packageData.treatments && packageData.treatments.length > 0) {
      const { error: treatmentsError } = await supabase.from("package_treatments").insert(
        packageData.treatments.map((treatment) => ({
          package_id: packageRecord.id,
          treatment_id: treatment.treatment_id,
          quantity: treatment.quantity,
        })),
      )

      if (treatmentsError) {
        console.error("Error adding treatments:", treatmentsError)
        // Don't throw here, package was created successfully
      }
    }

    // Add products if provided
    if (packageData.products && packageData.products.length > 0) {
      const { error: productsError } = await supabase.from("package_products").insert(
        packageData.products.map((product) => ({
          package_id: packageRecord.id,
          product_id: product.product_id,
          quantity: product.quantity,
        })),
      )

      if (productsError) {
        console.error("Error adding products:", productsError)
        // Don't throw here, package was created successfully
      }
    }

    // Add location assignments if provided
    if (packageData.location_ids && packageData.location_ids.length > 0) {
      const { error: locationsError } = await supabase.from("package_locations").insert(
        packageData.location_ids.map((locationId) => ({
          package_id: packageRecord.id,
          location_id: locationId,
          assigned_by: user.id,
          is_active: true,
        })),
      )

      if (locationsError) {
        console.error("Error adding locations:", locationsError)
        // Don't throw here, package was created successfully
      }
    }

    // Return the created package with related data
    const createdPackage = await getPackage(packageRecord.id)
    return createdPackage || packageRecord
  } catch (error) {
    console.error("Error creating package:", error)
    throw error
  }
}

// Update a package
export async function updatePackage(id: string, updates: UpdatePackageData): Promise<PackageType> {
  const supabase = createClient()

  const { data: packageRecord, error } = await supabase
    .from("packages")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single()

  if (error) throw error

  // Return the updated package with related data
  const updatedPackage = await getPackage(id)
  return updatedPackage || packageRecord
}

// Delete a package (soft delete)
export async function deletePackage(id: string): Promise<void> {
  const supabase = createClient()

  const { error } = await supabase
    .from("packages")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (error) throw error
}

// Assign package to location
export async function assignPackageToLocation(packageId: string, locationId: string): Promise<void> {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("User not authenticated")

  // Check if assignment already exists
  const { data: existing } = await supabase
    .from("package_locations")
    .select("id, is_active")
    .eq("package_id", packageId)
    .eq("location_id", locationId)
    .single()

  if (existing) {
    // Update existing assignment to active
    const { error } = await supabase.from("package_locations").update({ is_active: true }).eq("id", existing.id)

    if (error) throw error
  } else {
    // Create new assignment
    const { error } = await supabase.from("package_locations").insert({
      package_id: packageId,
      location_id: locationId,
      assigned_by: user.id,
      is_active: true,
    })

    if (error) throw error
  }
}

// Remove package from location
export async function removePackageFromLocation(packageId: string, locationId: string): Promise<void> {
  const supabase = createClient()

  const { error } = await supabase
    .from("package_locations")
    .update({ is_active: false })
    .eq("package_id", packageId)
    .eq("location_id", locationId)

  if (error) throw error
}

// Calculate package value (sum of individual items)
export function calculatePackageValue(packageData: PackageType): number {
  let total = 0

  // Add treatment values
  if (packageData.treatments) {
    total += packageData.treatments.reduce((sum, treatment) => {
      const price = treatment.treatment?.base_price || 0
      return sum + price * treatment.quantity
    }, 0)
  }

  // Add product values
  if (packageData.products) {
    total += packageData.products.reduce((sum, product) => {
      const price = product.product?.base_retail_price || 0
      return sum + price * product.quantity
    }, 0)
  }

  return total
}

// Get package statistics
export async function getPackageStats(): Promise<{
  total: number
  active: number
  inactive: number
  averagePrice: number
  totalValue: number
}> {
  const packages = await getPackages()

  const active = packages.filter((p) => p.is_active)
  const inactive = packages.filter((p) => !p.is_active)
  const totalValue = packages.reduce((sum, p) => sum + p.total_price, 0)
  const averagePrice = packages.length > 0 ? totalValue / packages.length : 0

  return {
    total: packages.length,
    active: active.length,
    inactive: inactive.length,
    averagePrice,
    totalValue,
  }
}

// Debug function to inspect database tables
export async function inspectDatabase(): Promise<{
  packages: number
  treatments: number
  products: number
  locations: number
  packageTreatments: number
  packageProducts: number
  packageLocations: number
}> {
  const supabase = createClient()

  try {
    const results = await Promise.allSettled([
      supabase.from("packages").select("id", { count: "exact", head: true }),
      supabase.from("treatments").select("id", { count: "exact", head: true }),
      supabase.from("products").select("id", { count: "exact", head: true }),
      supabase.from("locations").select("id", { count: "exact", head: true }),
      supabase.from("package_treatments").select("id", { count: "exact", head: true }),
      supabase.from("package_products").select("id", { count: "exact", head: true }),
      supabase.from("package_locations").select("id", { count: "exact", head: true }),
    ])

    return {
      packages: results[0].status === "fulfilled" ? results[0].value.count || 0 : 0,
      treatments: results[1].status === "fulfilled" ? results[1].value.count || 0 : 0,
      products: results[2].status === "fulfilled" ? results[2].value.count || 0 : 0,
      locations: results[3].status === "fulfilled" ? results[3].value.count || 0 : 0,
      packageTreatments: results[4].status === "fulfilled" ? results[4].value.count || 0 : 0,
      packageProducts: results[5].status === "fulfilled" ? results[5].value.count || 0 : 0,
      packageLocations: results[6].status === "fulfilled" ? results[6].value.count || 0 : 0,
    }
  } catch (error) {
    console.error("Error inspecting database:", error)
    return {
      packages: 0,
      treatments: 0,
      products: 0,
      locations: 0,
      packageTreatments: 0,
      packageProducts: 0,
      packageLocations: 0,
    }
  }
}

// Create sample package for testing
export async function createSamplePackage(): Promise<PackageType> {
  const supabase = createClient()

  // Get some real data to use
  const { data: treatments } = await supabase.from("treatments").select("id").limit(2)

  const { data: products } = await supabase.from("products").select("id").limit(2)

  const { data: locations } = await supabase.from("locations").select("id").limit(1)

  const sampleData: CreatePackageData = {
    name: `Test Package ${Date.now()}`,
    description: "This is a test package created by the package tester",
    total_price: 199.99,
    expires_months: 6,
    treatments:
      treatments?.slice(0, 1).map((t) => ({
        treatment_id: t.id,
        quantity: 1,
      })) || [],
    products:
      products?.slice(0, 1).map((p) => ({
        product_id: p.id,
        quantity: 1,
      })) || [],
    location_ids: locations?.map((l) => l.id) || [],
  }

  return await createPackage(sampleData)
}

// Get package sessions for a client
export async function getPackageSessions(packageId: string): Promise<any[]> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("package_sessions")
      .select(`
        id,
        package_id,
        treatment_id,
        session_date,
        status,
        notes,
        created_at,
        treatments (
          id,
          name,
          duration
        )
      `)
      .eq("package_id", packageId)
      .order("session_date", { ascending: false })

    if (error) throw error

    return data || []
  } catch (error) {
    console.error("Error fetching package sessions:", error)
    throw error
  }
}

// Check if package is expiring soon
export function isPackageExpiringSoon(packageData: PackageType, daysThreshold = 30): boolean {
  if (!packageData.expires_months) return false

  const createdDate = new Date(packageData.created_at)
  const expiryDate = new Date(createdDate)
  expiryDate.setMonth(expiryDate.getMonth() + packageData.expires_months)

  const today = new Date()
  const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  return daysUntilExpiry <= daysThreshold && daysUntilExpiry > 0
}
