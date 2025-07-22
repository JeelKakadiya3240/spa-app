import { createClient } from "@/lib/supabase"

const supabase = createClient()

export interface Package {
  id: string
  name: string
  description?: string
  total_price: number
  expires_months: number
  is_active: boolean
  created_at: string
  updated_at: string
  created_by?: string
  package_treatments?: PackageTreatment[]
  package_locations?: PackageLocation[]
}

// Export PackageType as an alias for Package for compatibility
export type PackageType = Package

// Form data interfaces for creating/updating packages
export interface CreatePackageData {
  name: string
  description?: string
  total_price: number
  expires_months: number
  is_active?: boolean
}

export interface UpdatePackageData {
  name?: string
  description?: string
  total_price?: number
  expires_months?: number
  is_active?: boolean
}

export interface PackageTreatment {
  id: string
  package_id: string
  treatment_id: string
  quantity: number
  created_at: string
}

export interface PackageLocation {
  id: string
  package_id: string
  location_id: string
  is_active: boolean
  created_at: string
}

export interface PackageSession {
  id: string
  package_id: string
  client_id: string
  treatment_id: string
  staff_id?: string
  location_id: string
  session_date: string
  status: "scheduled" | "completed" | "cancelled" | "no_show"
  notes?: string
  created_at: string
  updated_at: string
}

export interface PackageStats {
  total_packages: number
  active_packages: number
  total_value: number
  packages_by_location: { location_id: string; count: number }[]
}

export async function getPackages(filters?: {
  location_id?: string
  is_active?: boolean
  search?: string
}): Promise<{ data: Package[] | null; error: any }> {
  try {
    console.log("🔄 Fetching packages from database...")

    let query = supabase.from("packages").select(`
        id,
        name,
        description,
        total_price,
        expires_months,
        is_active,
        created_at,
        updated_at,
        created_by,
        package_treatments (
          id,
          treatment_id,
          quantity
        ),
        package_locations (
          id,
          location_id,
          is_active
        )
      `)

    if (filters?.is_active !== undefined) {
      query = query.eq("is_active", filters.is_active)
    }

    if (filters?.search) {
      query = query.ilike("name", `%${filters.search}%`)
    }

    if (filters?.location_id) {
      query = query.eq("package_locations.location_id", filters.location_id)
    }

    const { data, error } = await query.order("created_at", { ascending: false })

    if (error) {
      console.error("❌ Database error:", error)
      return { data: null, error }
    }

    console.log("✅ Packages fetched successfully:", data?.length || 0)
    return { data, error: null }
  } catch (error) {
    console.error("❌ Unexpected error in getPackages:", error)
    return { data: null, error }
  }
}

export async function getPackageStats(): Promise<{ data: PackageStats | null; error: any }> {
  try {
    console.log("🔄 Fetching package stats...")

    const { data: packages, error: packagesError } = await supabase
      .from("packages")
      .select("id, total_price, is_active, package_locations(location_id)")

    if (packagesError) {
      console.error("❌ Error fetching package stats:", packagesError)
      return { data: null, error: packagesError }
    }

    console.log("📊 Raw packages data for stats:", packages)

    const totalValue = packages?.reduce((sum, p) => {
      const price = p.total_price || 0
      console.log(`Package ${p.id}: price = ${price}`)
      return sum + price
    }, 0) || 0

    const stats: PackageStats = {
      total_packages: packages?.length || 0,
      active_packages: packages?.filter((p) => p.is_active).length || 0,
      total_value: totalValue,
      packages_by_location: [],
    }

    console.log("✅ Package stats calculated:", stats)

    // Calculate packages by location
    const locationCounts: { [key: string]: number } = {}
    packages?.forEach((pkg) => {
      pkg.package_locations?.forEach((loc: any) => {
        locationCounts[loc.location_id] = (locationCounts[loc.location_id] || 0) + 1
      })
    })

    stats.packages_by_location = Object.entries(locationCounts).map(([location_id, count]) => ({
      location_id,
      count,
    }))

    return { data: stats, error: null }
  } catch (error) {
    return { data: null, error }
  }
}

export async function inspectDatabase(): Promise<{ data: any; error: any }> {
  try {
    const { data: packages, error: packagesError } = await supabase.from("packages").select("*").limit(5)

    const { data: treatments, error: treatmentsError } = await supabase.from("treatments").select("*").limit(5)

    const { data: locations, error: locationsError } = await supabase.from("locations").select("*").limit(5)

    return {
      data: {
        packages: { data: packages, error: packagesError },
        treatments: { data: treatments, error: treatmentsError },
        locations: { data: locations, error: locationsError },
      },
      error: null,
    }
  } catch (error) {
    return { data: null, error }
  }
}

export async function createSamplePackage(): Promise<{ data: Package | null; error: any }> {
  try {
    const samplePackage = {
      name: `Sample Package ${Date.now()}`,
      description: "A sample package for testing",
      price: 299.99,
      sessions_included: 5,
      validity_days: 90,
      is_active: true,
    }

    const { data, error } = await supabase.from("packages").insert(samplePackage).select().single()

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export function calculatePackageValue(pkg: Package): number {
  // Calculate the total value of treatments and products in the package
  let totalValue = 0

  // Add treatment values
  if (pkg.package_treatments) {
    totalValue += pkg.package_treatments.reduce((sum, treatment) => {
      // This would need to be enhanced with actual treatment prices
      // For now, return a base calculation
      return sum + (treatment.quantity || 1) * 100 // Placeholder price
    }, 0)
  }

  // For now, return the package total_price as the value
  return pkg.total_price || 0
}

export async function createPackage(
  packageData: CreatePackageData
): Promise<{ data: Package | null; error: any }> {
  try {
    console.log("🔄 Creating package:", packageData)

    // Validate required fields
    if (!packageData.name?.trim()) {
      return { data: null, error: { message: "Package name is required" } }
    }

    if (!packageData.total_price || packageData.total_price <= 0) {
      return { data: null, error: { message: "Package price must be greater than 0" } }
    }

    if (!packageData.expires_months || packageData.expires_months <= 0) {
      return { data: null, error: { message: "Expiration months must be greater than 0" } }
    }

    // Prepare data for insertion
    const insertData = {
      name: packageData.name.trim(),
      description: packageData.description?.trim() || null,
      total_price: packageData.total_price,
      expires_months: packageData.expires_months,
      is_active: packageData.is_active !== false, // Default to true
    }

    const { data, error } = await supabase
      .from("packages")
      .insert([insertData])
      .select()
      .single()

    if (error) {
      console.error("❌ Error creating package:", error)
      return { data: null, error }
    }

    console.log("✅ Package created successfully:", data)
    return { data, error: null }
  } catch (error) {
    console.error("❌ Unexpected error creating package:", error)
    return { data: null, error }
  }
}

export async function updatePackage(
  id: string,
  updates: UpdatePackageData
): Promise<{ data: Package | null; error: any }> {
  try {
    console.log("🔄 Updating package:", id, updates)

    // Validate ID
    if (!id?.trim()) {
      return { data: null, error: { message: "Package ID is required" } }
    }

    // Validate fields if provided
    if (updates.name !== undefined && !updates.name?.trim()) {
      return { data: null, error: { message: "Package name cannot be empty" } }
    }

    if (updates.total_price !== undefined && updates.total_price <= 0) {
      return { data: null, error: { message: "Package price must be greater than 0" } }
    }

    if (updates.expires_months !== undefined && updates.expires_months <= 0) {
      return { data: null, error: { message: "Expiration months must be greater than 0" } }
    }

    // Prepare update data
    const updateData: any = {}
    if (updates.name !== undefined) updateData.name = updates.name.trim()
    if (updates.description !== undefined) updateData.description = updates.description?.trim() || null
    if (updates.total_price !== undefined) updateData.total_price = updates.total_price
    if (updates.expires_months !== undefined) updateData.expires_months = updates.expires_months
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active

    const { data, error } = await supabase
      .from("packages")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("❌ Error updating package:", error)
      return { data: null, error }
    }

    console.log("✅ Package updated successfully:", data)
    return { data, error: null }
  } catch (error) {
    console.error("❌ Unexpected error updating package:", error)
    return { data: null, error }
  }
}

export async function deletePackage(id: string): Promise<{ data: Package | null; error: any }> {
  try {
    console.log("🔄 Deleting package (hard delete):", id)

    // Validate ID
    if (!id?.trim()) {
      return { data: null, error: { message: "Package ID is required" } }
    }

    // Check if package exists
    const { data: existingPackage, error: checkError } = await supabase
      .from("packages")
      .select("id, name")
      .eq("id", id)
      .single()

    if (checkError) {
      console.error("❌ Error checking package:", checkError)
      return { data: null, error: checkError }
    }

    if (!existingPackage) {
      return { data: null, error: { message: "Package not found" } }
    }

    // Hard delete - completely remove from database
    const { data, error } = await supabase
      .from("packages")
      .delete()
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("❌ Error deleting package:", error)
      return { data: null, error }
    }

    console.log("✅ Package deleted successfully:", data)
    return { data, error: null }
  } catch (error) {
    console.error("❌ Unexpected error deleting package:", error)
    return { data: null, error }
  }
}

export async function assignPackageToLocation(
  packageId: string,
  locationId: string,
): Promise<{ data: PackageLocation | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from("package_locations")
      .insert({
        package_id: packageId,
        location_id: locationId,
        is_active: true,
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function removePackageFromLocation(
  packageId: string,
  locationId: string,
): Promise<{ data: any; error: any }> {
  try {
    const { data, error } = await supabase
      .from("package_locations")
      .update({ is_active: false })
      .eq("package_id", packageId)
      .eq("location_id", locationId)

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function getPackageSessions(packageId: string): Promise<{ data: PackageSession[] | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from("package_sessions")
      .select(`
        *,
        treatments (name),
        users!staff_id (first_name, last_name),
        locations (name)
      `)
      .eq("package_id", packageId)
      .order("session_date", { ascending: false })

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export function isPackageExpiringSoon(pkg: Package, thresholdDays = 30): boolean {
  if (!pkg.validity_days) return false

  const createdDate = new Date(pkg.created_at)
  const expiryDate = new Date(createdDate.getTime() + pkg.validity_days * 24 * 60 * 60 * 1000)
  const thresholdDate = new Date(Date.now() + thresholdDays * 24 * 60 * 60 * 1000)

  return expiryDate <= thresholdDate
}
