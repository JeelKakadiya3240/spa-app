"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Eye, EyeOff, MapPin } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { getCurrentUserWithProfile } from "@/lib/user"

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)

  useEffect(() => {
    let isMounted = true
    let redirectTimeout: NodeJS.Timeout

    async function checkSession() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession()

        if (sessionError) {
          console.error("Session error:", sessionError)
          if (isMounted) {
            setIsCheckingAuth(false)
          }
          return
        }

        if (session?.user && isMounted) {
          console.log("Existing session found, checking user profile...")

          try {
            const result = await getCurrentUserWithProfile()

            if (!result?.success && isMounted) {
              console.log("No user profile found, clearing session")
              await supabase.auth.signOut()
              setError("No profile found. Please contact your administrator.")
              setIsCheckingAuth(false)
              return
            }

            if (result?.success && isMounted) {
              console.log("User profile found, redirecting to dashboard...")
              redirectTimeout = setTimeout(() => {
                if (isMounted) {
                  window.location.href = "/dashboard"
                }
              }, 100)
            }
          } catch (profileError) {
            console.error("Profile check error:", profileError)
            if (isMounted) {
              await supabase.auth.signOut()
              setError("Authentication error. Please try logging in again.")
              setIsCheckingAuth(false)
            }
          }
        } else if (isMounted) {
          console.log("No session found, showing login form")
          setIsCheckingAuth(false)
        }
      } catch (error) {
        console.error("Auth check error:", error)
        if (isMounted) {
          setIsCheckingAuth(false)
        }
      }
    }

    checkSession()

    return () => {
      isMounted = false
      if (redirectTimeout) {
        clearTimeout(redirectTimeout)
      }
    }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      console.log("🔍 [DEBUG] Starting login process for:", email.trim())

      // First, try to sign in directly - let Supabase handle the validation
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      })

      console.log("📡 [DEBUG] Auth response:", { user: data.user?.id, error: authError })

      if (authError) {
        console.error("❌ [DEBUG] Auth error:", authError)

        // Provide more specific error messages
        if (authError.message.includes("Invalid login credentials")) {
          // Now check if user exists in profiles to give better error message
          try {
            const { data: existingUser, error: userCheckError } = await supabase
              .from("user_profiles")
              .select("id, email, is_active")
              .eq("email", email.trim())
              .maybeSingle()

            if (userCheckError) {
              console.error("❌ [DEBUG] Error checking user profile:", userCheckError)
              setError("Invalid email or password. Please check your credentials and try again.")
            } else if (!existingUser) {
              console.error("❌ [DEBUG] User not found in profiles:", email.trim())
              setError("No account found with this email address. Please contact your administrator.")
            } else if (!existingUser.is_active) {
              console.error("❌ [DEBUG] User account is deactivated:", email.trim())
              setError("Your account has been deactivated. Please contact your administrator.")
            } else {
              console.error("❌ [DEBUG] User exists but auth failed - likely wrong password")
              setError("Invalid password. Please check your password and try again.")
            }
          } catch (profileCheckError) {
            console.error("❌ [DEBUG] Error during profile check:", profileCheckError)
            setError("Invalid email or password. Please check your credentials and try again.")
          }
        } else if (authError.message.includes("Email not confirmed")) {
          setError("Please check your email and click the confirmation link before signing in.")
        } else if (authError.message.includes("Too many requests")) {
          setError("Too many login attempts. Please wait a moment and try again.")
        } else {
          setError(`Login failed: ${authError.message}`)
        }
        return
      }

      if (!data.user) {
        setError("Login failed - no user returned")
        return
      }

      console.log("✅ [DEBUG] Login successful, checking profile...")

      // Wait a moment for the session to be established
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Get user context
      const result = await getCurrentUserWithProfile()

      if (!result?.success) {
        console.error("❌ [DEBUG] No profile found after login")
        setError(`No profile found for ${email}. Please contact your administrator.`)
        await supabase.auth.signOut()
        return
      }

      console.log("✅ [DEBUG] Profile found:", result.profile?.role)

      // Always redirect to dashboard
      console.log("🔄 [DEBUG] Redirecting to dashboard...")
      setTimeout(() => {
        window.location.href = "/dashboard"
      }, 500)
    } catch (err) {
      console.error("❌ [DEBUG] Login error:", err)
      setError("Connection error. Please check your internet connection and try again.")
    } finally {
      setIsLoading(false)
    }
  }

  // Function to create a test user (for development only)
  async function createTestUser() {
    try {
      setIsLoading(true)
      setError(null)

      console.log("🔧 [DEBUG] Creating test user...")

      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "admin@jsospa.com",
          password: "admin123",
          full_name: "Test Admin",
          role: "admin",
        }),
      })

      const result = await response.json()

      if (response.ok) {
        console.log("✅ [DEBUG] Test user created successfully")
        setError("Test user created! You can now login with admin@jsospa.com / admin123")
      } else {
        console.error("❌ [DEBUG] Test user creation failed:", result.error)
        if (result.error.includes("User already registered")) {
          setError("Test user already exists! You can login with admin@jsospa.com / admin123")
        } else {
          setError(`Failed to create test user: ${result.error}`)
        }
      }
    } catch (error) {
      console.error("❌ [DEBUG] Error creating test user:", error)
      setError("Error creating test user. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">JSO</span>
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-center">Welcome Back</CardTitle>
          <CardDescription className="text-center">Sign in to your JSO Spa account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {error && (
              <Alert variant={error.includes("created") ? "default" : "destructive"}>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          {/* Development helper */}
          <div className="mt-4 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              className="w-full bg-transparent"
              onClick={createTestUser}
              disabled={isLoading}
            >
              Create Test User (Dev Only)
            </Button>
          </div>

          {/* Location Access Info */}
          <div className="mt-6 p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center space-x-2 text-blue-700">
              <MapPin className="h-4 w-4" />
              <span className="text-sm font-medium">Location Access</span>
            </div>
            <p className="text-xs text-blue-600 mt-1">
              Use the location switcher in the header to change your working location after login.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
