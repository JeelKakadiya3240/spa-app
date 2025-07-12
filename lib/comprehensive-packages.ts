import { createClient } from "@/lib/supabase"

export interface Package {
  id: string
  name: string
  description: string | null
  total_price: number
  expires_months: number
  is_active: boolean
  created_at: string
  updated_at: string
  created_by: string | null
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
    price: number
    duration: number
  }
}

export interface PackageProduct {
  id: string
  package_id: string
  product_id: string
  quantity: number
  created_at: string
  updated_at: string
  product?: {
    id: string
    name: string
    price: number
    stock_quantity: number
  }
}

export interface PackageLocation {
  id: string
  package_id: string
  location_id: string
  is_active: boolean
  created_at: string
  updated_at: string
  assigned_by: string | null
  location?: {
    id: string
    name: string
    slug: string
  }
}

export interface PackageSession {
  id: string
  client_id: string
  package_id: string
  location_id: string
  total_paid: number
  sessions_remaining: number
  total_sessions: number
  purchased_at: string
  expires_at: string
  status: "active" | "expired" | "cancelled" | "completed"
  payment_method: string | null
  payment_reference: string | null
  notes: string | null
  created_at: string
  updated_at: string
  client?: {
    id: string
    full_name: string
    email: string
    phone: string
  }
  package?: {
    id: string
    name: string
    description: string
  }
  location?: {
    id: string
    name: string
    slug: string
  }
}

export interface PackageAnalytics {
  id: string
  package_id: string
  location_id: string
  analytics_date: string
  packages_sold: number
  total_revenue: number
  average_sale_price: number
  sessions_used: number
  sessions_remaining: number
  utilization_rate: number
  active_clients: number
  new_clients: number
  returning_clients: number
  packages_expired: number
  packages_expiring_soon: number
  created_at: string
  updated_at: string
}

export interface PackagePerformanceSummary {
  package_id: string
  package_name: string
  location_name: string
  total_sold: number
  total_revenue: number
  average_sale_price: number
  sessions_used: number
  total_sessions_available: number
  utilization_percentage: number
  unique_clients: number
  active_sessions: number
  expired_sessions: number
  completed_sessions: number
}

export interface CreatePackageData {
  name: string
  description?: string
  total_price: number
  expires_months: number
  treatments: { treatment_id: string; quantity: number }[]
  products: { product_id: string; quantity: number }[]
  location_ids: string[]
}

export interface UpdatePackageData {
  name?: string
  description?: string
  total_price?: number
  expires_months?: number
  is_active?: boolean
}

export interface CreatePackageSessionData {
  client_id: string
  package_id: string
  location_id: string
  total_paid: number
  total_sessions: number
  payment_method?: string
  payment_reference?: string
  notes?: string
}

// Helper function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

// Package CRUD Operations
export async function getPackages(locationId?: string): Promise<Package[]> {
  const supabase = createClient()

  let query = supabase
    .from("packages")
    .select(`
      *,
      treatments:package_treatments(
        id,
        treatment_id,
        quantity,
        created_at,
        treatment:treatments(id, name, price, duration)
      ),
      products:package_products(
        id,
        product_id,
        quantity,
        created_at,
        updated_at,
        product:products(id, name, price, stock_quantity)
      ),
      locations:package_locations(
        id,
        location_id,
        is_active,
        created_at,
        updated_at,
        assigned_by,
        location:locations(id, name, slug)
      )
    `)
    .eq("is_active", true)
    .order("created_at", { ascending: false })

  // If locationId is provided, filter by location
  if (locationId) {
    // First get packages that are assigned to this location
    const { data: packageLocationData, error: packageLocationError } = await supabase
      .from("package_locations")
      .select("package_id")
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (packageLocationError) {
      console.error("Error fetching package locations:", packageLocationError)
      throw packageLocationError
    }

    const packageIds = packageLocationData?.map((pl) => pl.package_id) || []

    if (packageIds.length > 0) {
      query = query.in("id", packageIds)
    } else {
      // No packages for this location, return empty array
      return []
    }
  }

  const { data, error } = await query

  if (error) {
    console.error("Error fetching packages:", error)
    throw error
  }

  return data || []
}

export async function getPackageById(id: string): Promise<Package | null> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("packages")
    .select(`
      *,
      treatments:package_treatments(
        id,
        treatment_id,
        quantity,
        treatment:treatments(id, name, price, duration)
      ),
      products:package_products(
        id,
        product_id,
        quantity,
        product:products(id, name, price, stock_quantity)
      ),
      locations:package_locations(
        id,
        location_id,
        is_active,
        location:locations(id, name, slug)
      )
    `)
    .eq("id", id)
    .single()

  if (error) {
    console.error("Error fetching package:", error)
    throw error
  }

  return data
}

export async function createPackage(packageData: CreatePackageData): Promise<Package> {
  const supabase = createClient()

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
      description: packageData.description,
      total_price: packageData.total_price,
      expires_months: packageData.expires_months,
      created_by: user.id,
    })
    .select()
    .single()

  if (packageError) {
    console.error("Error creating package:", packageError)
    throw packageError
  }

  // Add treatments
  if (packageData.treatments.length > 0) {
    const { error: treatmentsError } = await supabase.from("package_treatments").insert(
      packageData.treatments.map((t) => ({
        package_id: packageRecord.id,
        treatment_id: t.treatment_id,
        quantity: t.quantity,
      })),
    )

    if (treatmentsError) {
      console.error("Error adding package treatments:", treatmentsError)
      throw treatmentsError
    }
  }

  // Add products
  if (packageData.products.length > 0) {
    const { error: productsError } = await supabase.from("package_products").insert(
      packageData.products.map((p) => ({
        package_id: packageRecord.id,
        product_id: p.product_id,
        quantity: p.quantity,
      })),
    )

    if (productsError) {
      console.error("Error adding package products:", productsError)
      throw productsError
    }
  }

  // Add location assignments
  if (packageData.location_ids.length > 0) {
    const { error: locationsError } = await supabase.from("package_locations").insert(
      packageData.location_ids.map((locationId) => ({
        package_id: packageRecord.id,
        location_id: locationId,
        assigned_by: user.id,
      })),
    )

    if (locationsError) {
      console.error("Error assigning package locations:", locationsError)
      throw locationsError
    }
  }

  return packageRecord
}

export async function updatePackage(id: string, updates: UpdatePackageData): Promise<Package> {
  const supabase = createClient()

  const { data, error } = await supabase.from("packages").update(updates).eq("id", id).select().single()

  if (error) {
    console.error("Error updating package:", error)
    throw error
  }

  return data
}

export async function deletePackage(id: string): Promise<void> {
  const supabase = createClient()

  const { error } = await supabase.from("packages").update({ is_active: false }).eq("id", id)

  if (error) {
    console.error("Error deleting package:", error)
    throw error
  }
}

// Package Location Management
export async function assignPackageToLocation(packageId: string, locationId: string): Promise<void> {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("User not authenticated")

  const { error } = await supabase.from("package_locations").upsert({
    package_id: packageId,
    location_id: locationId,
    is_active: true,
    assigned_by: user.id,
  })

  if (error) {
    console.error("Error assigning package to location:", error)
    throw error
  }
}

export async function removePackageFromLocation(packageId: string, locationId: string): Promise<void> {
  const supabase = createClient()

  const { error } = await supabase
    .from("package_locations")
    .update({ is_active: false })
    .eq("package_id", packageId)
    .eq("location_id", locationId)

  if (error) {
    console.error("Error removing package from location:", error)
    throw error
  }
}

// Package Session Management
export async function getPackageSessions(locationId?: string): Promise<PackageSession[]> {
  const supabase = createClient()

  let query = supabase
    .from("package_sessions")
    .select(`
      *,
      client:client_profiles(id, full_name, email, phone),
      package:packages(id, name, description),
      location:locations(id, name, slug)
    `)
    .order("created_at", { ascending: false })

  if (locationId) {
    query = query.eq("location_id", locationId)
  }

  const { data, error } = await query

  if (error) {
    console.error("Error fetching package sessions:", error)
    // Return empty array instead of throwing to prevent UI crashes
    return []
  }

  return data || []
}

export async function getExpiringPackageSessions(days = 30, locationId?: string): Promise<PackageSession[]> {
  const supabase = createClient()

  const expirationDate = new Date()
  expirationDate.setDate(expirationDate.getDate() + days)

  let query = supabase
    .from("package_sessions")
    .select(`
      *,
      client:client_profiles(id, full_name, email, phone),
      package:packages(id, name, description),
      location:locations(id, name, slug)
    `)
    .eq("status", "active")
    .lte("expires_at", expirationDate.toISOString())
    .order("expires_at", { ascending: true })

  if (locationId) {
    query = query.eq("location_id", locationId)
  }

  const { data, error } = await query

  if (error) {
    console.error("Error fetching expiring package sessions:", error)
    throw error
  }

  return data || []
}

export async function createPackageSession(sessionData: CreatePackageSessionData): Promise<PackageSession> {
  const supabase = createClient()

  // Get package details to calculate expiration
  const { data: packageData, error: packageError } = await supabase
    .from("packages")
    .select("expires_months")
    .eq("id", sessionData.package_id)
    .single()

  if (packageError) {
    console.error("Error fetching package details:", packageError)
    throw packageError
  }

  // Calculate expiration date
  const expiresAt = new Date()
  expiresAt.setMonth(expiresAt.getMonth() + packageData.expires_months)

  const { data, error } = await supabase
    .from("package_sessions")
    .insert({
      ...sessionData,
      sessions_remaining: sessionData.total_sessions,
      expires_at: expiresAt.toISOString(),
    })
    .select(`
      *,
      client:client_profiles(id, full_name, email, phone),
      package:packages(id, name, description),
      location:locations(id, name, slug)
    `)
    .single()

  if (error) {
    console.error("Error creating package session:", error)
    throw error
  }

  // Create revenue tracking record
  const today = new Date()
  const saleMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`
  const saleQuarter = `${today.getFullYear()}-Q${Math.ceil((today.getMonth() + 1) / 3)}`

  await supabase.from("package_revenue_tracking").insert({
    package_session_id: data.id,
    package_id: sessionData.package_id,
    location_id: sessionData.location_id,
    client_id: sessionData.client_id,
    package_price: sessionData.total_paid,
    amount_paid: sessionData.total_paid,
    payment_method: sessionData.payment_method,
    sale_date: today.toISOString().split("T")[0],
    sale_month: saleMonth,
    sale_quarter: saleQuarter,
    sale_year: today.getFullYear(),
  })

  return data
}

export async function usePackageSession(sessionId: string, treatmentId: string, appointmentId?: string): Promise<void> {
  const supabase = createClient()

  // Get session details
  const { data: session, error: sessionError } = await supabase
    .from("package_sessions")
    .select("*")
    .eq("id", sessionId)
    .single()

  if (sessionError) {
    console.error("Error fetching package session:", sessionError)
    throw sessionError
  }

  if (session.sessions_remaining <= 0) {
    throw new Error("No sessions remaining in this package")
  }

  // Record usage
  const { error: usageError } = await supabase.from("package_session_usage").insert({
    package_session_id: sessionId,
    treatment_id: treatmentId,
    appointment_id: appointmentId,
    location_id: session.location_id,
  })

  if (usageError) {
    console.error("Error recording package usage:", usageError)
    throw usageError
  }

  // Update sessions remaining
  const newSessionsRemaining = session.sessions_remaining - 1
  const newStatus = newSessionsRemaining === 0 ? "completed" : session.status

  const { error: updateError } = await supabase
    .from("package_sessions")
    .update({
      sessions_remaining: newSessionsRemaining,
      status: newStatus,
    })
    .eq("id", sessionId)

  if (updateError) {
    console.error("Error updating package session:", updateError)
    throw updateError
  }
}

// Analytics Functions
export async function getPackageAnalytics(
  locationId?: string,
  startDate?: string,
  endDate?: string,
): Promise<PackageAnalytics[]> {
  const supabase = createClient()

  let query = supabase.from("package_analytics").select("*").order("analytics_date", { ascending: false })

  if (locationId) {
    query = query.eq("location_id", locationId)
  }

  if (startDate) {
    query = query.gte("analytics_date", startDate)
  }

  if (endDate) {
    query = query.lte("analytics_date", endDate)
  }

  const { data, error } = await query

  if (error) {
    console.error("Error fetching package analytics:", error)
    throw error
  }

  return data || []
}

export async function getPackagePerformanceSummary(locationId?: string): Promise<PackagePerformanceSummary[]> {
  const supabase = createClient()

  // Since we might not have the view, let's calculate this from the base tables
  try {
    const { data: packages, error: packagesError } = await supabase
      .from("packages")
      .select(`
        id,
        name,
        total_price,
        package_sessions(
          id,
          total_paid,
          sessions_remaining,
          total_sessions,
          status,
          location:locations(name)
        )
      `)
      .eq("is_active", true)

    if (packagesError) {
      console.error("Error fetching package performance data:", packagesError)
      return []
    }

    // Calculate performance metrics from the data
    const performanceData: PackagePerformanceSummary[] =
      packages?.map((pkg) => {
        const sessions = pkg.package_sessions || []
        const totalSold = sessions.length
        const totalRevenue = sessions.reduce((sum, s) => sum + (s.total_paid || 0), 0)
        const totalSessionsAvailable = sessions.reduce((sum, s) => sum + (s.total_sessions || 0), 0)
        const sessionsUsed = sessions.reduce(
          (sum, s) => sum + ((s.total_sessions || 0) - (s.sessions_remaining || 0)),
          0,
        )

        return {
          package_id: pkg.id,
          package_name: pkg.name,
          location_name: locationId ? sessions[0]?.location?.name || "Unknown" : "All Locations",
          total_sold: totalSold,
          total_revenue: totalRevenue,
          average_sale_price: totalSold > 0 ? totalRevenue / totalSold : 0,
          sessions_used: sessionsUsed,
          total_sessions_available: totalSessionsAvailable,
          utilization_percentage: totalSessionsAvailable > 0 ? (sessionsUsed / totalSessionsAvailable) * 100 : 0,
          unique_clients: sessions.length, // Simplified - could be more accurate with distinct client count
          active_sessions: sessions.filter((s) => s.status === "active").length,
          expired_sessions: sessions.filter((s) => s.status === "expired").length,
          completed_sessions: sessions.filter((s) => s.status === "completed").length,
        }
      }) || []

    return performanceData
  } catch (error) {
    console.error("Error calculating package performance:", error)
    return []
  }
}

export async function getPackageRevenue(locationId?: string, startDate?: string, endDate?: string): Promise<any[]> {
  const supabase = createClient()

  try {
    // Try to get revenue data from package_sessions since revenue tracking table might not exist
    let query = supabase
      .from("package_sessions")
      .select(`
        id,
        total_paid as amount_paid,
        created_at as sale_date,
        payment_method,
        package:packages(name),
        location:locations(name),
        client:client_profiles(full_name, email)
      `)
      .order("created_at", { ascending: false })

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    if (startDate) {
      query = query.gte("created_at", startDate)
    }

    if (endDate) {
      query = query.lte("created_at", endDate)
    }

    const { data, error } = await query

    if (error) {
      console.error("Error fetching package revenue:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error fetching package revenue:", error)
    return []
  }
}

// Utility Functions
export function calculatePackageValue(packageData: Package): number {
  let totalValue = 0

  // Add treatment values
  if (packageData.treatments) {
    totalValue += packageData.treatments.reduce((sum, pt) => {
      const treatmentPrice = pt.treatment?.price || 0
      return sum + treatmentPrice * pt.quantity
    }, 0)
  }

  // Add product values
  if (packageData.products) {
    totalValue += packageData.products.reduce((sum, pp) => {
      const productPrice = pp.product?.price || 0
      return sum + productPrice * pp.quantity
    }, 0)
  }

  return totalValue
}

export function calculatePackageSavings(packageData: Package): number {
  const individualValue = calculatePackageValue(packageData)
  const packagePrice = packageData.total_price
  return Math.max(0, individualValue - packagePrice)
}

export function calculateSavingsPercentage(packageData: Package): number {
  const individualValue = calculatePackageValue(packageData)
  if (individualValue === 0) return 0

  const savings = calculatePackageSavings(packageData)
  return Math.round((savings / individualValue) * 100)
}

export function isPackageExpiringSoon(session: PackageSession, days = 30): boolean {
  const expirationDate = new Date(session.expires_at)
  const warningDate = new Date()
  warningDate.setDate(warningDate.getDate() + days)

  return expirationDate <= warningDate && session.status === "active"
}

export function getDaysUntilExpiration(session: PackageSession): number {
  const expirationDate = new Date(session.expires_at)
  const today = new Date()
  const diffTime = expirationDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  return Math.max(0, diffDays)
}
