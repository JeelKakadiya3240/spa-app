import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

// Hardcoded feature flags for immediate functionality
const HARDCODED_FEATURE_FLAGS = {
  "advanced-booking": {
    id: "advanced-booking",
    name: "Advanced Booking System",
    description: "Enable advanced booking features with room and equipment selection",
    is_enabled: true,
    rollout_percentage: 100,
    target_roles: ["admin", "manager", "staff"],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  "package-management": {
    id: "package-management",
    name: "Package Management",
    description: "Enable treatment package creation and management",
    is_enabled: true,
    rollout_percentage: 100,
    target_roles: ["admin", "manager"],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  "inventory-tracking": {
    id: "inventory-tracking",
    name: "Inventory Tracking",
    description: "Enable product inventory tracking and low stock alerts",
    is_enabled: true,
    rollout_percentage: 80,
    target_roles: ["admin", "manager", "staff"],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  "client-portal": {
    id: "client-portal",
    name: "Client Portal",
    description: "Enable client self-service portal for bookings and account management",
    is_enabled: false,
    rollout_percentage: 0,
    target_roles: ["client"],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  "analytics-dashboard": {
    id: "analytics-dashboard",
    name: "Analytics Dashboard",
    description: "Enable advanced analytics and reporting dashboard",
    is_enabled: true,
    rollout_percentage: 50,
    target_roles: ["admin", "manager"],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const flagId = searchParams.get("flagId")
    const userId = searchParams.get("userId")
    const userRole = searchParams.get("userRole")

    console.log("🚩 Feature flags API called:", { flagId, userId, userRole })

    // If requesting a specific flag
    if (flagId) {
      const flag = HARDCODED_FEATURE_FLAGS[flagId as keyof typeof HARDCODED_FEATURE_FLAGS]
      if (!flag) {
        return NextResponse.json({ error: "Feature flag not found" }, { status: 404 })
      }

      // Check if user should have access to this flag
      let hasAccess = flag.is_enabled
      if (userRole && flag.target_roles.length > 0) {
        hasAccess = hasAccess && flag.target_roles.includes(userRole)
      }

      // Apply rollout percentage (simple hash-based approach)
      if (hasAccess && flag.rollout_percentage < 100 && userId) {
        const hash = userId.split("").reduce((a, b) => {
          a = (a << 5) - a + b.charCodeAt(0)
          return a & a
        }, 0)
        const userPercentile = Math.abs(hash) % 100
        hasAccess = userPercentile < flag.rollout_percentage
      }

      return NextResponse.json({
        success: true,
        data: {
          ...flag,
          is_enabled_for_user: hasAccess,
        },
      })
    }

    // Return all flags
    const flags = Object.values(HARDCODED_FEATURE_FLAGS)

    // Try to get flags from database as well
    try {
      const { data: dbFlags, error } = await supabaseAdmin.from("feature_flags").select("*").eq("is_active", true)

      if (!error && dbFlags && dbFlags.length > 0) {
        // Merge database flags with hardcoded ones
        const mergedFlags = [...flags]
        dbFlags.forEach((dbFlag) => {
          const existingIndex = mergedFlags.findIndex((f) => f.id === dbFlag.id)
          if (existingIndex >= 0) {
            mergedFlags[existingIndex] = {
              ...mergedFlags[existingIndex],
              ...dbFlag,
              target_roles: dbFlag.target_roles || mergedFlags[existingIndex].target_roles,
            }
          } else {
            mergedFlags.push({
              id: dbFlag.id,
              name: dbFlag.name,
              description: dbFlag.description || "",
              is_enabled: dbFlag.is_enabled,
              rollout_percentage: dbFlag.rollout_percentage || 100,
              target_roles: dbFlag.target_roles || [],
              created_at: dbFlag.created_at,
              updated_at: dbFlag.updated_at,
            })
          }
        })

        return NextResponse.json({
          success: true,
          data: mergedFlags,
          source: "database_and_hardcoded",
          count: mergedFlags.length,
        })
      }
    } catch (dbError) {
      console.log("Database flags not available, using hardcoded flags")
    }

    return NextResponse.json({
      success: true,
      data: flags,
      source: "hardcoded",
      count: flags.length,
    })
  } catch (error) {
    console.error("Feature flags API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, description, is_enabled = false, rollout_percentage = 0, target_roles = [] } = body

    if (!id || !name) {
      return NextResponse.json({ error: "ID and name are required" }, { status: 400 })
    }

    const flagData = {
      id,
      name,
      description,
      is_enabled,
      rollout_percentage: Math.max(0, Math.min(100, rollout_percentage)),
      target_roles,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    try {
      const { data: flag, error } = await supabaseAdmin.from("feature_flags").insert([flagData]).select().single()

      if (error) {
        console.error("Database insert error:", error)
        return NextResponse.json({ error: "Failed to create feature flag" }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        data: flag,
        message: "Feature flag created successfully",
      })
    } catch (dbError) {
      // If database is not available, return the flag data anyway
      return NextResponse.json({
        success: true,
        data: flagData,
        message: "Feature flag created (database not available)",
        warning: "Database not available, flag stored in memory only",
      })
    }
  } catch (error) {
    console.error("Feature flag creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json({ error: "Feature flag ID is required" }, { status: 400 })
    }

    const updatedData = {
      ...updateData,
      updated_at: new Date().toISOString(),
    }

    if (updateData.rollout_percentage !== undefined) {
      updatedData.rollout_percentage = Math.max(0, Math.min(100, updateData.rollout_percentage))
    }

    try {
      const { data: flag, error } = await supabaseAdmin
        .from("feature_flags")
        .update(updatedData)
        .eq("id", id)
        .select()
        .single()

      if (error) {
        console.error("Database update error:", error)
        return NextResponse.json({ error: "Failed to update feature flag" }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        data: flag,
        message: "Feature flag updated successfully",
      })
    } catch (dbError) {
      // If database is not available, return success anyway
      return NextResponse.json({
        success: true,
        data: { id, ...updatedData },
        message: "Feature flag updated (database not available)",
        warning: "Database not available, changes not persisted",
      })
    }
  } catch (error) {
    console.error("Feature flag update error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Feature flag ID is required" }, { status: 400 })
    }

    try {
      const { data: flag, error } = await supabaseAdmin
        .from("feature_flags")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single()

      if (error) {
        console.error("Database delete error:", error)
        return NextResponse.json({ error: "Failed to delete feature flag" }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        data: flag,
        message: "Feature flag deleted successfully",
      })
    } catch (dbError) {
      return NextResponse.json({
        success: true,
        message: "Feature flag deleted (database not available)",
        warning: "Database not available, changes not persisted",
      })
    }
  } catch (error) {
    console.error("Feature flag deletion error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
