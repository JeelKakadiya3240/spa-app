// Server-side, user-scoped example: Use anon client WITH the user's token
// When to use: you need to run on the server (e.g., to call a third-party API),
// but want RLS to remain in effect as if the user queried directly [^2][^3].

import { NextResponse } from "next/server"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

export async function getMyAppointmentsExample(request: Request) {
  // Extract bearer token from incoming request (client sent it in Authorization header)
  const auth = request.headers.get("authorization")
  if (!auth?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const accessToken = auth.slice("Bearer ".length)

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  // Construct a per-request anon client with the user's token attached
  const sb = createSupabaseClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // RLS applies to this query
  const { data: authUser } = await sb.auth.getUser()
  if (!authUser?.user) return NextResponse.json({ error: "Invalid token" }, { status: 401 })

  const { data, error } = await sb
    .from("client_appointments")
    .select("*")
    // Optional filter; RLS will still protect:
    .eq("client_id", authUser.user.id)
    .order("appointment_date", { ascending: false })
    .limit(20)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ appointments: data ?? [] })
}
