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
import { LocationSelectorModal } from "@/components/location-selector-modal"

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [showLocationSelector, setShowLocationSelector] = useState(false)
  const [userContext, setUserContext] = useState<any>(null)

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

            if (!result && isMounted) {
              console.log("No user profile found, clearing session")
              await supabase.auth.signOut()
              setError("No profile found. Please contact your administrator.")
              setIsCheckingAuth(false)
              return
            }

            if (result && isMounted) {
              if (result.needsLocationSelection) {
                console.log("User needs location selection")
                setUserContext(result)
                setShowLocationSelector(true)
                setIsCheckingAuth(false)
              } else {
                console.log("Redirecting to dashboard...")
                // Use window.location to ensure clean redirect
                redirectTimeout = setTimeout(() => {
                  if (isMounted) {
                    window.location.href = "/dashboard"
                  }
                }, 100)
              }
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
      // Clear any existing session first
      await supabase.auth.signOut()

      // Small delay to ensure clean state
      await new Promise((resolve) => setTimeout(resolve, 300))

      console.log("Attempting login for:", email.trim())

      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      })

      if (authError) {
        console.error("Auth error:", authError)
        setError(authError.message)
        return
      }

      if (!data.user) {
        setError("Login failed - no user returned")
        return
      }

      console.log("Login successful, checking profile...")

      // Wait for the session to be established
      await new Promise((resolve) => setTimeout(resolve, 500))

      // Get user context to check location requirements
      const result = await getCurrentUserWithProfile()

      if (!result) {
        console.error("No profile found after login")
        setError(`No profile found for ${email}. Please contact your administrator.`)
        await supabase.auth.signOut()
        return
      }

      console.log("Profile found:", result.profile.role, "Needs location selection:", result.needsLocationSelection)

      // Check if user needs location selection
      if (result.needsLocationSelection) {
        setUserContext(result)
        setShowLocationSelector(true)
      } else {
        console.log("Redirecting to dashboard...")
        // Use window.location for clean redirect
        setTimeout(() => {
          window.location.href = "/dashboard"
        }, 200)
      }
    } catch (err) {
      console.error("Login error:", err)
      setError("Connection error. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleLocationSelected = async (location: any) => {
    console.log("Location selected:", location.name)
    setShowLocationSelector(false)

    // Use window.location for clean redirect
    setTimeout(() => {
      window.location.href = "/dashboard"
    }, 200)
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
    <>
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
                <Alert variant="destructive">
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

            {/* Location Selection Info */}
            <div className="mt-6 p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center space-x-2 text-blue-700">
                <MapPin className="h-4 w-4" />
                <span className="text-sm font-medium">Multi-Location Access</span>
              </div>
              <p className="text-xs text-blue-600 mt-1">
                If you have access to multiple locations, you'll be asked to select your working location after login.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Location Selector Modal */}
      {userContext && (
        <LocationSelectorModal
          open={showLocationSelector}
          locations={userContext.availableLocations}
          onLocationSelected={handleLocationSelected}
        />
      )}
    </>
  )
}
