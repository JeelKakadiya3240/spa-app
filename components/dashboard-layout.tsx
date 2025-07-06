"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Globe } from "lucide-react"
import { Sidebar } from "./sidebar"
import { LocationSelectorModal } from "./location-selector-modal"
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
  first_name: string
  last_name: string
  full_name: string
  role: string
  is_active: boolean
  current_location_id: string | null
  view_all_locations: boolean
  location_ids: string[]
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
  needsLocationSelection: boolean
}

export function DashboardLayout({ children, currentPath }: DashboardLayoutProps) {
  const [userContext, setUserContext] = useState<UserContext | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showLocationSelector, setShowLocationSelector] = useState(false)
  const router = useRouter()

  useEffect(() => {
    let isMounted = true

    async function loadUserData() {
      try {
        console.log("DashboardLayout: Loading user data for path:", currentPath)

        const result = await getCurrentUserWithProfile()

        if (!isMounted) return

        if (!result || !result.profile) {
          console.log("DashboardLayout: No user context found")
          setError("Authentication required")
          setLoading(false)
          return
        }

        console.log("DashboardLayout: User context loaded successfully", {
          role: result.profile.role,
          path: currentPath,
        })

        // Create a simplified user context
        const context: UserContext = {
          user: result.user,
          profile: result.profile,
          currentLocation: null,
          availableLocations: [],
          needsLocationSelection: false,
        }

        // Set up locations based on role
        if (result.profile.role === "admin" || result.profile.role === "office") {
          // Admin users get all locations access
          context.currentLocation = {
            id: "all",
            name: "All Locations",
            city: "System-wide",
            state: "",
          }
          context.availableLocations = [context.currentLocation]
        } else {
          // Regular users - for now just set a default
          context.currentLocation = {
            id: "default",
            name: "Default Location",
            city: "Main",
            state: "Office",
          }
          context.availableLocations = [context.currentLocation]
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

  const handleLocationSelected = (location: Location) => {
    console.log("DashboardLayout: Location selected:", location.name, "for path:", currentPath)
    if (userContext) {
      setUserContext({
        ...userContext,
        currentLocation: location,
        needsLocationSelection: false,
      })
    }
    setShowLocationSelector(false)
  }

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

  // Show error state but don't redirect automatically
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
    <>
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
                {!userContext.currentLocation && currentPath === "/first-visit" && (
                  <p className="text-sm text-amber-600 truncate">
                    First visit forms require location-specific staff access
                  </p>
                )}
              </div>

              {/* Only show location switcher for admin/office users */}
              {(userContext.profile.role === "admin" || userContext.profile.role === "office") && (
                <div className="hidden sm:block">
                  <LocationSwitcher
                    currentLocation={userContext.currentLocation}
                    availableLocations={userContext.availableLocations}
                    userRole={userContext.profile.role}
                    onLocationChange={handleLocationChange}
                  />
                </div>
              )}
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

      {/* Location Selector Modal - Only show for admin/office users who need location selection */}
      {showLocationSelector &&
        userContext.needsLocationSelection &&
        (userContext.profile.role === "admin" || userContext.profile.role === "office") && (
          <LocationSelectorModal
            open={showLocationSelector}
            locations={userContext.availableLocations}
            onLocationSelected={handleLocationSelected}
          />
        )}
    </>
  )
}
