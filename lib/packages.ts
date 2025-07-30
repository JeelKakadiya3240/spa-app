"use server"

import { createClient } from "@supabase/supabase-js"

// Initialize Supabase client
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export interface Package {
  id: string
  created_at: string
  name: string
  description: string | null
  base_price: number
  sessions_included: number
  validity_days: number
  is_active: boolean
  deleted_at?: string | null
  package_type: "treatment" | "service" | "membership"
  treatment_ids?: string[]
  location_settings?: PackageLocationSetting[]
}

export interface PackageLocationSetting {
  id: string
  package_id: string
  location_id: string
  is_available: boolean
  price: number | null
  created_at: string
}

export interface ClientPackage {
  id: string
  client_id: string
  package_id: string
  purchase_date: string
  expiry_date: string
  sessions_remaining: number
  sessions_used: number
  total_sessions: number
  status: "active" | "expired" | "used" | "cancelled"
  purchase_price: number
  location_id?: string
  created_at: string
  updated_at: string
  package?: Package
}

export interface PackageSession {
  id: string
  client_package_id: string
  appointment_id?: string
  treatment_id?: string
  used_date: string
  location_id: string
  staff_id?: string
  notes?: string
  created_at: string
}

// REQUIRED EXPORT: Validate package for location
export async function validatePackageForLocation(packageId: string, locationId: string): Promise<boolean> {
  try {
    console.log(`🔍 Validating package ${packageId} for location ${locationId}`)

    // First check if the package exists and is active
    const { data: packageData, error: packageError } = await supabaseAdmin
      .from("packages")
      .select("*")
      .eq("id", packageId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .single()

    if (packageError) {
      if (packageError.code === "PGRST116") {
        console.log(`❌ Package ${packageId} not found or inactive`)
        return false
      }
      console.error("Error checking package:", packageError)
      return false
    }

    if (!packageData) {
      console.log(`❌ Package ${packageId} not found`)
      return false
    }

    // Try to check package location settings if the table exists
    try {
      const { data: locationSettings, error: settingsError } = await supabaseAdmin
        .from("package_location_settings")
        .select("*")
        .eq("package_id", packageId)
        .eq("location_id", locationId)
        .eq("is_available", true)
        .single()

      if (settingsError) {
        if (settingsError.code === "PGRST116") {
          // No specific location setting found, but package exists
          console.log(
            `ℹ️ No specific location setting for package ${packageId} at location ${locationId}, assuming valid`,
          )
          return true
        }

        if (settingsError.message.includes("does not exist") || settingsError.message.includes("relation")) {
          // Table doesn't exist, assume package is valid for all locations
          console.log(
            `ℹ️ Package location settings table doesn't exist, assuming package ${packageId} is valid for location ${locationId}`,
          )
          return true
        }

        console.error("Error checking package location settings:", settingsError)
        return false
      }

      if (locationSettings) {
        console.log(`✅ Package ${packageId} is valid for location ${locationId}`)
        return true
      }

      return false
    } catch (err) {
      // If there's any error with location settings, assume package is valid
      console.log(`ℹ️ Could not check location settings for package ${packageId}, assuming valid:`, err)
      return true
    }
  } catch (error) {
    console.error("Error in validatePackageForLocation:", error)
    return false
  }
}

// Get all packages
export async function getPackages(): Promise<Package[]> {
  try {
    // First, try to get the table structure to see what columns exist
    const { data: testData, error: testError } = await supabaseAdmin.from("packages").select("*").limit(1)

    if (testError) {
      console.error("Packages table error:", testError)
      // If table doesn't exist, return empty array
      if (testError.message.includes("does not exist") || testError.message.includes("relation")) {
        console.log("Packages table doesn't exist yet, returning empty array")
        return []
      }
      throw new Error(testError.message)
    }

    // Now get all packages
    let query = supabaseAdmin.from("packages").select("*")

    // Check if we have any data to determine column structure
    if (testData && testData.length > 0) {
      const firstRow = testData[0]
      // Only filter by deleted_at if the column exists (soft delete)
      if ("deleted_at" in firstRow) {
        query = query.is("deleted_at", null)
      }
      // Only filter by is_active if the column exists
      if ("is_active" in firstRow) {
        query = query.eq("is_active", true)
      }
    }

    const { data: packages, error: packagesError } = await query.order("name")

    if (packagesError) {
      console.error("Error fetching packages:", packagesError)
      throw new Error(packagesError.message)
    }

    if (!packages || packages.length === 0) {
      return []
    }

    // Try to get location settings if the table exists
    const packageIds = packages.map((p) => p.id)
    let locationSettings: any[] = []

    try {
      const { data: settingsData, error: settingsError } = await supabaseAdmin
        .from("package_location_settings")
        .select("*")
        .in("package_id", packageIds)

      if (!settingsError && settingsData) {
        locationSettings = settingsData
        console.log(`📍 Found ${settingsData.length} location settings for ${packageIds.length} packages`)
      } else {
        console.log("Package location settings table not found or empty, skipping...")
      }
    } catch (err) {
      console.log("Package location settings table doesn't exist yet, skipping...")
    }

    // Combine the data
    const enrichedPackages = packages.map((pkg) => ({
      ...pkg,
      location_settings: locationSettings.filter((ls) => ls.package_id === pkg.id),
    }))

    return enrichedPackages
  } catch (err) {
    console.error("Error in getPackages:", err)
    // Return empty array instead of throwing to prevent page crashes
    return []
  }
}

// Create new package
export async function createPackage(packageData: Partial<Package>): Promise<Package> {
  const { location_settings, locationSettings, ...mainData } = packageData as any

  try {
    // Clean the data
    const cleanData = {
      ...mainData,
      description: mainData.description?.trim() || null,
      is_active: mainData.is_active !== undefined ? mainData.is_active : true,
      package_type: mainData.package_type || "treatment",
      treatment_ids: mainData.treatment_ids || [],
    }

    console.log("🔄 Creating package with clean data:", cleanData)

    // Create the main package record
    const { data: package_, error: packageError } = await supabaseAdmin
      .from("packages")
      .insert([cleanData])
      .select()
      .single()

    if (packageError) {
      console.error("Error creating package:", packageError)
      throw new Error(packageError.message)
    }

    console.log("✅ Package created successfully:", package_.id)

    // Create location settings if provided
    const settingsToCreate = locationSettings || location_settings
    if (settingsToCreate && settingsToCreate.length > 0) {
      const locationSettingsData = settingsToCreate
        .filter((setting: any) => setting.is_available === true && setting.location_id?.trim())
        .map((setting: any) => ({
          package_id: package_.id,
          location_id: setting.location_id.trim(),
          is_available: true,
          price: setting.price || null,
        }))

      if (locationSettingsData.length > 0) {
        console.log("📝 Creating location settings for new package:", locationSettingsData)

        try {
          const { error: settingsError } = await supabaseAdmin
            .from("package_location_settings")
            .insert(locationSettingsData)

          if (settingsError) {
            console.error("Error creating package location settings:", settingsError)
            // Don't throw, just warn
            console.warn(`Failed to save location settings: ${settingsError.message}`)
          } else {
            console.log(`✅ Successfully created ${locationSettingsData.length} location settings`)
          }
        } catch (err) {
          console.error("Error inserting location settings:", err)
          console.warn("Failed to save location settings")
        }
      }
    }

    return package_
  } catch (err) {
    console.error("Error in createPackage:", err)
    throw new Error("Failed to create package")
  }
}

// Update package
export async function updatePackage(id: string, packageData: Partial<Package>): Promise<Package> {
  const { location_settings, locationSettings, ...mainData } = packageData as any

  try {
    // Clean the data
    const cleanData = {
      ...mainData,
      description: mainData.description?.trim() || null,
    }

    console.log("🔄 Updating package with clean data:", cleanData)

    // Update the main package record
    const { data: package_, error: packageError } = await supabaseAdmin
      .from("packages")
      .update(cleanData)
      .eq("id", id)
      .select()
      .single()

    if (packageError) {
      console.error("Error updating package:", packageError)
      throw new Error(packageError.message)
    }

    console.log("✅ Package updated successfully:", package_.id)

    // Update location settings if provided
    const settingsToUpdate = locationSettings || location_settings
    if (settingsToUpdate && Array.isArray(settingsToUpdate)) {
      console.log("🔄 Processing location settings for package:", id)

      try {
        // First, delete existing location settings for this package
        console.log("🗑️ Deleting existing location settings for package:", id)
        const { error: deleteError } = await supabaseAdmin
          .from("package_location_settings")
          .delete()
          .eq("package_id", id)

        if (deleteError) {
          console.error("Error deleting existing package location settings:", deleteError)
          // Continue anyway, don't throw
        }

        // Filter and prepare new location settings
        const availableSettings = settingsToUpdate.filter((setting: any) => {
          return setting.is_available === true && setting.location_id?.trim()
        })

        // Then create new ones for locations that are available
        const locationSettingsData = availableSettings.map((setting: any) => ({
          package_id: id,
          location_id: setting.location_id.trim(),
          is_available: true,
          price: setting.price || null,
        }))

        console.log("📝 Creating new location settings:", locationSettingsData)

        if (locationSettingsData.length > 0) {
          const { error: insertError } = await supabaseAdmin
            .from("package_location_settings")
            .insert(locationSettingsData)

          if (insertError) {
            console.error("Error inserting new package location settings:", insertError)
            console.warn(`Failed to save location settings: ${insertError.message}`)
          } else {
            console.log(`✅ Successfully updated ${locationSettingsData.length} location settings for package ${id}`)
          }
        } else {
          console.log(`ℹ️ No location settings to insert for package ${id}`)
        }
      } catch (err) {
        console.error("Error handling location settings:", err)
        console.warn(`Failed to update location settings: ${err instanceof Error ? err.message : "Unknown error"}`)
      }
    } else {
      console.log("ℹ️ No location settings provided for update")
    }

    return package_
  } catch (err) {
    console.error("Error in updatePackage:", err)
    throw new Error("Failed to update package")
  }
}

// Delete package (soft delete)
export async function deletePackage(id: string): Promise<boolean> {
  try {
    // First check if deleted_at column exists
    const { data: testData, error: testError } = await supabaseAdmin.from("packages").select("*").eq("id", id).limit(1)

    if (testError) {
      console.error("Error checking package:", testError)
      throw new Error(testError.message)
    }

    if (testData && testData.length > 0) {
      const firstRow = testData[0]
      const updateData: any = {}

      // Set is_active to false if column exists
      if ("is_active" in firstRow) {
        updateData.is_active = false
      }

      // Set deleted_at if column exists
      if ("deleted_at" in firstRow) {
        updateData.deleted_at = new Date().toISOString()
      }

      // If no soft delete columns exist, do hard delete
      if (Object.keys(updateData).length === 0) {
        const { error } = await supabaseAdmin.from("packages").delete().eq("id", id)
        if (error) {
          console.error("Error hard deleting package:", error)
          throw new Error(error.message)
        }
      } else {
        const { error } = await supabaseAdmin.from("packages").update(updateData).eq("id", id)
        if (error) {
          console.error("Error soft deleting package:", error)
          throw new Error(error.message)
        }
      }
    }

    return true
  } catch (err) {
    console.error("Error in deletePackage:", err)
    throw new Error("Failed to delete package")
  }
}

// Get client packages
export async function getClientPackages(clientId: string): Promise<ClientPackage[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("client_packages")
      .select(`
        *,
        package:packages(*)
      `)
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching client packages:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in getClientPackages:", error)
    throw error
  }
}

// Purchase package for client
export async function purchasePackageForClient(
  clientId: string,
  packageId: string,
  locationId?: string,
  customPrice?: number,
): Promise<ClientPackage> {
  try {
    // Get package details
    const { data: packageData, error: packageError } = await supabaseAdmin
      .from("packages")
      .select("*")
      .eq("id", packageId)
      .single()

    if (packageError) {
      console.error("Error fetching package:", packageError)
      throw new Error("Package not found")
    }

    // Calculate expiry date
    const purchaseDate = new Date()
    const expiryDate = new Date(purchaseDate)
    expiryDate.setDate(expiryDate.getDate() + packageData.validity_days)

    // Get custom price from location settings if available
    let finalPrice = customPrice || packageData.base_price

    if (locationId && !customPrice) {
      try {
        const { data: locationSetting } = await supabaseAdmin
          .from("package_location_settings")
          .select("price")
          .eq("package_id", packageId)
          .eq("location_id", locationId)
          .single()

        if (locationSetting && locationSetting.price) {
          finalPrice = locationSetting.price
        }
      } catch (err) {
        console.log("No location-specific pricing found, using base price")
      }
    }

    const clientPackageData = {
      client_id: clientId,
      package_id: packageId,
      purchase_date: purchaseDate.toISOString(),
      expiry_date: expiryDate.toISOString(),
      sessions_remaining: packageData.sessions_included,
      sessions_used: 0,
      total_sessions: packageData.sessions_included,
      status: "active" as const,
      purchase_price: finalPrice,
      location_id: locationId || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabaseAdmin
      .from("client_packages")
      .insert([clientPackageData])
      .select(`
        *,
        package:packages(*)
      `)
      .single()

    if (error) {
      console.error("Error purchasing package:", error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in purchasePackageForClient:", error)
    throw error
  }
}

// Use package session
export async function usePackageSession(
  clientPackageId: string,
  appointmentId?: string,
  treatmentId?: string,
  locationId?: string,
  staffId?: string,
  notes?: string,
): Promise<PackageSession> {
  try {
    // First, get the client package and check if sessions are available
    const { data: clientPackage, error: packageError } = await supabaseAdmin
      .from("client_packages")
      .select("*")
      .eq("id", clientPackageId)
      .single()

    if (packageError) {
      console.error("Error fetching client package:", packageError)
      throw new Error("Client package not found")
    }

    if (clientPackage.sessions_remaining <= 0) {
      throw new Error("No sessions remaining in this package")
    }

    if (clientPackage.status !== "active") {
      throw new Error("Package is not active")
    }

    // Check if package has expired
    if (new Date(clientPackage.expiry_date) < new Date()) {
      throw new Error("Package has expired")
    }

    // Create package session record
    const sessionData = {
      client_package_id: clientPackageId,
      appointment_id: appointmentId || null,
      treatment_id: treatmentId || null,
      used_date: new Date().toISOString(),
      location_id: locationId || clientPackage.location_id || null,
      staff_id: staffId || null,
      notes: notes || null,
      created_at: new Date().toISOString(),
    }

    const { data: session, error: sessionError } = await supabaseAdmin
      .from("package_sessions")
      .insert([sessionData])
      .select()
      .single()

    if (sessionError) {
      console.error("Error creating package session:", sessionError)
      throw new Error(sessionError.message)
    }

    // Update client package to decrement sessions
    const newSessionsRemaining = clientPackage.sessions_remaining - 1
    const newSessionsUsed = clientPackage.sessions_used + 1
    const newStatus = newSessionsRemaining === 0 ? "used" : "active"

    const { error: updateError } = await supabaseAdmin
      .from("client_packages")
      .update({
        sessions_remaining: newSessionsRemaining,
        sessions_used: newSessionsUsed,
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", clientPackageId)

    if (updateError) {
      console.error("Error updating client package:", updateError)
      throw new Error("Failed to update package session count")
    }

    return session
  } catch (error) {
    console.error("Error in usePackageSession:", error)
    throw error
  }
}

// Get package sessions for a client package
export async function getPackageSessions(clientPackageId: string): Promise<PackageSession[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("package_sessions")
      .select("*")
      .eq("client_package_id", clientPackageId)
      .order("used_date", { ascending: false })

    if (error) {
      console.error("Error fetching package sessions:", error)
      throw new Error(error.message)
    }

    return data || []
  } catch (error) {
    console.error("Error in getPackageSessions:", error)
    throw error
  }
}

// Get packages available at a specific location
export async function getPackagesForLocation(locationId: string): Promise<Package[]> {
  try {
    // Get all packages first
    const packages = await getPackages()

    // Filter packages that are available at the specified location
    const availablePackages = packages.filter((pkg) => {
      // If no location settings exist, assume package is available everywhere
      if (!pkg.location_settings || pkg.location_settings.length === 0) {
        return true
      }

      // Check if there's a specific setting for this location
      const locationSetting = pkg.location_settings.find(
        (setting) => setting.location_id === locationId && setting.is_available,
      )

      return !!locationSetting
    })

    return availablePackages
  } catch (error) {
    console.error("Error in getPackagesForLocation:", error)
    throw error
  }
}

// Assign package to location
export async function assignPackageToLocation(
  packageId: string,
  locationId: string,
  price?: number,
): Promise<PackageLocationSetting> {
  try {
    const settingData = {
      package_id: packageId,
      location_id: locationId,
      is_available: true,
      price: price || null,
      created_at: new Date().toISOString(),
    }

    // Use upsert to handle conflicts
    const { data, error } = await supabaseAdmin
      .from("package_location_settings")
      .upsert([settingData], {
        onConflict: "package_id,location_id",
        ignoreDuplicates: false,
      })
      .select()
      .single()

    if (error) {
      console.error("Error assigning package to location:", error)
      throw new Error(error.message)
    }

    return data
  } catch (error) {
    console.error("Error in assignPackageToLocation:", error)
    throw error
  }
}

// Remove package from location
export async function removePackageFromLocation(packageId: string, locationId: string): Promise<boolean> {
  try {
    // Soft delete by setting is_available to false
    const { error } = await supabaseAdmin
      .from("package_location_settings")
      .update({ is_available: false })
      .eq("package_id", packageId)
      .eq("location_id", locationId)

    if (error) {
      console.error("Error removing package from location:", error)
      throw new Error(error.message)
    }

    return true
  } catch (error) {
    console.error("Error in removePackageFromLocation:", error)
    throw error
  }
}

// Get package analytics
export async function getPackageAnalytics(packageId?: string, locationId?: string) {
  try {
    let query = supabaseAdmin.from("client_packages").select(`
        *,
        package:packages(name, package_type)
      `)

    if (packageId) {
      query = query.eq("package_id", packageId)
    }

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data: clientPackages, error } = await query

    if (error) {
      console.error("Error fetching package analytics:", error)
      throw new Error(error.message)
    }

    // Calculate analytics
    const totalPurchases = clientPackages?.length || 0
    const totalRevenue = clientPackages?.reduce((sum, cp) => sum + cp.purchase_price, 0) || 0
    const activePackages = clientPackages?.filter((cp) => cp.status === "active").length || 0
    const expiredPackages = clientPackages?.filter((cp) => cp.status === "expired").length || 0
    const usedPackages = clientPackages?.filter((cp) => cp.status === "used").length || 0

    return {
      totalPurchases,
      totalRevenue,
      activePackages,
      expiredPackages,
      usedPackages,
      packages: clientPackages || [],
    }
  } catch (error) {
    console.error("Error in getPackageAnalytics:", error)
    throw error
  }
}
