import { supabase } from "./supabase"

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
  // Joined data
  treatments?: PackageTreatment[]
  locations?: PackageLocation[]
  total_sessions?: number
  active_sessions?: number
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

export interface PackageLocation {
  id: string
  package_id: string
  location_id: string
  is_active: boolean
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
  // Joined data
  package?: Package
  location?: {
    id: string
    name: string
    city: string
    state: string
  }
  client?: {
    id: string
    first_name: string
    last_name: string
    email: string
  }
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

export interface CreatePackageData {
  name: string
  description?: string
  total_price: number
  expires_months: number
  treatments: Array<{
    treatment_id: string
    quantity: number
  }>
  location_ids?: string[]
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
  payment_method?: string
  payment_reference?: string
  notes?: string
}

// Helper function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

// Get all packages with optional filters
export async function getPackages(
  filters: {
    isActive?: boolean
    locationId?: string
    includeStats?: boolean
  } = {},
): Promise<Package[]> {
  try {
    console.log("🔄 getPackages called with filters:", filters)

    let query = supabase.from("packages").select(`
      id,
      name,
      description,
      total_price,
      expires_months,
      is_active,
      created_at,
      updated_at,
      created_by
    `)

    // Apply filters
    if (filters.isActive !== undefined) {
      query = query.eq("is_active", filters.isActive)
    }

    // If filtering by location, join with package_locations
    if (filters.locationId) {
      query = query
        .select(`
          id,
          name,
          description,
          total_price,
          expires_months,
          is_active,
          created_at,
          updated_at,
          created_by,
          package_locations!inner(location_id)
        `)
        .eq("package_locations.location_id", filters.locationId)
        .eq("package_locations.is_active", true)
    }

    const { data, error } = await query.order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching packages:", error)
      throw new Error(`Failed to fetch packages: ${error.message}`)
    }

    console.log("✅ Packages fetched:", data?.length || 0)

    if (!data || data.length === 0) {
      return []
    }

    // Load additional data for each package
    const packagesWithDetails = await Promise.all(
      data.map(async (pkg) => {
        try {
          // Load treatments
          const treatments = await getPackageTreatments(pkg.id)

          // Load locations if not filtered by location
          let locations: PackageLocation[] = []
          if (!filters.locationId) {
            locations = await getPackageLocations(pkg.id)
          }

          // Load stats if requested
          let total_sessions = 0
          let active_sessions = 0
          if (filters.includeStats) {
            const stats = await getPackageStats(pkg.id)
            total_sessions = stats.total_sessions
            active_sessions = stats.active_sessions
          }

          return {
            ...pkg,
            treatments,
            locations,
            total_sessions,
            active_sessions,
          }
        } catch (error) {
          console.warn(`⚠️ Error loading details for package ${pkg.name}:`, error)
          return {
            ...pkg,
            treatments: [],
            locations: [],
            total_sessions: 0,
            active_sessions: 0,
          }
        }
      }),
    )

    return packagesWithDetails
  } catch (error) {
    console.error("❌ Error in getPackages:", error)
    throw error
  }
}

// Get package by ID
export async function getPackageById(id: string): Promise<Package | null> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid package ID format")
    }

    const { data, error } = await supabase.from("packages").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("Error fetching package:", error)
      throw error
    }

    // Load treatments and locations
    const [treatments, locations] = await Promise.all([getPackageTreatments(id), getPackageLocations(id)])

    return {
      ...data,
      treatments,
      locations,
    }
  } catch (error) {
    console.error("Error in getPackageById:", error)
    throw error
  }
}

// Get package treatments
export async function getPackageTreatments(packageId: string): Promise<PackageTreatment[]> {
  try {
    if (!isValidUUID(packageId)) {
      throw new Error("Invalid package ID format")
    }

    const { data, error } = await supabase
      .from("package_treatments")
      .select(`
        id,
        package_id,
        treatment_id,
        quantity,
        created_at,
        treatment:treatments!inner(
          id,
          name,
          description,
          duration,
          base_price,
          category:treatment_categories(
            id,
            name,
            color
          )
        )
      `)
      .eq("package_id", packageId)
      .order("created_at", { ascending: true })

    if (error) {
      console.error("Error fetching package treatments:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getPackageTreatments:", error)
    throw error
  }
}

// Get package locations
export async function getPackageLocations(packageId: string): Promise<PackageLocation[]> {
  try {
    if (!isValidUUID(packageId)) {
      throw new Error("Invalid package ID format")
    }

    const { data, error } = await supabase
      .from("package_locations")
      .select(`
        id,
        package_id,
        location_id,
        is_active,
        created_at,
        updated_at,
        assigned_by,
        location:locations!inner(
          id,
          name,
          city,
          state,
          slug
        )
      `)
      .eq("package_id", packageId)
      .eq("is_active", true)
      .order("created_at", { ascending: true })

    if (error) {
      console.error("Error fetching package locations:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getPackageLocations:", error)
    throw error
  }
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

    const { data, error } = await supabase
      .from("package_sessions")
      .select("status, total_paid")
      .eq("package_id", packageId)

    if (error) {
      console.error("Error fetching package stats:", error)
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
    console.log("🔄 Creating package:", packageData)

    // Validate required fields
    if (!packageData.name || packageData.name.trim().length === 0) {
      throw new Error("Package name is required")
    }

    if (!packageData.total_price || packageData.total_price <= 0) {
      throw new Error("Package price must be greater than 0")
    }

    if (!packageData.expires_months || packageData.expires_months <= 0) {
      throw new Error("Package expiration must be greater than 0 months")
    }

    if (!packageData.treatments || packageData.treatments.length === 0) {
      throw new Error("Package must include at least one treatment")
    }

    // Validate treatments exist
    for (const treatment of packageData.treatments) {
      if (!isValidUUID(treatment.treatment_id)) {
        throw new Error("Invalid treatment ID format")
      }
      if (treatment.quantity <= 0) {
        throw new Error("Treatment quantity must be greater than 0")
      }
    }

    // Create package
    const { data: packageRecord, error: packageError } = await supabase
      .from("packages")
      .insert({
        name: packageData.name.trim(),
        description: packageData.description?.trim() || null,
        total_price: packageData.total_price,
        expires_months: packageData.expires_months,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (packageError) {
      console.error("Error creating package:", packageError)
      throw new Error(`Failed to create package: ${packageError.message}`)
    }

    // Add treatments to package
    const treatmentInserts = packageData.treatments.map((treatment) => ({
      package_id: packageRecord.id,
      treatment_id: treatment.treatment_id,
      quantity: treatment.quantity,
    }))

    const { error: treatmentsError } = await supabase.from("package_treatments").insert(treatmentInserts)

    if (treatmentsError) {
      console.error("Error adding treatments to package:", treatmentsError)
      // Try to clean up the package
      await supabase.from("packages").delete().eq("id", packageRecord.id)
      throw new Error(`Failed to add treatments to package: ${treatmentsError.message}`)
    }

    // Assign to locations if specified
    if (packageData.location_ids && packageData.location_ids.length > 0) {
      const locationInserts = packageData.location_ids.map((locationId) => ({
        package_id: packageRecord.id,
        location_id: locationId,
        is_active: true,
      }))

      const { error: locationsError } = await supabase.from("package_locations").insert(locationInserts)

      if (locationsError) {
        console.warn("Warning: Failed to assign package to some locations:", locationsError)
        // Don't fail the entire operation for location assignment errors
      }
    }

    console.log("✅ Package created successfully:", packageRecord.id)

    // Return the complete package with treatments and locations
    return (await getPackageById(packageRecord.id)) as Package
  } catch (error) {
    console.error("❌ Error in createPackage:", error)
    throw error
  }
}

// Update package
export async function updatePackage(id: string, updates: UpdatePackageData): Promise<Package> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid package ID format")
    }

    // Validate updates
    if (updates.name !== undefined && (!updates.name || updates.name.trim().length === 0)) {
      throw new Error("Package name cannot be empty")
    }

    if (updates.total_price !== undefined && updates.total_price <= 0) {
      throw new Error("Package price must be greater than 0")
    }

    if (updates.expires_months !== undefined && updates.expires_months <= 0) {
      throw new Error("Package expiration must be greater than 0 months")
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) updateData.name = updates.name.trim()
    if (updates.description !== undefined) updateData.description = updates.description?.trim() || null
    if (updates.total_price !== undefined) updateData.total_price = updates.total_price
    if (updates.expires_months !== undefined) updateData.expires_months = updates.expires_months
    if (updates.is_active !== undefined) updateData.is_active = updates.is_active

    const { data, error } = await supabase.from("packages").update(updateData).eq("id", id).select().single()

    if (error) {
      console.error("Error updating package:", error)
      throw new Error(`Failed to update package: ${error.message}`)
    }

    // Return the complete package with treatments and locations
    return (await getPackageById(id)) as Package
  } catch (error) {
    console.error("Error in updatePackage:", error)
    throw error
  }
}

// Delete package (soft delete)
export async function deletePackage(id: string): Promise<void> {
  try {
    if (!isValidUUID(id)) {
      throw new Error("Invalid package ID format")
    }

    // Check if package has active sessions
    const { data: activeSessions, error: sessionsError } = await supabase
      .from("package_sessions")
      .select("id")
      .eq("package_id", id)
      .eq("status", "active")
      .limit(1)

    if (sessionsError) {
      console.error("Error checking active sessions:", sessionsError)
      throw new Error("Failed to check package usage")
    }

    if (activeSessions && activeSessions.length > 0) {
      throw new Error("Cannot delete package: there are active client sessions using this package")
    }

    const { error } = await supabase
      .from("packages")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("Error deleting package:", error)
      throw new Error(`Failed to delete package: ${error.message}`)
    }
  } catch (error) {
    console.error("Error in deletePackage:", error)
    throw error
  }
}

// Assign package to location
export async function assignPackageToLocation(
  packageId: string,
  locationId: string,
  assignerId?: string,
): Promise<void> {
  try {
    if (!isValidUUID(packageId) || !isValidUUID(locationId)) {
      throw new Error("Invalid package ID or location ID format")
    }

    // Check if assignment already exists
    const { data: existing, error: checkError } = await supabase
      .from("package_locations")
      .select("id, is_active")
      .eq("package_id", packageId)
      .eq("location_id", locationId)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      console.error("Error checking existing assignment:", checkError)
      throw new Error("Failed to check existing assignment")
    }

    if (existing) {
      if (existing.is_active) {
        return // Already assigned and active
      } else {
        // Reactivate existing assignment
        const { error: updateError } = await supabase
          .from("package_locations")
          .update({
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)

        if (updateError) {
          console.error("Error reactivating assignment:", updateError)
          throw new Error("Failed to reactivate package assignment")
        }
        return
      }
    }

    // Create new assignment
    const { error: insertError } = await supabase.from("package_locations").insert({
      package_id: packageId,
      location_id: locationId,
      is_active: true,
      assigned_by: assignerId,
    })

    if (insertError) {
      console.error("Error creating assignment:", insertError)
      throw new Error("Failed to assign package to location")
    }
  } catch (error) {
    console.error("Error in assignPackageToLocation:", error)
    throw error
  }
}

// Remove package from location
export async function removePackageFromLocation(packageId: string, locationId: string): Promise<void> {
  try {
    if (!isValidUUID(packageId) || !isValidUUID(locationId)) {
      throw new Error("Invalid package ID or location ID format")
    }

    const { error } = await supabase
      .from("package_locations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("package_id", packageId)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error removing package from location:", error)
      throw new Error("Failed to remove package from location")
    }
  } catch (error) {
    console.error("Error in removePackageFromLocation:", error)
    throw error
  }
}

// Get available packages for a location
export async function getAvailablePackagesForLocation(locationId: string): Promise<Package[]> {
  try {
    if (!isValidUUID(locationId)) {
      throw new Error("Invalid location ID format")
    }

    return await getPackages({
      isActive: true,
      locationId: locationId,
    })
  } catch (error) {
    console.error("Error in getAvailablePackagesForLocation:", error)
    throw error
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

    const { data, error } = await supabase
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
      .select(`
        *,
        package:packages(*),
        location:locations(id, name, city, state),
        client:clients(id, first_name, last_name, email)
      `)
      .single()

    if (error) {
      console.error("Error creating package session:", error)
      throw new Error(`Failed to purchase package: ${error.message}`)
    }

    console.log("✅ Package session created successfully:", data.id)
    return data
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

    let query = supabase
      .from("package_sessions")
      .select(`
        *,
        package:packages(*),
        location:locations(id, name, city, state)
      `)
      .eq("client_id", clientId)

    if (filters.status) {
      query = query.eq("status", filters.status)
    }

    if (filters.locationId) {
      query = query.eq("location_id", filters.locationId)
    }

    const { data, error } = await query.order("purchased_at", { ascending: false })

    if (error) {
      console.error("Error fetching client package sessions:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getClientPackageSessions:", error)
    throw error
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
    const { data: session, error: sessionError } = await supabase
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
    const { error: usageError } = await supabase.from("package_session_usage").insert({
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

    const { error: updateError } = await supabase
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

    const { data, error } = await supabase
      .from("package_session_usage")
      .select(`
        *,
        treatment:treatments(id, name, duration),
        location:locations(id, name)
      `)
      .eq("package_session_id", sessionId)
      .order("used_at", { ascending: false })

    if (error) {
      console.error("Error fetching package usage:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error in getPackageSessionUsage:", error)
    throw error
  }
}

// Check if package can be assigned to location (all treatments available)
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
    const { data: locationTreatments, error: locationError } = await supabase
      .from("location_treatments")
      .select("treatment_id")
      .eq("location_id", locationId)
      .eq("is_active", true)

    if (locationError) {
      console.error("Error fetching location treatments:", locationError)
      throw new Error("Failed to check location treatments")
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
    throw error
  }
}
