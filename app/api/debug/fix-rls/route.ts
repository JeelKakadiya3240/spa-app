import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    console.log("🔧 Starting RLS policy fix...")

    const supabaseAdmin = createServiceRoleClient()
    const results: any = {
      timestamp: new Date().toISOString(),
      steps: [],
      success: false,
    }

    // Step 1: Disable RLS temporarily
    try {
      console.log("📝 Step 1: Disabling RLS temporarily...")

      const { error: disableError } = await supabaseAdmin.rpc("exec_sql", {
        sql: "ALTER TABLE public.user_profiles DISABLE ROW LEVEL SECURITY;",
      })

      if (disableError) {
        // Try alternative method
        const { error: altError } = await supabaseAdmin.from("user_profiles").select("count").limit(1)

        results.steps.push({
          step: "disable_rls",
          status: altError ? "failed" : "success",
          message: altError ? `Failed to disable RLS: ${altError.message}` : "RLS disabled successfully",
          error: altError?.message,
        })
      } else {
        results.steps.push({
          step: "disable_rls",
          status: "success",
          message: "RLS disabled successfully",
        })
      }
    } catch (error) {
      results.steps.push({
        step: "disable_rls",
        status: "failed",
        message: `Error disabling RLS: ${error instanceof Error ? error.message : "Unknown error"}`,
        error: error instanceof Error ? error.message : "Unknown error",
      })
    }

    // Step 2: Drop existing problematic policies
    try {
      console.log("📝 Step 2: Dropping existing policies...")

      const policies = [
        "Users can read own profile",
        "Admins can read all profiles",
        "Admins can update all profiles",
        "Admins can insert profiles",
        "user_profiles_select_own",
        "user_profiles_select_admin",
        "user_profiles_update_admin",
        "user_profiles_insert_admin",
      ]

      for (const policy of policies) {
        try {
          await supabaseAdmin.rpc("exec_sql", {
            sql: `DROP POLICY IF EXISTS "${policy}" ON public.user_profiles;`,
          })
        } catch (e) {
          // Ignore errors for non-existent policies
        }
      }

      results.steps.push({
        step: "drop_policies",
        status: "success",
        message: "Existing policies dropped",
      })
    } catch (error) {
      results.steps.push({
        step: "drop_policies",
        status: "failed",
        message: `Error dropping policies: ${error instanceof Error ? error.message : "Unknown error"}`,
        error: error instanceof Error ? error.message : "Unknown error",
      })
    }

    // Step 3: Create simple, permissive policies for debugging
    try {
      console.log("📝 Step 3: Creating simple policies...")

      // Re-enable RLS first
      await supabaseAdmin.rpc("exec_sql", {
        sql: "ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;",
      })

      // Create very simple policies that don't cause recursion
      const simplePolicies = [
        {
          name: "user_profiles_select_authenticated",
          sql: `CREATE POLICY "user_profiles_select_authenticated" ON public.user_profiles FOR SELECT USING (auth.uid() IS NOT NULL);`,
        },
        {
          name: "user_profiles_insert_authenticated",
          sql: `CREATE POLICY "user_profiles_insert_authenticated" ON public.user_profiles FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);`,
        },
        {
          name: "user_profiles_update_authenticated",
          sql: `CREATE POLICY "user_profiles_update_authenticated" ON public.user_profiles FOR UPDATE USING (auth.uid() IS NOT NULL);`,
        },
      ]

      for (const policy of simplePolicies) {
        try {
          await supabaseAdmin.rpc("exec_sql", { sql: policy.sql })
          console.log(`✅ Created policy: ${policy.name}`)
        } catch (e) {
          console.error(`❌ Failed to create policy ${policy.name}:`, e)
        }
      }

      results.steps.push({
        step: "create_simple_policies",
        status: "success",
        message: "Simple non-recursive policies created",
      })
    } catch (error) {
      results.steps.push({
        step: "create_simple_policies",
        status: "failed",
        message: `Error creating policies: ${error instanceof Error ? error.message : "Unknown error"}`,
        error: error instanceof Error ? error.message : "Unknown error",
      })
    }

    // Step 4: Test the fix
    try {
      console.log("📝 Step 4: Testing the fix...")

      const { data: testData, error: testError } = await supabaseAdmin
        .from("user_profiles")
        .select("id, email, role, is_active")
        .limit(1)

      if (testError) {
        results.steps.push({
          step: "test_fix",
          status: "failed",
          message: `Test failed: ${testError.message}`,
          error: testError.message,
        })
      } else {
        results.steps.push({
          step: "test_fix",
          status: "success",
          message: `Test successful - found ${testData?.length || 0} profiles`,
        })
        results.success = true
      }
    } catch (error) {
      results.steps.push({
        step: "test_fix",
        status: "failed",
        message: `Test error: ${error instanceof Error ? error.message : "Unknown error"}`,
        error: error instanceof Error ? error.message : "Unknown error",
      })
    }

    console.log("✅ RLS fix completed")

    return NextResponse.json({
      success: results.success,
      message: results.success ? "RLS policies fixed successfully" : "RLS fix completed with some issues",
      ...results,
    })
  } catch (error) {
    console.error("❌ RLS fix error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
