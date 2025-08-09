# Authentication Security Testing Guide

This guide provides comprehensive steps to validate the authentication and authorization security overhaul.

## Prerequisites

1. Ensure the migration has been applied: `supabase db push`
2. Restart your development server: `npm run dev`
3. Have access to Supabase dashboard for database inspection

## Test 1: Profile Bootstrap on Sign-up

**Objective**: Verify that new users automatically get a profile created.

### Steps:
1. Go to `/login` page
2. Create a new user account (if your app has sign-up, or use Supabase Auth UI)
3. Check the `user_profiles` table in Supabase dashboard
4. Verify a new row was created with:
   - `id` matching the auth user ID
   - `email` matching the sign-up email
   - `role` set to 'staff' (default)
   - `is_active` set to true

**Expected Result**: ✅ Profile automatically created with default 'staff' role

## Test 2: Unauthenticated API Access

**Objective**: Verify API routes reject unauthenticated requests.

### Steps:
1. Open browser dev tools
2. In console, run:
\`\`\`javascript
fetch('/api/dashboard/stats').then(r => r.json()).then(console.log)
\`\`\`

**Expected Result**: ✅ Returns `{"error": "Unauthorized"}` with 401 status

## Test 3: Authenticated API Access

**Objective**: Verify authenticated users can access appropriate APIs.

### Steps:
1. Sign in to the application
2. Navigate to `/dashboard` (should redirect based on role)
3. In browser console, run:
\`\`\`javascript
fetch('/api/dashboard/stats').then(r => r.json()).then(console.log)
\`\`\`

**Expected Result**: ✅ Returns stats object with user info and counts

## Test 4: Role-Based Dashboard Routing

**Objective**: Verify users are routed to appropriate dashboards.

### Steps:
1. Sign in with different role users:
   - Admin/Owner user → should redirect to `/dashboard/admin`
   - Manager user → should redirect to `/dashboard/manager`  
   - Staff user → should redirect to `/dashboard/staff`

**Expected Result**: ✅ Each role sees their appropriate dashboard

## Test 5: Admin-Only API Access

**Objective**: Verify only admins can access privileged endpoints.

### Steps:
1. Sign in as a 'staff' user
2. In console, try to create a location:
\`\`\`javascript
fetch('/api/locations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Test Location',
    slug: 'test-location',
    address: '123 Test St'
  })
}).then(r => r.json()).then(console.log)
\`\`\`

**Expected Result**: ✅ Returns `{"error": "Insufficient permissions"}` with 403 status

3. Sign in as an 'admin' user and repeat the same request

**Expected Result**: ✅ Returns created location object with 201 status

## Test 6: Row Level Security (RLS)

**Objective**: Verify RLS policies prevent unauthorized data access.

### Steps:
1. Sign in as a regular 'staff' user
2. In Supabase dashboard, go to SQL Editor
3. Run this query as the authenticated user:
\`\`\`sql
SELECT * FROM user_profiles WHERE role = 'admin';
\`\`\`

**Expected Result**: ✅ Should only return the current user's profile, not admin profiles (unless current user is admin)

## Test 7: Current User Context Function

**Objective**: Verify the RPC function works correctly.

### Steps:
1. Sign in to the application
2. In Supabase SQL Editor, run:
\`\`\`sql
SELECT current_user_context();
\`\`\`

**Expected Result**: ✅ Returns JSON with user_id, role, current_location_id, view_all_locations, and locations array

## Test 8: Middleware Protection

**Objective**: Verify middleware protects dashboard routes.

### Steps:
1. Sign out of the application
2. Try to navigate directly to `/dashboard`

**Expected Result**: ✅ Redirected to `/login` page

3. Sign in and try to navigate to `/login`

**Expected Result**: ✅ Redirected to `/dashboard`

## Test 9: Service Role Client Restriction

**Objective**: Verify service role client is not used in runtime.

### Steps:
1. Search codebase for `createServiceRoleClient()` usage
2. Verify it's only used in:
   - Migration scripts
   - Seed scripts  
   - Admin-only backend tasks

**Expected Result**: ✅ No service role usage in API routes or components

## Test 10: Environment Validation

**Objective**: Verify proper error handling for missing environment variables.

### Steps:
1. Temporarily remove `NEXT_PUBLIC_SUPABASE_URL` from `.env.local`
2. Restart the development server
3. Try to access the application

**Expected Result**: ✅ Clear error message about missing environment variables

## Troubleshooting

### Common Issues:

1. **Migration fails**: Check if tables exist in your schema
2. **RLS blocks everything**: Verify user has proper role in user_profiles table
3. **Function not found**: Ensure migration was applied successfully
4. **Infinite redirects**: Check middleware configuration and user session

### Debug Commands:

\`\`\`sql
-- Check if RLS is enabled
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- Check user profiles
SELECT * FROM user_profiles WHERE email = 'your-email@example.com';

-- Test RPC function
SELECT current_user_context();
\`\`\`

## Success Criteria

All tests should pass with:
- ✅ Automatic profile creation on sign-up
- ✅ Proper authentication guards on all API routes
- ✅ Role-based access control working correctly
- ✅ RLS preventing unauthorized data access
- ✅ No service role usage in runtime code
- ✅ Clear error messages for configuration issues

If any test fails, check the console logs and Supabase dashboard for error details.
