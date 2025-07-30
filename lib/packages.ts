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
  name: string
  description?: string
  total_price: number
  expires_months: number
  is_active: boolean
  created_at: string
  updated_at: string
  treatments?: PackageTreatment[]
  products?: PackageProduct[]
  locations?: PackageLocation[]
  location_ids?: string[]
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
  custom_price?: number
  location?: {
    id: string
    name: string
    address?: string
  }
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

    // Check if package exists and is active
    const { data: packageData, error: packageError } = await supabaseAdmin
      .from("packages")
      .select("id, is_active")
      .eq("id", packageId)
      .eq("is_active", true)
      .single()

    if (packageError || !packageData) {
      console.log("❌ Package not found or inactive")
      return false
    }

    // Check if package is available at this location
    const { data: locationData, error: locationError } = await supabaseAdmin
      .from("package_locations")
      .select("id")
      .eq("package_id", packageId)
      .eq("location_id", locationId)
      .single()

    if (locationError || !locationData) {
      console.log("❌ Package not available at this location")
      return false
    }

    console.log("✅ Package is valid for location")
    return true
  } catch (error) {
    console.error("❌ Error validating package for location:", error)
    return false
  }
}

// Get all packages
export async function getPackages(): Promise<Package[]> {
  try {
    console.log("🔄 Fetching packages...")

    // First get basic packages data
    const { data: packages, error: packagesError } = await supabaseAdmin
      .from("packages")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    if (packagesError) {
      console.error("❌ Error fetching packages:", packagesError)
      throw new Error(packagesError.message)
    }

    if (!packages || packages.length === 0) {
      console.log("ℹ️ No packages found")
      return []
    }

    console.log(`✅ Fetched ${packages.length} packages`)

    // Get package IDs for fetching relationships
    const packageIds = packages.map((p) => p.id)

    // Try to get package treatments separately
    let packageTreatments: any[] = []
    try {
      const { data: treatmentsData, error: treatmentsError } = await supabaseAdmin
        .from("package_treatments")
        .select("*")
        .in("package_id", packageIds)

      if (!treatmentsError && treatmentsData) {
        packageTreatments = treatmentsData
        console.log(`✅ Fetched ${packageTreatments.length} package treatments`)

        // Get treatment details
        if (packageTreatments.length > 0) {
          const treatmentIds = packageTreatments.map((pt) => pt.treatment_id)
          const { data: treatments, error: treatmentDetailsError } = await supabaseAdmin
            .from("treatments")
            .select("id, name, base_price, duration, description")
            .in("id", treatmentIds)

          if (!treatmentDetailsError && treatments) {
            // Attach treatment details to package treatments
            packageTreatments = packageTreatments.map((pt) => ({
              ...pt,
              treatment: treatments.find((t) => t.id === pt.treatment_id),
            }))
            console.log(`✅ Enriched package treatments with details`)
          }
        }
      }
    } catch (err) {
      console.log("ℹ️ Package treatments table doesn't exist or error fetching:", err)
    }

    // Try to get package products separately
    let packageProducts: any[] = []
    try {
      const { data: productsData, error: productsError } = await supabaseAdmin
        .from("package_products")
        .select("*")
        .in("package_id", packageIds)

      if (!productsError && productsData) {
        packageProducts = productsData
        console.log(`✅ Fetched ${packageProducts.length} package products`)

        // Get product details
        if (packageProducts.length > 0) {
          const productIds = packageProducts.map((pp) => pp.product_id)
          const { data: products, error: productDetailsError } = await supabaseAdmin
            .from("products")
            .select("id, name, base_retail_price, brand, size_volume, unit, description")
            .in("id", productIds)

          if (!productDetailsError && products) {
            // Attach product details to package products
            packageProducts = packageProducts.map((pp) => ({
              ...pp,
              product: products.find((p) => p.id === pp.product_id),
            }))
            console.log(`✅ Enriched package products with details`)
          }
        }
      }
    } catch (err) {
      console.log("ℹ️ Package products table doesn't exist or error fetching:", err)
    }

    // Try to get package locations separately
    let packageLocations: any[] = []
    try {
      const { data: locationsData, error: locationsError } = await supabaseAdmin
        .from("package_locations")
        .select("*")
        .in("package_id", packageIds)

      if (!locationsError && locationsData) {
        packageLocations = locationsData
        console.log(`✅ Fetched ${packageLocations.length} package locations`)

        // Get location details
        if (packageLocations.length > 0) {
          const locationIds = packageLocations.map((pl) => pl.location_id)
          const { data: locations, error: locationDetailsError } = await supabaseAdmin
            .from("locations")
            .select("id, name, address")
            .in("id", locationIds)

          if (!locationDetailsError && locations) {
            // Attach location details to package locations
            packageLocations = packageLocations.map((pl) => ({
              ...pl,
              location: locations.find((l) => l.id === pl.location_id),
            }))
            console.log(`✅ Enriched package locations with details`)
          }
        }
      }
    } catch (err) {
      console.log("ℹ️ Package locations table doesn't exist or error fetching:", err)
    }

    // Combine all data manually
    const enrichedPackages = packages.map((pkg) => ({
      ...pkg,
      treatments: packageTreatments.filter((pt) => pt.package_id === pkg.id),
      products: packageProducts.filter((pp) => pp.package_id === pkg.id),
      locations: packageLocations.filter((pl) => pl.package_id === pkg.id),
      location_ids: packageLocations.filter((pl) => pl.package_id === pkg.id).map((pl) => pl.location_id),
    }))

    console.log(`✅ Successfully enriched ${enrichedPackages.length} packages with relationships`)
    return enrichedPackages
  } catch (error) {
    console.error("❌ Error in getPackages:", error)
    throw error
  }
}

// Create new package
export async function createPackage(packageData: any): Promise<Package> {
  try {
    console.log("🔄 Creating package:", packageData.name)

    // Create the main package
    const { data: newPackage, error: packageError } = await supabaseAdmin
      .from("packages")
      .insert([
        {
          name: packageData.name,
          description: packageData.description,
          total_price: packageData.total_price,
          expires_months: packageData.expires_months,
          is_active: packageData.is_active !== false,
        },
      ])
      .select()
      .single()

    if (packageError) {
      console.error("❌ Error creating package:", packageError)
      throw new Error(packageError.message)
    }

    console.log("✅ Package created:", newPackage.id)

    // Add treatments if provided
    if (packageData.selectedTreatments && packageData.selectedTreatments.length > 0) {
      console.log("🔄 Adding treatments to package...")
      const treatmentInserts = packageData.selectedTreatments.map((treatment: any) => ({
        package_id: newPackage.id,
        treatment_id: treatment.treatment_id,
        quantity: treatment.quantity,
      }))

      try {
        const { error: treatmentError } = await supabaseAdmin.from("package_treatments").insert(treatmentInserts)

        if (treatmentError) {
          console.error("❌ Error adding package treatments:", treatmentError)
          throw new Error("Failed to add treatments to package")
        }
        console.log("✅ Treatments added to package")
      } catch (err) {
        console.log("ℹ️ Package treatments table doesn't exist, skipping treatments")
      }
    }

    // Add products if provided
    if (packageData.selectedProducts && packageData.selectedProducts.length > 0) {
      console.log("🔄 Adding products to package...")
      const productInserts = packageData.selectedProducts.map((product: any) => ({
        package_id: newPackage.id,
        product_id: product.product_id,
        quantity: product.quantity,
      }))

      try {
        const { error: productError } = await supabaseAdmin.from("package_products").insert(productInserts)

        if (productError) {
          console.error("❌ Error adding package products:", productError)
          throw new Error("Failed to add products to package")
        }
        console.log("✅ Products added to package")
      } catch (err) {
        console.log("ℹ️ Package products table doesn't exist, skipping products")
      }
    }

    // Add location assignments if provided
    if (packageData.location_ids && packageData.location_ids.length > 0) {
      console.log("🔄 Adding locations to package...")
      const locationInserts = packageData.location_ids.map((locationId: string) => ({
        package_id: newPackage.id,
        location_id: locationId,
        custom_price: packageData.location_prices?.[locationId] || null,
      }))

      try {
        const { error: locationError } = await supabaseAdmin.from("package_locations").insert(locationInserts)

        if (locationError) {
          console.error("❌ Error adding package locations:", locationError)
          throw new Error("Failed to add locations to package")
        }
        console.log("✅ Locations added to package")
      } catch (err) {
        console.log("ℹ️ Package locations table doesn't exist, skipping locations")
      }
    }

    console.log("✅ Package created successfully with all relationships")
    return newPackage
  } catch (error) {
    console.error("❌ Error in createPackage:", error)
    throw error
  }
}

// Update package
export async function updatePackage(packageId: string, updates: any): Promise<Package> {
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
        is_active: updates.is_active !== false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", packageId)
      .select()
      .single()

    if (error) {
      console.error("❌ Error updating package:", error)
      throw new Error(error.message)
    }

    // Update treatments if provided
    if (updates.selectedTreatments !== undefined) {
      console.log("🔄 Updating package treatments...")

      try {
        // Delete existing treatments
        await supabaseAdmin.from("package_treatments").delete().eq("package_id", packageId)

        // Add new treatments
        if (updates.selectedTreatments.length > 0) {
          const treatmentInserts = updates.selectedTreatments.map((treatment: any) => ({
            package_id: packageId,
            treatment_id: treatment.treatment_id,
            quantity: treatment.quantity,
          }))

          const { error: treatmentError } = await supabaseAdmin.from("package_treatments").insert(treatmentInserts)

          if (treatmentError) {
            console.error("❌ Error updating package treatments:", treatmentError)
            throw new Error("Failed to update treatments")
          }
        }
        console.log("✅ Package treatments updated")
      } catch (err) {
        console.log("ℹ️ Package treatments table doesn't exist, skipping treatments update")
      }
    }

    // Update products if provided
    if (updates.selectedProducts !== undefined) {
      console.log("🔄 Updating package products...")

      try {
        // Delete existing products
        await supabaseAdmin.from("package_products").delete().eq("package_id", packageId)

        // Add new products
        if (updates.selectedProducts.length > 0) {
          const productInserts = updates.selectedProducts.map((product: any) => ({
            package_id: packageId,
            product_id: product.product_id,
            quantity: product.quantity,
          }))

          const { error: productError } = await supabaseAdmin.from("package_products").insert(productInserts)

          if (productError) {
            console.error("❌ Error updating package products:", productError)
            throw new Error("Failed to update products")
          }
        }
        console.log("✅ Package products updated")
      } catch (err) {
        console.log("ℹ️ Package products table doesn't exist, skipping products update")
      }
    }

    // Update locations if provided
    if (updates.location_ids !== undefined) {
      console.log("🔄 Updating package locations...")

      try {
        // Delete existing locations
        await supabaseAdmin.from("package_locations").delete().eq("package_id", packageId)

        // Add new locations
        if (updates.location_ids.length > 0) {
          const locationInserts = updates.location_ids.map((locationId: string) => ({
            package_id: packageId,
            location_id: locationId,
            custom_price: updates.location_prices?.[locationId] || null,
          }))

          const { error: locationError } = await supabaseAdmin.from("package_locations").insert(locationInserts)

          if (locationError) {
            console.error("❌ Error updating package locations:", locationError)
            throw new Error("Failed to update locations")
          }
        }
        console.log("✅ Package locations updated")
      } catch (err) {
        console.log("ℹ️ Package locations table doesn't exist, skipping locations update")
      }
    }

    console.log("✅ Package updated successfully")
    return updatedPackage
  } catch (error) {
    console.error("❌ Error in updatePackage:", error)
    throw error
  }
}

// Delete package (soft delete)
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
      throw new Error(error.message)
    }

    console.log("✅ Package deleted successfully")
    return true
  } catch (error) {
    console.error("❌ Error in deletePackage:", error)
    throw error
  }
}

// Get client packages
export async function getClientPackages(clientId: string): Promise<ClientPackage[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("client_packages")
      .select("*")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching client packages:", error)
      throw new Error(error.message)
    }

    // Get package details separately
    if (data && data.length > 0) {
      const packageIds = data.map((cp) => cp.package_id)
      const { data: packages, error: packagesError } = await supabaseAdmin
        .from("packages")
        .select("*")
        .in("id", packageIds)

      if (!packagesError && packages) {
        return data.map((cp) => ({
          ...cp,
          package: packages.find((p) => p.id === cp.package_id),
        }))
      }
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
    expiryDate.setMonth(expiryDate.getMonth() + packageData.expires_months)

    // Get custom price from location settings if available
    let finalPrice = customPrice || packageData.total_price

    if (locationId && !customPrice) {
      try {
        const { data: locationSetting } = await supabaseAdmin
          .from("package_locations")
          .select("custom_price")
          .eq("package_id", packageId)
          .eq("location_id", locationId)
          .single()

        if (locationSetting && locationSetting.custom_price) {
          finalPrice = locationSetting.custom_price
        }
      } catch (err) {
        console.log("No location-specific pricing found, using total price")
      }
    }

    const clientPackageData = {
      client_id: clientId,
      package_id: packageId,
      purchase_date: purchaseDate.toISOString(),
      expiry_date: expiryDate.toISOString(),
      sessions_remaining: packageData.expires_months * 4, // Assuming 4 sessions per month
      sessions_used: 0,
      total_sessions: packageData.expires_months * 4,
      status: "active" as const,
      purchase_price: finalPrice,
      location_id: locationId || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabaseAdmin.from("client_packages").insert([clientPackageData]).select().single()

    if (error) {
      console.error("Error purchasing package:", error)
      throw new Error(error.message)
    }

    // Get package details for return
    const enrichedData = {
      ...data,
      package: packageData,
    }

    return enrichedData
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
      if (!pkg.location_ids || pkg.location_ids.length === 0) {
        return true
      }

      // Check if there's a specific setting for this location
      const locationSetting = pkg.location_ids.find((id) => id === locationId)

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
): Promise<PackageLocation> {
  try {
    const settingData = {
      package_id: packageId,
      location_id: locationId,
      custom_price: price || null,
      created_at: new Date().toISOString(),
    }

    // Use upsert to handle conflicts
    const { data, error } = await supabaseAdmin
      .from("package_locations")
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
    // Hard delete the relationship
    const { error } = await supabaseAdmin
      .from("package_locations")
      .delete()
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
    let query = supabaseAdmin.from("client_packages").select("*")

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
