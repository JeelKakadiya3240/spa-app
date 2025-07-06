"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Globe } from "lucide-react"
import { Sidebar } from "./sidebar"
import { LocationSwitcher } from "./location-switcher"
import { supabase } from "@/lib/supabase"
import { getCurrentUserWithProfile } from "@/lib/user"

interface DashboardLayoutProps {
  children: React.ReactNode
  currentPath?: string
}

interface UserProfile {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
  location_id: string | null
  created_at: string
  updated_at: string
}

interface Location {
  id: string
  name: string
  city: string
  state: string
}

interface UserContext {
  user: any
  profile: UserProfile
  currentLocation: Location | null
  availableLocations: Location[]
}

export function DashboardLayout({ children, currentPath }: DashboardLayoutProps) {
  const [userContext, setUserContext] = useState<UserContext | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    let isMounted = true

    async function loadUserData() {
      try {
        console.log("DashboardLayout: Loading user data for path:", currentPath)

        const result = await getCurrentUserWithProfile()

        if (!isMounted) return

        if (!result?.success || !result.profile) {
          console.log("DashboardLayout: No user context found")
          setError("Authentication required")
          setLoading(false)
          return
        }

        console.log("DashboardLayout: User context loaded successfully", {
          role: result.profile.role,
          path: currentPath,
        })

        // Create user context with proper location setup
        const context: UserContext = {
          user: result.user,
          profile: result.profile,
          currentLocation: null,
          availableLocations: result.availableLocations || [],
        }

        // Set up current location based on role and profile
        if (result.profile.role === "admin" || result.profile.role === "office") {
          // Admin users default to "All Locations" view
          context.currentLocation = {
            id: "all",
            name: "All Locations",
            city: "System-wide",
            state: "",
          }
        } else {
          // Regular users: use their primary location or first available location
          if (result.profile.location_id && result.availableLocations) {
            const primaryLocation = result.availableLocations.find((loc) => loc.id === result.profile.location_id)
            if (primaryLocation) {
              context.currentLocation = primaryLocation
            } else if (result.availableLocations.length > 0) {
              context.currentLocation = result.availableLocations[0]
            }
          } else if (result.availableLocations && result.availableLocations.length > 0) {
            context.currentLocation = result.availableLocations[0]
          }
        }

        setUserContext(context)
        setLoading(false)
      } catch (error) {
        console.error("DashboardLayout: Error loading user data:", error)
        if (isMounted) {
          setError("Failed to load user data")
          setLoading(false)
        }
      }
    }

    loadUserData()

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("DashboardLayout: Auth state changed:", event, "for path:", currentPath)
      if (event === "SIGNED_OUT" && isMounted) {
        console.log("DashboardLayout: User signed out, redirecting to login")
        router.push("/login")
      }
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [currentPath, router])

  const handleLocationChange = (location: Location) => {
    console.log("DashboardLayout: Location changed:", location.name, "for path:", currentPath)
    if (userContext) {
      setUserContext({
        ...userContext,
        currentLocation: location,
      })
    }
  }

  const handleLogout = async () => {
    try {
      console.log("DashboardLayout: Logging out...")
      await supabase.auth.signOut()

      // Clear cookies
      if (typeof document !== "undefined") {
        document.cookie.split(";").forEach((c) => {
          const eqPos = c.indexOf("=")
          const name = eqPos > -1 ? c.substr(0, eqPos) : c
          document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;"
        })
      }

      router.push("/login")
    } catch (error) {
      console.error("DashboardLayout: Logout error:", error)
      router.push("/login")
    }
  }

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading dashboard...</span>
        </div>
      </div>
    )
  }

  // Show error state
  if (error || !userContext) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <p className="text-red-600">{error || "Authentication required"}</p>
          <p className="text-gray-600">Please refresh the page or contact support if the issue persists.</p>
          <button
            onClick={() => router.push("/login")}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    )
  }

  const getPageTitle = () => {
    if (currentPath === "/dashboard") return "Dashboard"
    if (currentPath === "/users") return "User Management"
    if (currentPath === "/locations") return "Location Management"
    if (currentPath === "/appointments") return "Appointments"
    if (currentPath === "/clients") return "Client Management"
    if (currentPath === "/first-visit") return "First Visit Form"
    if (currentPath === "/treatments") return "Treatments"
    if (currentPath === "/reports") return "Reports & Analytics"
    if (currentPath === "/settings") return "Settings"
    return "JSO Spa"
  }

  const getLocationDisplay = () => {
    if (!userContext.currentLocation) {
      return null
    }

    if (userContext.currentLocation.id === "all") {
      return (
        <>
          <Globe className="h-3 w-3" />
          <span>System-wide view across all locations</span>
        </>
      )
    }

    return (
      <>
        <span>Current Location: {userContext.currentLocation.name}</span>
        {userContext.currentLocation.city && <span> • {userContext.currentLocation.city}</span>}
      </>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar profile={userContext.profile} onLogout={handleLogout} />

      {/* Main Content */}
      <div className="flex-1 lg:ml-0">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-white px-4 sm:px-6">
          <div className="flex flex-1 items-center gap-4 lg:gap-6">
            {/* Mobile menu space - handled by sidebar now */}
            <div className="w-10 lg:hidden" />

            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-semibold md:text-xl truncate">{getPageTitle()}</h1>
              {userContext.currentLocation && (
                <p className="text-sm text-gray-600 flex items-center gap-1 truncate">{getLocationDisplay()}</p>
              )}
            </div>

            {/* Location switcher - show for all users */}
            <div className="hidden sm:block">
              <LocationSwitcher
                currentLocation={userContext.currentLocation}
                availableLocations={userContext.availableLocations}
                userRole={userContext.profile.role}
                onLocationChange={handleLocationChange}
              />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 lg:p-8">
          <div className="lg:pl-0 pl-0">
            {/* Add top padding on mobile to account for hamburger menu */}
            <div className="lg:pt-0 pt-16">{children}</div>
          </div>
        </main>
      </div>
    </div>
  )
}
