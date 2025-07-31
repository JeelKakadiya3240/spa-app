"use server"

import { createClient } from "@/lib/supabase"

export interface Promotion {
  id: string
  name: string
  description?: string
  treatment_id: string
  is_active: boolean
  is_first_time_only: boolean
  max_uses_per_client: number
  expires_at?: string
  created_at: string
  updated_at: string
  treatment?: {
    id: string
    name: string
    base_price: number
    duration: number
  }
  location_pricing?: PromotionLocationPricing[]
}

export interface PromotionLocationPricing {
  id: string
  promotion_id: string
  location_id: string
  promotional_price: number
  created_at: string
  location?: {
    id: string
    name: string
    city: string
    state: string
  }
}

export interface PromotionUsage {
  id: string
  promotion_id: string
  client_id: string
  appointment_id?: string
  location_id: string
  used_at: string
  promotional_price: number
}

export interface CreatePromotionData {
  name: string
  description?: string
  treatment_id: string
  is_first_time_only?: boolean
  max_uses_per_client?: number
  expires_at?: string
  location_pricing: Array<{
    location_id: string
    promotional_price: number
  }>
}

// Get all promotions with treatment and location pricing
export async function getPromotions(): Promise<Promotion[]> {
  try {
    console.log("🔄 Fetching promotions...")

    const supabase = createClient()

    // Get promotions with treatment info
    const { data: promotions, error: promotionsError } = await supabase
      .from("promotions")
      .select(`
        *,
        treatment:treatments(id, name, base_price, duration)
      `)
      .order("created_at", { ascending: false })

    if (promotionsError) {
      console.error("❌ Error fetching promotions:", promotionsError)
      throw new Error(promotionsError.message)
    }

    if (!promotions || promotions.length === 0) {
      console.log("ℹ️ No promotions found")
      return []
    }

    // Get location pricing for all promotions
    const promotionIds = promotions.map((p) => p.id)
    const { data: locationPricing, error: pricingError } = await supabase
      .from("promotion_location_pricing")
      .select(`
        *,
        location:locations(id, name, city, state)
      `)
      .in("promotion_id", promotionIds)

    if (pricingError) {
      console.error("❌ Error fetching location pricing:", pricingError)
      // Don't throw, just continue without pricing
    }

    // Combine promotions with their location pricing
    const enrichedPromotions = promotions.map((promotion) => ({
      ...promotion,
      location_pricing: locationPricing?.filter((lp) => lp.promotion_id === promotion.id) || [],
    }))

    console.log(`✅ Fetched ${enrichedPromotions.length} promotions`)
    return enrichedPromotions
  } catch (error) {
    console.error("❌ Error in getPromotions:", error)
    throw error
  }
}

// Get active promotions for a specific location
export async function getActivePromotionsForLocation(locationId: string): Promise<Promotion[]> {
  try {
    console.log(`🔄 Fetching active promotions for location: ${locationId}`)

    const supabase = createClient()

    const { data: promotions, error } = await supabase
      .from("promotions")
      .select(`
        *,
        treatment:treatments(id, name, base_price, duration),
        location_pricing:promotion_location_pricing!inner(
          id,
          promotional_price,
          location:locations(id, name, city, state)
        )
      `)
      .eq("is_active", true)
      .eq("promotion_location_pricing.location_id", locationId)
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)

    if (error) {
      console.error("❌ Error fetching active promotions:", error)
      throw new Error(error.message)
    }

    console.log(`✅ Fetched ${promotions?.length || 0} active promotions for location`)
    return promotions || []
  } catch (error) {
    console.error("❌ Error in getActivePromotionsForLocation:", error)
    throw error
  }
}

// Create new promotion
export async function createPromotion(promotionData: CreatePromotionData): Promise<Promotion> {
  try {
    console.log("🔄 Creating promotion:", promotionData.name)

    const supabase = createClient()

    // Create the promotion
    const { data: promotion, error: promotionError } = await supabase
      .from("promotions")
      .insert({
        name: promotionData.name,
        description: promotionData.description,
        treatment_id: promotionData.treatment_id,
        is_first_time_only: promotionData.is_first_time_only ?? true,
        max_uses_per_client: promotionData.max_uses_per_client ?? 1,
        expires_at: promotionData.expires_at,
        is_active: true,
      })
      .select()
      .single()

    if (promotionError) {
      console.error("❌ Error creating promotion:", promotionError)
      throw new Error(promotionError.message)
    }

    // Create location pricing
    if (promotionData.location_pricing.length > 0) {
      const locationPricingData = promotionData.location_pricing.map((lp) => ({
        promotion_id: promotion.id,
        location_id: lp.location_id,
        promotional_price: lp.promotional_price,
      }))

      const { error: pricingError } = await supabase.from("promotion_location_pricing").insert(locationPricingData)

      if (pricingError) {
        console.error("❌ Error creating location pricing:", pricingError)
        // Try to clean up the promotion
        await supabase.from("promotions").delete().eq("id", promotion.id)
        throw new Error("Failed to create location pricing")
      }
    }

    console.log("✅ Promotion created successfully")
    return promotion
  } catch (error) {
    console.error("❌ Error in createPromotion:", error)
    throw error
  }
}

// Update promotion
export async function updatePromotion(promotionId: string, updates: Partial<CreatePromotionData>): Promise<Promotion> {
  try {
    console.log(`🔄 Updating promotion: ${promotionId}`)

    const supabase = createClient()

    // Update the promotion
    const { data: promotion, error: promotionError } = await supabase
      .from("promotions")
      .update({
        name: updates.name,
        description: updates.description,
        treatment_id: updates.treatment_id,
        is_first_time_only: updates.is_first_time_only,
        max_uses_per_client: updates.max_uses_per_client,
        expires_at: updates.expires_at,
        updated_at: new Date().toISOString(),
      })
      .eq("id", promotionId)
      .select()
      .single()

    if (promotionError) {
      console.error("❌ Error updating promotion:", promotionError)
      throw new Error(promotionError.message)
    }

    // Update location pricing if provided
    if (updates.location_pricing) {
      // Delete existing pricing
      await supabase.from("promotion_location_pricing").delete().eq("promotion_id", promotionId)

      // Insert new pricing
      if (updates.location_pricing.length > 0) {
        const locationPricingData = updates.location_pricing.map((lp) => ({
          promotion_id: promotionId,
          location_id: lp.location_id,
          promotional_price: lp.promotional_price,
        }))

        const { error: pricingError } = await supabase.from("promotion_location_pricing").insert(locationPricingData)

        if (pricingError) {
          console.error("❌ Error updating location pricing:", pricingError)
          throw new Error("Failed to update location pricing")
        }
      }
    }

    console.log("✅ Promotion updated successfully")
    return promotion
  } catch (error) {
    console.error("❌ Error in updatePromotion:", error)
    throw error
  }
}

// Delete promotion (soft delete)
export async function deletePromotion(promotionId: string): Promise<boolean> {
  try {
    console.log(`🔄 Deleting promotion: ${promotionId}`)

    const supabase = createClient()

    const { error } = await supabase
      .from("promotions")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", promotionId)

    if (error) {
      console.error("❌ Error deleting promotion:", error)
      throw new Error(error.message)
    }

    console.log("✅ Promotion deleted successfully")
    return true
  } catch (error) {
    console.error("❌ Error in deletePromotion:", error)
    throw error
  }
}

// Check if client can use promotion
export async function canClientUsePromotion(
  promotionId: string,
  clientId: string,
): Promise<{
  canUse: boolean
  reason?: string
}> {
  try {
    console.log(`🔄 Checking if client can use promotion: ${promotionId}`)

    const supabase = createClient()

    // Get promotion details
    const { data: promotion, error: promotionError } = await supabase
      .from("promotions")
      .select("*")
      .eq("id", promotionId)
      .eq("is_active", true)
      .single()

    if (promotionError || !promotion) {
      return { canUse: false, reason: "Promotion not found or inactive" }
    }

    // Check if expired
    if (promotion.expires_at && new Date(promotion.expires_at) < new Date()) {
      return { canUse: false, reason: "Promotion has expired" }
    }

    // Check usage count
    const { data: usageCount, error: usageError } = await supabase
      .from("promotion_usage")
      .select("id")
      .eq("promotion_id", promotionId)
      .eq("client_id", clientId)

    if (usageError) {
      console.error("❌ Error checking usage:", usageError)
      return { canUse: false, reason: "Error checking usage" }
    }

    const currentUsage = usageCount?.length || 0
    if (currentUsage >= promotion.max_uses_per_client) {
      return { canUse: false, reason: "Maximum uses exceeded" }
    }

    // Check if first-time only
    if (promotion.is_first_time_only) {
      const { data: clientAppointments, error: appointmentError } = await supabase
        .from("appointments")
        .select("id")
        .eq("client_id", clientId)
        .eq("status", "completed")

      if (appointmentError) {
        console.error("❌ Error checking appointments:", appointmentError)
        return { canUse: false, reason: "Error checking client history" }
      }

      if (clientAppointments && clientAppointments.length > 0) {
        return { canUse: false, reason: "Promotion is for first-time clients only" }
      }
    }

    return { canUse: true }
  } catch (error) {
    console.error("❌ Error in canClientUsePromotion:", error)
    return { canUse: false, reason: "System error" }
  }
}

// Record promotion usage
export async function recordPromotionUsage(
  promotionId: string,
  clientId: string,
  locationId: string,
  appointmentId?: string,
): Promise<PromotionUsage> {
  try {
    console.log(`🔄 Recording promotion usage: ${promotionId}`)

    const supabase = createClient()

    // Get promotional price for this location
    const { data: pricing, error: pricingError } = await supabase
      .from("promotion_location_pricing")
      .select("promotional_price")
      .eq("promotion_id", promotionId)
      .eq("location_id", locationId)
      .single()

    if (pricingError || !pricing) {
      throw new Error("Promotional pricing not found for this location")
    }

    // Record usage
    const { data: usage, error: usageError } = await supabase
      .from("promotion_usage")
      .insert({
        promotion_id: promotionId,
        client_id: clientId,
        location_id: locationId,
        appointment_id: appointmentId,
        promotional_price: pricing.promotional_price,
      })
      .select()
      .single()

    if (usageError) {
      console.error("❌ Error recording usage:", usageError)
      throw new Error(usageError.message)
    }

    console.log("✅ Promotion usage recorded successfully")
    return usage
  } catch (error) {
    console.error("❌ Error in recordPromotionUsage:", error)
    throw error
  }
}

// Get promotion analytics
export async function getPromotionAnalytics(promotionId?: string) {
  try {
    console.log("🔄 Fetching promotion analytics")

    const supabase = createClient()

    let query = supabase.from("promotion_usage").select(`
        *,
        promotion:promotions(name),
        location:locations(name, city, state)
      `)

    if (promotionId) {
      query = query.eq("promotion_id", promotionId)
    }

    const { data: usage, error } = await query

    if (error) {
      console.error("❌ Error fetching analytics:", error)
      throw new Error(error.message)
    }

    // Calculate analytics
    const totalUsage = usage?.length || 0
    const totalRevenue = usage?.reduce((sum, u) => sum + Number(u.promotional_price), 0) || 0

    const byLocation =
      usage?.reduce(
        (acc, u) => {
          const locationName = u.location?.name || "Unknown"
          acc[locationName] = (acc[locationName] || 0) + 1
          return acc
        },
        {} as Record<string, number>,
      ) || {}

    const byPromotion =
      usage?.reduce(
        (acc, u) => {
          const promotionName = u.promotion?.name || "Unknown"
          acc[promotionName] = (acc[promotionName] || 0) + 1
          return acc
        },
        {} as Record<string, number>,
      ) || {}

    console.log("✅ Analytics calculated successfully")
    return {
      totalUsage,
      totalRevenue,
      byLocation,
      byPromotion,
      rawData: usage || [],
    }
  } catch (error) {
    console.error("❌ Error in getPromotionAnalytics:", error)
    throw error
  }
}
