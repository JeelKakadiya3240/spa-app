import { NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase/server"

export async function POST() {
  try {
    console.log("🔧 DEBUG: Fixing RLS policies...")

    const supabaseAdmin = createServiceRoleClient()

    // Step 1: Disable RLS temporarily
    const { error: disableError } = await supabaseAdmin.rpc("exec_sql", {
      sql: "ALTER TABLE public.user_profiles DISABLE ROW LEVEL SECURITY;",
    })

    if (disableError) {
      console.error("Failed to disable RLS:", disableError)
    }

    // Step 2: Drop problematic policies
    const dropPolicies = [
      'DROP POLICY IF EXISTS "Users can read own profile" ON public.user_profiles;',
      'DROP POLICY IF EXISTS "Admins can read all profiles" ON public.user_profiles;',
      'DROP POLICY IF EXISTS "Admins can update all profiles" ON public.user_profiles;',
      'DROP POLICY IF EXISTS "Admins can insert profiles" ON public.user_profiles;',
      'DROP POLICY IF EXISTS "user_profiles_select_own" ON public.user_profiles;',
      'DROP POLICY IF EXISTS "user_profiles_select_admin" ON public.user_profiles;',
      'DROP POLICY IF EXISTS "user_profiles_update_admin" ON public.user_profiles;',
      'DROP POLICY IF EXISTS "user_profiles_insert_admin" ON public.user_profiles;',
      'DROP POLICY IF EXISTS "user_profiles_delete_admin" ON public.user_profiles;',
    ]

    for (const sql of dropPolicies) {
      const { error } = await supabaseAdmin.rpc("exec_sql", { sql })
      if (error) {
        console.warn("Policy drop warning:", error.message)
      }
    }

    // Step 3: Create simple, non-recursive policies
    const createPolicies = [
      // Simple policy for users to read their own profile
      `CREATE POLICY "simple_own_profile" ON public.user_profiles
       FOR SELECT USING (id = auth.uid());`,

      // Allow all authenticated users to read profiles (temporary for debugging)
      `CREATE POLICY "temp_read_all" ON public.user_profiles
       FOR SELECT USING (auth.uid() IS NOT NULL);`,

      // Allow all authenticated users to update profiles (temporary for debugging)
      `CREATE POLICY "temp_update_all" ON public.user_profiles
       FOR UPDATE USING (auth.uid() IS NOT NULL);`,

      // Allow all authenticated users to insert profiles (temporary for debugging)
      `CREATE POLICY "temp_insert_all" ON public.user_profiles
       FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);`,
    ]

    for (const sql of createPolicies) {
      const { error } = await supabaseAdmin.rpc("exec_sql", { sql })
      if (error) {
        console.error("Policy creation error:", error)
        return NextResponse.json({
          success: false,
          error: `Failed to create policy: ${error.message}`,
          step: "policy_creation",
        })
      }
    }

    // Step 4: Re-enable RLS
    const { error: enableError } = await supabaseAdmin.rpc("exec_sql", {
      sql: "ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;",
    })

    if (enableError) {
      console.error("Failed to re-enable RLS:", enableError)
      return NextResponse.json({
        success: false,
        error: `Failed to re-enable RLS: ${enableError.message}`,
        step: "enable_rls",
      })
    }

    console.log("✅ DEBUG: RLS policies fixed successfully")

    return NextResponse.json({
      success: true,
      message: "RLS policies have been fixed",
      changes: [
        "Removed recursive policies",
        "Created simple non-recursive policies",
        "Temporarily allowed broader access for debugging",
      ],
    })
  } catch (error) {
    console.error("❌ DEBUG: RLS fix error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        step: "unexpected_error",
      },
      { status: 500 },
    )
  }
}
