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
    async function checkSession() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (session?.user) {
          // Check if user needs location selection
          const result = await getCurrentUserWithProfile()
          if (result?.needsLocationSelection) {
            setUserContext(result)
            setShowLocationSelector(true)
          } else {
            window.location.href = "/dashboard"
          }
          return
        }
      } catch (error) {
        // Continue to login form
      } finally {
        setIsCheckingAuth(false)
      }
    }
    checkSession()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      await supabase.auth.signOut()

      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      })

      if (authError || !data.user) {
        setError(authError?.message || "Login failed")
        return
      }

      // Get user context to check location requirements
      const result = await getCurrentUserWithProfile()

      if (!result) {
        setError(`No profile found for ${email}. Please contact your administrator.`)
        return
      }

      // Check if user needs location selection
      if (result.needsLocationSelection) {
        setUserContext(result)
        setShowLocationSelector(true)
      } else {
        window.location.href = "/dashboard"
      }
    } catch (err) {
      setError("Connection error. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleLocationSelected = (location: any) => {
    setShowLocationSelector(false)
    window.location.href = "/dashboard"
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
