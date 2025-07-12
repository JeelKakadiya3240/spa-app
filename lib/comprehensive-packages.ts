import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

export interface Package {
  id: string
  name: string
  description?: string
  price: number
  sessions_included: number
  validity_days: number
  is_active: boolean
  created_at: string
  updated_at: string
  package_treatments?: PackageTreatment[]
  package_locations?: PackageLocation[]
}

export interface PackageTreatment {
  id: string
  package_id: string
  treatment_id: string
  sessions_included: number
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
    let query = supabase.from("packages").select(`
        *,
        package_treatments (
          id,
          treatment_id,
          sessions_included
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

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function getPackageStats(): Promise<{ data: PackageStats | null; error: any }> {
  try {
    const { data: packages, error: packagesError } = await supabase
      .from("packages")
      .select("id, price, is_active, package_locations(location_id)")

    if (packagesError) {
      return { data: null, error: packagesError }
    }

    const stats: PackageStats = {
      total_packages: packages?.length || 0,
      active_packages: packages?.filter((p) => p.is_active).length || 0,
      total_value: packages?.reduce((sum, p) => sum + p.price, 0) || 0,
      packages_by_location: [],
    }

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
  return pkg.price * (pkg.sessions_included || 1)
}

export async function createPackage(
  packageData: Omit<Package, "id" | "created_at" | "updated_at">,
): Promise<{ data: Package | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from("packages")
      .insert({
        ...packageData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function updatePackage(
  id: string,
  updates: Partial<Package>,
): Promise<{ data: Package | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from("packages")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function deletePackage(id: string): Promise<{ data: Package | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from("packages")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    return { data, error }
  } catch (error) {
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
