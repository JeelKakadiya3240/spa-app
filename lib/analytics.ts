import { supabase } from "./supabase"

export interface PackageAnalytics {
  package_id: string
  package_name: string
  location_id: string
  location_name: string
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
}

export interface RevenueMetrics {
  month: string
  package_name: string
  location_name: string
  packages_sold: number
  revenue: number
  average_price: number
  unique_clients: number
}

export interface ExpirationAlert {
  id: string
  package_session_id: string
  client_id: string
  client_name: string
  package_name: string
  location_name: string
  alert_type: "expiring_soon" | "expired" | "unused_sessions"
  alert_date: string
  days_until_expiration: number
  sessions_remaining: number
  is_sent: boolean
  client_notified: boolean
  staff_notified: boolean
  action_taken?: string
  notes?: string
}

export interface PackagePerformance {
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

export interface RenewalRecord {
  id: string
  original_session_id: string
  new_session_id: string
  client_id: string
  client_name: string
  package_name: string
  location_name: string
  renewal_type: "automatic" | "manual" | "early"
  renewal_reason: string
  original_price: number
  renewal_price: number
  discount_applied: number
  sessions_transferred: number
  sessions_added: number
  created_at: string
}

// Helper function to validate UUID format
function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

// Get package performance summary
export async function getPackagePerformance(
  filters: {
    locationId?: string
    packageId?: string
    dateRange?: { start: string; end: string }
  } = {},
): Promise<PackagePerformance[]> {
  try {
    console.log("🔄 getPackagePerformance called with filters:", filters)

    const { data, error } = await supabase.from("package_performance_summary").select("*")

    if (error) {
      console.error("❌ Error fetching package performance:", error)
      throw new Error(`Failed to fetch package performance: ${error.message}`)
    }

    console.log("✅ Package performance fetched:", data?.length || 0)
    return data || []
  } catch (error) {
    console.error("❌ Error in getPackagePerformance:", error)
    throw error
  }
}

// Get monthly revenue data
export async function getMonthlyRevenue(
  filters: {
    locationId?: string
    packageId?: string
    months?: number
  } = {},
): Promise<RevenueMetrics[]> {
  try {
    console.log("🔄 getMonthlyRevenue called with filters:", filters)

    let query = supabase.from("monthly_package_revenue").select("*")

    if (filters.months) {
      const startDate = new Date()
      startDate.setMonth(startDate.getMonth() - filters.months)
      query = query.gte("month", startDate.toISOString())
    }

    const { data, error } = await query.order("month", { ascending: false })

    if (error) {
      console.error("❌ Error fetching monthly revenue:", error)
      throw new Error(`Failed to fetch monthly revenue: ${error.message}`)
    }

    console.log("✅ Monthly revenue fetched:", data?.length || 0)
    return data || []
  } catch (error) {
    console.error("❌ Error in getMonthlyRevenue:", error)
    throw error
  }
}

// Get expiration alerts
export async function getExpirationAlerts(
  filters: {
    alertType?: "expiring_soon" | "expired" | "unused_sessions"
    locationId?: string
    isHandled?: boolean
  } = {},
): Promise<ExpirationAlert[]> {
  try {
    console.log("🔄 getExpirationAlerts called with filters:", filters)

    let query = supabase.from("package_expiration_alerts").select(`
        *,
        client_profiles!inner(full_name),
        packages!inner(name),
        locations!inner(name)
      `)

    if (filters.alertType) {
      query = query.eq("alert_type", filters.alertType)
    }

    if (filters.locationId) {
      query = query.eq("location_id", filters.locationId)
    }

    if (filters.isHandled !== undefined) {
      if (filters.isHandled) {
        query = query.not("action_taken", "is", null)
      } else {
        query = query.is("action_taken", null)
      }
    }

    const { data, error } = await query.order("alert_date", { ascending: false })

    if (error) {
      console.error("❌ Error fetching expiration alerts:", error)
      throw new Error(`Failed to fetch expiration alerts: ${error.message}`)
    }

    const alerts: ExpirationAlert[] =
      data?.map((alert) => ({
        id: alert.id,
        package_session_id: alert.package_session_id,
        client_id: alert.client_id,
        client_name: alert.client_profiles.full_name,
        package_name: alert.packages.name,
        location_name: alert.locations.name,
        alert_type: alert.alert_type,
        alert_date: alert.alert_date,
        days_until_expiration: alert.days_until_expiration,
        sessions_remaining: alert.sessions_remaining,
        is_sent: alert.is_sent,
        client_notified: alert.client_notified,
        staff_notified: alert.staff_notified,
        action_taken: alert.action_taken,
        notes: alert.notes,
      })) || []

    console.log("✅ Expiration alerts fetched:", alerts.length)
    return alerts
  } catch (error) {
    console.error("❌ Error in getExpirationAlerts:", error)
    throw error
  }
}

// Generate expiration alerts
export async function generateExpirationAlerts(): Promise<number> {
  try {
    console.log("🔄 Generating expiration alerts...")

    const { data, error } = await supabase.rpc("generate_expiration_alerts")

    if (error) {
      console.error("❌ Error generating expiration alerts:", error)
      throw new Error(`Failed to generate expiration alerts: ${error.message}`)
    }

    console.log("✅ Expiration alerts generated:", data)
    return data || 0
  } catch (error) {
    console.error("❌ Error in generateExpirationAlerts:", error)
    throw error
  }
}

// Handle expiration alert
export async function handleExpirationAlert(
  alertId: string,
  action: string,
  notes?: string,
  staffId?: string,
): Promise<void> {
  try {
    if (!isValidUUID(alertId)) {
      throw new Error("Invalid alert ID format")
    }

    console.log("🔄 Handling expiration alert:", { alertId, action, notes })

    const { error } = await supabase
      .from("package_expiration_alerts")
      .update({
        action_taken: action,
        action_date: new Date().toISOString(),
        action_by: staffId,
        notes: notes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", alertId)

    if (error) {
      console.error("❌ Error handling expiration alert:", error)
      throw new Error(`Failed to handle expiration alert: ${error.message}`)
    }

    console.log("✅ Expiration alert handled successfully")
  } catch (error) {
    console.error("❌ Error in handleExpirationAlert:", error)
    throw error
  }
}

// Auto-renew package
export async function autoRenewPackage(sessionId: string, renewalReason = "expiration"): Promise<string> {
  try {
    if (!isValidUUID(sessionId)) {
      throw new Error("Invalid session ID format")
    }

    console.log("🔄 Auto-renewing package:", { sessionId, renewalReason })

    const { data, error } = await supabase.rpc("auto_renew_package", {
      session_id: sessionId,
      renewal_reason: renewalReason,
    })

    if (error) {
      console.error("❌ Error auto-renewing package:", error)
      throw new Error(`Failed to auto-renew package: ${error.message}`)
    }

    console.log("✅ Package auto-renewed successfully:", data)
    return data
  } catch (error) {
    console.error("❌ Error in autoRenewPackage:", error)
    throw error
  }
}

// Get renewal history
export async function getRenewalHistory(
  filters: {
    clientId?: string
    packageId?: string
    locationId?: string
    renewalType?: "automatic" | "manual" | "early"
  } = {},
): Promise<RenewalRecord[]> {
  try {
    console.log("🔄 getRenewalHistory called with filters:", filters)

    let query = supabase.from("package_renewals").select(`
        *,
        client_profiles!inner(full_name),
        packages!inner(name),
        locations!inner(name)
      `)

    if (filters.clientId) {
      query = query.eq("client_id", filters.clientId)
    }

    if (filters.packageId) {
      query = query.eq("package_id", filters.packageId)
    }

    if (filters.locationId) {
      query = query.eq("location_id", filters.locationId)
    }

    if (filters.renewalType) {
      query = query.eq("renewal_type", filters.renewalType)
    }

    const { data, error } = await query.order("created_at", { ascending: false })

    if (error) {
      console.error("❌ Error fetching renewal history:", error)
      throw new Error(`Failed to fetch renewal history: ${error.message}`)
    }

    const renewals: RenewalRecord[] =
      data?.map((renewal) => ({
        id: renewal.id,
        original_session_id: renewal.original_session_id,
        new_session_id: renewal.new_session_id,
        client_id: renewal.client_id,
        client_name: renewal.client_profiles.full_name,
        package_name: renewal.packages.name,
        location_name: renewal.locations.name,
        renewal_type: renewal.renewal_type,
        renewal_reason: renewal.renewal_reason,
        original_price: renewal.original_price,
        renewal_price: renewal.renewal_price,
        discount_applied: renewal.discount_applied,
        sessions_transferred: renewal.sessions_transferred,
        sessions_added: renewal.sessions_added,
        created_at: renewal.created_at,
      })) || []

    console.log("✅ Renewal history fetched:", renewals.length)
    return renewals
  } catch (error) {
    console.error("❌ Error in getRenewalHistory:", error)
    throw error
  }
}

// Calculate package analytics for a specific date
export async function calculatePackageAnalytics(
  targetDate: string = new Date().toISOString().split("T")[0],
  packageId?: string,
  locationId?: string,
): Promise<any[]> {
  try {
    console.log("🔄 Calculating package analytics:", { targetDate, packageId, locationId })

    const { data, error } = await supabase.rpc("calculate_package_analytics", {
      target_date: targetDate,
      target_package_id: packageId,
      target_location_id: locationId,
    })

    if (error) {
      console.error("❌ Error calculating package analytics:", error)
      throw new Error(`Failed to calculate package analytics: ${error.message}`)
    }

    console.log("✅ Package analytics calculated:", data?.length || 0)
    return data || []
  } catch (error) {
    console.error("❌ Error in calculatePackageAnalytics:", error)
    throw error
  }
}

// Get dashboard summary
export async function getDashboardSummary(): Promise<{
  totalRevenue: number
  totalPackagesSold: number
  activeClients: number
  expiringPackages: number
  utilizationRate: number
  topPerformingPackage: string
  recentAlerts: number
}> {
  try {
    console.log("🔄 Getting dashboard summary...")

    // Get performance data
    const performance = await getPackagePerformance()
    const alerts = await getExpirationAlerts({ isHandled: false })

    const totalRevenue = performance.reduce((sum, p) => sum + p.total_revenue, 0)
    const totalPackagesSold = performance.reduce((sum, p) => sum + p.total_sold, 0)
    const activeClients = performance.reduce((sum, p) => sum + p.unique_clients, 0)
    const expiringPackages = alerts.filter((a) => a.alert_type === "expiring_soon").length

    const avgUtilization =
      performance.length > 0
        ? performance.reduce((sum, p) => sum + p.utilization_percentage, 0) / performance.length
        : 0

    const topPackage = performance.sort((a, b) => b.total_revenue - a.total_revenue)[0]

    const summary = {
      totalRevenue,
      totalPackagesSold,
      activeClients,
      expiringPackages,
      utilizationRate: Math.round(avgUtilization),
      topPerformingPackage: topPackage?.package_name || "N/A",
      recentAlerts: alerts.length,
    }

    console.log("✅ Dashboard summary calculated:", summary)
    return summary
  } catch (error) {
    console.error("❌ Error in getDashboardSummary:", error)
    throw error
  }
}

// Mark alert as sent
export async function markAlertAsSent(alertId: string, notificationType: "client" | "staff"): Promise<void> {
  try {
    if (!isValidUUID(alertId)) {
      throw new Error("Invalid alert ID format")
    }

    const updateData: any = {
      is_sent: true,
      sent_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    if (notificationType === "client") {
      updateData.client_notified = true
    } else {
      updateData.staff_notified = true
    }

    const { error } = await supabase.from("package_expiration_alerts").update(updateData).eq("id", alertId)

    if (error) {
      console.error("❌ Error marking alert as sent:", error)
      throw new Error(`Failed to mark alert as sent: ${error.message}`)
    }

    console.log("✅ Alert marked as sent successfully")
  } catch (error) {
    console.error("❌ Error in markAlertAsSent:", error)
    throw error
  }
}
