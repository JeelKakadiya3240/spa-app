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
  treatment?: {
    id: string
    name: string
    price: number
  }
}

export interface PackageLocation {
  id: string
  package_id: string
  location_id: string
  location?: {
    id: string
    name: string
    slug: string
  }
}

export interface PackageSession {
  id: string
  package_id: string
  treatment_id: string
  client_id: string
  staff_id?: string
  appointment_date: string
  status: "scheduled" | "completed" | "cancelled"
  notes?: string
  created_at: string
  treatment?: {
    name: string
    duration: number
  }
  staff?: {
    name: string
  }
}

export async function getPackages(filters?: {
  location_id?: string
  is_active?: boolean
  search?: string
}): Promise<Package[]> {
  try {
    let query = supabase.from("packages").select(`
        *,
        package_treatments (
          id,
          treatment_id,
          sessions_included,
          treatment:treatments (
            id,
            name,
            price
          )
        ),
        package_locations (
          id,
          location_id,
          location:locations (
            id,
            name,
            slug
          )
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

    if (error) throw error
    return data as Package[]
  } catch (error) {
    console.error("Error fetching packages:", error)
    throw error
  }
}

export async function getPackage(id: string): Promise<Package | null> {
  const packages = await getPackages()
  return packages.find((p) => p.id === id) || null
}

export async function createPackage(packageData: {
  name: string
  description?: string
  price: number
  sessions_included: number
  validity_days: number
  treatment_ids?: string[]
  location_ids?: string[]
}): Promise<Package> {
  try {
    const { data: newPackage, error: packageError } = await supabase
      .from("packages")
      .insert({
        name: packageData.name,
        description: packageData.description,
        price: packageData.price,
        sessions_included: packageData.sessions_included,
        validity_days: packageData.validity_days,
        is_active: true,
      })
      .select()
      .single()

    if (packageError) throw packageError

    // Add treatments if provided
    if (packageData.treatment_ids && packageData.treatment_ids.length > 0) {
      const treatmentInserts = packageData.treatment_ids.map((treatmentId) => ({
        package_id: newPackage.id,
        treatment_id: treatmentId,
        sessions_included: 1,
      }))

      const { error: treatmentError } = await supabase.from("package_treatments").insert(treatmentInserts)

      if (treatmentError) throw treatmentError
    }

    // Add locations if provided
    if (packageData.location_ids && packageData.location_ids.length > 0) {
      const locationInserts = packageData.location_ids.map((locationId) => ({
        package_id: newPackage.id,
        location_id: locationId,
      }))

      const { error: locationError } = await supabase.from("package_locations").insert(locationInserts)

      if (locationError) throw locationError
    }

    return newPackage
  } catch (error) {
    console.error("Error creating package:", error)
    throw error
  }
}

export async function updatePackage(id: string, updates: Partial<Package>): Promise<Package> {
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

    if (error) throw error
    return data
  } catch (error) {
    console.error("Error updating package:", error)
    throw error
  }
}

export async function deletePackage(id: string): Promise<void> {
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

    if (error) throw error
  } catch (error) {
    console.error("Error deleting package:", error)
    throw error
  }
}

export async function assignPackageToLocation(packageId: string, locationId: string): Promise<void> {
  try {
    const { data, error } = await supabase
      .from("package_locations")
      .insert({
        package_id: packageId,
        location_id: locationId,
      })
      .select()
      .single()

    if (error) throw error
  } catch (error) {
    console.error("Error assigning package to location:", error)
    throw error
  }
}

export async function removePackageFromLocation(packageId: string, locationId: string): Promise<void> {
  try {
    const { data, error } = await supabase
      .from("package_locations")
      .delete()
      .eq("package_id", packageId)
      .eq("location_id", locationId)
      .select()

    if (error) throw error
  } catch (error) {
    console.error("Error removing package from location:", error)
    throw error
  }
}

export async function getPackageStats(): Promise<{
  totalPackages: number
  activePackages: number
  inactivePackages: number
  totalValue: number
  averageValue: number
}> {
  try {
    const { data: packages, error } = await supabase.from("packages").select("id, price, is_active")

    if (error) throw error

    const totalPackages = packages.length
    const activePackages = packages.filter((p) => p.is_active).length
    const totalValue = packages.reduce((sum, p) => sum + p.price, 0)

    return {
      totalPackages,
      activePackages,
      inactivePackages: totalPackages - activePackages,
      totalValue,
      averageValue: totalPackages > 0 ? totalValue / totalPackages : 0,
    }
  } catch (error) {
    console.error("Error fetching package stats:", error)
    throw error
  }
}

export async function inspectDatabase(): Promise<{
  packages: Package[]
  treatments: any[]
  locations: any[]
  errors: {
    packages: any
    treatments: any
    locations: any
  }
}> {
  try {
    const { data: packages, error: packagesError } = await supabase.from("packages").select("*").limit(5)

    const { data: treatments, error: treatmentsError } = await supabase.from("treatments").select("*").limit(5)

    const { data: locations, error: locationsError } = await supabase.from("locations").select("*").limit(5)

    return {
      packages: packages || [],
      treatments: treatments || [],
      locations: locations || [],
      errors: {
        packages: packagesError,
        treatments: treatmentsError,
        locations: locationsError,
      },
    }
  } catch (error) {
    console.error("Error inspecting database:", error)
    throw error
  }
}

export async function createSamplePackage(): Promise<Package> {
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

    if (error) throw error
    return data
  } catch (error) {
    console.error("Error creating sample package:", error)
    throw error
  }
}

export function calculatePackageValue(packageData: Package): number {
  if (!packageData.package_treatments) return packageData.price

  const treatmentValue = packageData.package_treatments.reduce((total, pt) => {
    const treatmentPrice = pt.treatment?.price || 0
    return total + treatmentPrice * pt.sessions_included
  }, 0)

  return Math.max(packageData.price, treatmentValue)
}

export async function getPackageSessions(packageId: string): Promise<PackageSession[]> {
  try {
    const { data, error } = await supabase
      .from("package_sessions")
      .select(`
        *,
        treatment:treatments (
          name,
          duration
        ),
        staff:users (
          name
        )
      `)
      .eq("package_id", packageId)
      .order("appointment_date", { ascending: false })

    if (error) throw error
    return data as PackageSession[]
  } catch (error) {
    console.error("Error fetching package sessions:", error)
    throw error
  }
}

export function isPackageExpiringSoon(packageData: Package, thresholdDays = 30): boolean {
  if (!packageData.validity_days) return false

  const createdDate = new Date(packageData.created_at)
  const expiryDate = new Date(createdDate.getTime() + packageData.validity_days * 24 * 60 * 60 * 1000)
  const thresholdDate = new Date(Date.now() + thresholdDays * 24 * 60 * 60 * 1000)

  return expiryDate <= thresholdDate
}
