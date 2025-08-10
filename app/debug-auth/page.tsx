import { cookies } from "next/headers"
import { createServerClient } from "@supabase/ssr"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export const dynamic = "force-dynamic"

export default async function DebugAuthPage() {
  const cookieStore = await cookies()
  const allCookies = cookieStore.getAll()
  const supabaseCookies = allCookies.filter((c) => c.name.startsWith("sb-"))

  // Test 1: Dashboard layout method
  const dashboardSupabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // Ignore Server Component setAll errors
          }
        },
      },
    },
  )

  let dashboardResult
  try {
    const { data, error } = await dashboardSupabase.auth.getUser()
    dashboardResult = {
      success: !error && !!data?.user,
      user: data?.user,
      error: error?.message,
    }
  } catch (err) {
    dashboardResult = {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    }
  }

  // Test 2: Session API simulation
  let sessionApiResult
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace("supabase.co", "vercel.app") || "http://localhost:3000"}/api/auth/session`,
      {
        headers: {
          cookie: allCookies.map((c) => `${c.name}=${c.value}`).join("; "),
        },
      },
    )
    sessionApiResult = await response.json()
  } catch (err) {
    sessionApiResult = {
      success: false,
      error: err instanceof Error ? err.message : "Failed to call session API",
    }
  }

  // Test 3: Environment check
  const envCheck = {
    NEXT_PUBLIC_SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Authentication Debug</h1>
        <p className="text-muted-foreground">Detailed authentication state analysis</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Cookie Information */}
        <Card>
          <CardHeader>
            <CardTitle>Cookie Information</CardTitle>
            <CardDescription>All cookies available to server components</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="font-medium">Total Cookies:</span>
                <Badge variant="outline">{allCookies.length}</Badge>
              </div>
              <div className="flex items-center gap-2 mb-4">
                <span className="font-medium">Supabase Cookies:</span>
                <Badge variant={supabaseCookies.length > 0 ? "default" : "destructive"}>{supabaseCookies.length}</Badge>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Supabase Cookies:</h4>
              {supabaseCookies.length > 0 ? (
                <div className="space-y-1">
                  {supabaseCookies.map((cookie) => (
                    <div key={cookie.name} className="text-sm bg-muted p-2 rounded">
                      <div className="font-mono">{cookie.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{cookie.value.substring(0, 50)}...</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground bg-destructive/10 p-2 rounded">
                  No Supabase cookies found
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Environment Check */}
        <Card>
          <CardHeader>
            <CardTitle>Environment Variables</CardTitle>
            <CardDescription>Required environment variables status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(envCheck).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between">
                <span className="font-mono text-sm">{key}</span>
                <Badge variant={value ? "default" : "destructive"}>{value ? "Set" : "Missing"}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Dashboard Layout Method */}
        <Card>
          <CardHeader>
            <CardTitle>Dashboard Layout Method</CardTitle>
            <CardDescription>How the dashboard layout checks authentication</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="font-medium">Status:</span>
              <Badge variant={dashboardResult.success ? "default" : "destructive"}>
                {dashboardResult.success ? "Success" : "Failed"}
              </Badge>
            </div>

            {dashboardResult.user && (
              <div className="space-y-2">
                <h4 className="font-medium">User Info:</h4>
                <div className="text-sm bg-muted p-3 rounded font-mono">
                  <div>ID: {dashboardResult.user.id}</div>
                  <div>Email: {dashboardResult.user.email}</div>
                </div>
              </div>
            )}

            {dashboardResult.error && (
              <div className="space-y-2">
                <h4 className="font-medium">Error:</h4>
                <div className="text-sm bg-destructive/10 p-3 rounded text-destructive">{dashboardResult.error}</div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Session API Method */}
        <Card>
          <CardHeader>
            <CardTitle>Session API Method</CardTitle>
            <CardDescription>How the /api/auth/session endpoint works</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="font-medium">Status:</span>
              <Badge variant={sessionApiResult.success ? "default" : "destructive"}>
                {sessionApiResult.success ? "Success" : "Failed"}
              </Badge>
            </div>

            {sessionApiResult.user && (
              <div className="space-y-2">
                <h4 className="font-medium">User Info:</h4>
                <div className="text-sm bg-muted p-3 rounded font-mono">
                  <div>ID: {sessionApiResult.user.id}</div>
                  <div>Email: {sessionApiResult.user.email}</div>
                  <div>Role: {sessionApiResult.user.role}</div>
                </div>
              </div>
            )}

            {sessionApiResult.error && (
              <div className="space-y-2">
                <h4 className="font-medium">Error:</h4>
                <div className="text-sm bg-destructive/10 p-3 rounded text-destructive">{sessionApiResult.error}</div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Summary & Diagnosis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {supabaseCookies.length === 0 && (
              <div className="bg-destructive/10 p-4 rounded border border-destructive/20">
                <h4 className="font-medium text-destructive mb-2">🚨 No Supabase Cookies Found</h4>
                <p className="text-sm">The server cannot see any Supabase authentication cookies. This means either:</p>
                <ul className="text-sm mt-2 space-y-1 ml-4">
                  <li>• Login is not setting cookies properly</li>
                  <li>• Cookies are being set for a different domain</li>
                  <li>• Cookies are being cleared by middleware or other code</li>
                </ul>
              </div>
            )}

            {supabaseCookies.length > 0 && !dashboardResult.success && sessionApiResult.success && (
              <div className="bg-yellow-50 p-4 rounded border border-yellow-200">
                <h4 className="font-medium text-yellow-800 mb-2">⚠️ Cookie Access Mismatch</h4>
                <p className="text-sm text-yellow-700">
                  Cookies exist and the session API works, but the dashboard layout method fails. This suggests a
                  difference in how cookies are being accessed between Route Handlers and Server Components.
                </p>
              </div>
            )}

            {dashboardResult.success && sessionApiResult.success && (
              <div className="bg-green-50 p-4 rounded border border-green-200">
                <h4 className="font-medium text-green-800 mb-2">✅ Authentication Working</h4>
                <p className="text-sm text-green-700">
                  Both methods can successfully authenticate the user. The redirect issue may be elsewhere.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
