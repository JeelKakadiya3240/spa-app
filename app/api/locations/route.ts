import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

async function checkAdminAccess(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    if (!authHeader?.startsWith("Bearer ")) {
      return { hasAccess: false, error: "No authorization token" }
    }

    const token = authHeader.substring(7)

    // Verify the JWT token and get user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token)

    if (userError || !user) {
      return { hasAccess: false, error: "Invalid token" }
    }

    // Get user profile to check role
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return { hasAccess: false, error: "User profile not found" }
    }

    if (profile.role !== "admin") {
      return { hasAccess: false, error: "Admin access required" }
    }

    return { hasAccess: true, userId: user.id }
  } catch (error) {
    return { hasAccess: false, error: "Access verification failed" }
  }
}

export async function GET(request: NextRequest) {
  try {
    // For GET requests, we allow authenticated users (not just admins)
    // since location data is needed for user creation forms
    const authHeader = request.headers.get("authorization")
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.substring(7)

      // Verify the JWT token
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser(token)

      if (userError || !user) {
        return NextResponse.json({ error: "Invalid token" }, { status: 401 })
      }
    }

    const { data, error } = await supabase.from("locations").select("*")

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const { hasAccess, error: accessError } = await checkAdminAccess(request)

  if (!hasAccess) {
    return NextResponse.json({ error: accessError }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, latitude, longitude } = body

    if (!name || !latitude || !longitude) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const { data, error } = await supabase.from("locations").insert([{ name, latitude, longitude }]).select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const { hasAccess, error: accessError } = await checkAdminAccess(request)

  if (!hasAccess) {
    return NextResponse.json({ error: accessError }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { id, name, latitude, longitude } = body

    if (!id || !name || !latitude || !longitude) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const { data, error } = await supabase.from("locations").update({ name, latitude, longitude }).eq("id", id).select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const { hasAccess, error: accessError } = await checkAdminAccess(request)

  if (!hasAccess) {
    return NextResponse.json({ error: accessError }, { status: 403 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Missing location ID" }, { status: 400 })
    }

    const { data, error } = await supabase.from("locations").delete().eq("id", id).select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ message: "Location deleted successfully" })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
