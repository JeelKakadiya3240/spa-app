# Rollback Guide for Authentication Security Overhaul

This guide provides step-by-step instructions to completely revert the authentication security changes if needed.

## ⚠️ Important Warning

**Before proceeding with rollback:**
1. Backup your current database state
2. Ensure you have a recent backup of your codebase
3. Test the rollback in a development environment first
4. Coordinate with your team as this will affect all users

## Step 1: Database Rollback

### 1.1 Remove RLS Policies

Run this SQL in Supabase SQL Editor:

\`\`\`sql
-- Drop all RLS policies created by the migration
DO $$
BEGIN
    -- user_profiles policies
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_profiles') THEN
        DROP POLICY IF EXISTS "Users can read own profile" ON public.user_profiles;
        DROP POLICY IF EXISTS "Admins can read all profiles" ON public.user_profiles;
        DROP POLICY IF EXISTS "Admins can update all profiles" ON public.user_profiles;
        DROP POLICY IF EXISTS "Admins can insert profiles" ON public.user_profiles;
    END IF;

    -- locations policies
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations') THEN
        DROP POLICY IF EXISTS "All authenticated users can read active locations" ON public.locations;
        DROP POLICY IF EXISTS "Admins can manage locations" ON public.locations;
    END IF;

    -- treatments policies
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'treatments') THEN
        DROP POLICY IF EXISTS "All authenticated users can read active treatments" ON public.treatments;
        DROP POLICY IF EXISTS "Staff can manage treatments" ON public.treatments;
    END IF;

    -- client_profiles policies
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'client_profiles') THEN
        DROP POLICY IF EXISTS "Staff can read client profiles" ON public.client_profiles;
        DROP POLICY IF EXISTS "Staff can manage client profiles" ON public.client_profiles;
    END IF;

    -- appointments policies
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'appointments') THEN
        DROP POLICY IF EXISTS "Staff can read appointments" ON public.appointments;
        DROP POLICY IF EXISTS "Staff can manage appointments" ON public.appointments;
    END IF;
END
$$;
\`\`\`

### 1.2 Disable Row Level Security

\`\`\`sql
-- Disable RLS on all tables
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_profiles') THEN
        ALTER TABLE public.user_profiles DISABLE ROW LEVEL SECURITY;
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'locations') THEN
        ALTER TABLE public.locations DISABLE ROW LEVEL SECURITY;
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'client_profiles') THEN
        ALTER TABLE public.client_profiles DISABLE ROW LEVEL SECURITY;
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'treatments') THEN
        ALTER TABLE public.treatments DISABLE ROW LEVEL SECURITY;
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'appointments') THEN
        ALTER TABLE public.appointments DISABLE ROW LEVEL SECURITY;
    END IF;
END
$$;
\`\`\`

### 1.3 Remove Trigger and Functions

\`\`\`sql
-- Drop the profile bootstrap trigger
DROP TRIGGER IF EXISTS ensure_user_profile_trigger ON auth.users;

-- Drop the trigger function
DROP FUNCTION IF EXISTS public.ensure_user_profile();

-- Drop the user context function
DROP FUNCTION IF EXISTS public.current_user_context();
\`\`\`

## Step 2: Code Rollback

### 2.1 Revert lib/supabase.ts

Replace the content with the original version:

\`\`\`typescript
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

export type Database = {
  // ... your original database types
}

// Client-side Supabase client
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing Supabase environment variables")
  }

  return createSupabaseClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  })
}

// Service role client for admin operations (server-side only)
export function createServiceRoleClient() {
  if (typeof window !== "undefined") {
    throw new Error("Service role client should only be used on the server side")
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase service role environment variables")
  }

  return createSupabaseClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// Legacy exports for compatibility
export const getSupabaseClient = createClient
export const supabase = createClient()

// Environment validation
export function validateEnvironment() {
  const requiredVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]
  const missing = requiredVars.filter((varName) => !process.env[varName])
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`)
  }
  return true
}

// Test database connection
export async function testDatabaseConnection() {
  try {
    const client = createClient()
    const { data, error } = await client.from("user_profiles").select("count").limit(1)
    if (error) throw error
    return { success: true, message: "Database connection successful" }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error",
    }
  }
}
\`\`\`

### 2.2 Revert lib/auth.ts

Replace with your original auth.ts content, removing the new server-side functions:

\`\`\`typescript
import { createClient } from "./supabase"
import type { Database } from "./supabase"

export type UserProfile = Database["public"]["Tables"]["user_profiles"]["Row"]

export interface SignInCredentials {
  email: string
  password: string
}

export interface SignInResult {
  success: boolean
  error?: string
  user?: any
  profile?: UserProfile
}

export async function signIn({ email, password }: SignInCredentials): Promise<SignInResult> {
  // ... your original signIn implementation
}

export async function signOut() {
  // ... your original signOut implementation
}

export async function getCurrentUser() {
  // ... your original getCurrentUser implementation
}

export async function getSession() {
  // ... your original getSession implementation
}

export function onAuthStateChange(callback: (event: string, session: any) => void) {
  const supabase = createClient()
  return supabase.auth.onAuthStateChange(callback)
}
\`\`\`

### 2.3 Revert API Routes

#### app/api/dashboard/stats/route.ts
\`\`\`typescript
// Revert to original implementation without auth guards
import { createServiceRoleClient } from "@/lib/supabase"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const supabase = createServiceRoleClient()
    
    // ... your original implementation
    
    return NextResponse.json(stats)
  } catch (error) {
    console.error("Dashboard stats error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
\`\`\`

#### app/api/locations/route.ts
\`\`\`typescript
// Revert to original implementation using service role
import { createServiceRoleClient } from "@/lib/supabase"
import { NextRequest, NextResponse } from "next/server"

export async function GET() {
  try {
    const supabase = createServiceRoleClient()
    
    // ... your original implementation
    
    return NextResponse.json({ locations })
  } catch (error) {
    console.error("Locations API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
\`\`\`

### 2.4 Revert Dashboard Pages

Replace the role-based dashboard pages with your original dashboard implementation:

#### app/dashboard/page.tsx
\`\`\`typescript
// Revert to your original dashboard page
// Remove server-side role checking and routing
\`\`\`

### 2.5 Revert Middleware

Replace middleware.ts with your original version or remove the auth checks:

\`\`\`typescript
// If you had no middleware before, you can delete this file
// Or revert to your original middleware implementation
import { NextResponse, type NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  // Your original middleware logic or just return NextResponse.next()
  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
\`\`\`

### 2.6 Remove New Files

Delete the following files that were created during the security overhaul:

\`\`\`bash
rm app/dashboard/admin/page.tsx
rm app/dashboard/manager/page.tsx  
rm app/dashboard/staff/page.tsx
rm app/api/auth/signout/route.ts
rm lib/supabase/server.ts
rm supabase/migrations/20240108_auth_security_overhaul.sql
\`\`\`

## Step 3: Environment Cleanup

### 3.1 Restore Service Role Usage

If your original code used the service role client in API routes, you can restore that usage. However, be aware this bypasses RLS and should be used carefully.

### 3.2 Remove New Environment Variables

If any new environment variables were added during the overhaul, remove them from your `.env.local` file.

## Step 4: Verification

### 4.1 Test Application Functionality

1. Restart your development server: `npm run dev`
2. Test user authentication (sign in/out)
3. Test API endpoints that were modified
4. Verify dashboard access works as before
5. Check that no new errors appear in console

### 4.2 Database Verification

Run these queries to confirm rollback:

\`\`\`sql
-- Verify RLS is disabled
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND rowsecurity = true;

-- Should return no rows if RLS is properly disabled

-- Verify functions are removed
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('current_user_context', 'ensure_user_profile');

-- Should return no rows if functions are properly removed

-- Verify trigger is removed
SELECT trigger_name 
FROM information_schema.triggers 
WHERE trigger_name = 'ensure_user_profile_trigger';

-- Should return no rows if trigger is properly removed
\`\`\`

## Step 5: Post-Rollback Considerations

### 5.1 Security Implications

After rollback, your application will have:
- No automatic profile creation for new users
- No RLS protection on database tables
- Potential service role usage in API routes (bypassing security)
- No centralized role checking

### 5.2 Manual Profile Management

You may need to manually create user profiles for new sign-ups or implement a different profile creation mechanism.

### 5.3 Access Control

Without RLS, you'll need to implement access control logic in your application code rather than at the database level.

## Troubleshooting Rollback Issues

### Common Problems:

1. **RLS policies won't drop**: Check for dependent objects or active connections
2. **Functions won't drop**: Ensure no other objects depend on them
3. **Application errors**: Check for remaining references to removed functions
4. **Build failures**: Verify all new imports are removed

### Emergency Rollback:

If the rollback causes critical issues:

1. Restore from your pre-migration database backup
2. Revert to your previous git commit
3. Redeploy the previous version of your application

## Success Verification

The rollback is successful when:
- ✅ Application functions as it did before the security overhaul
- ✅ No RLS policies are active
- ✅ No new functions or triggers exist
- ✅ All new files are removed
- ✅ Original authentication flow works
- ✅ No console errors related to missing functions

## Support

If you encounter issues during rollback:
1. Check the console logs for specific error messages
2. Verify each step was completed successfully
3. Test in a development environment first
4. Consider reaching out to your team for assistance

Remember: This rollback removes all security enhancements. Consider implementing alternative security measures if you proceed with the rollback.
