"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { Loader2, Globe } from "lucide-react"
import { Sidebar } from "./sidebar"
import { LocationSelectorModal } from "./location-selector-modal"
import { LocationSwitcher } from "./location-switcher"
import { supabase } from "@/lib/supabase"
import { getCurrentUserWithProfile } from "@/lib/user"
import type { UserWithLocationContext } from "@/lib/user"

interface DashboardLayoutProps {
  children: React.ReactNode
  currentPath?: string
}

export function DashboardLayout({ children, currentPath }: DashboardLayoutProps) {
  const [userContext, setUserContext] = useState<UserWithLocationContext | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showLocationSelector, setShowLocationSelector] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadUserData() {
      try {
        console.log("DashboardLayout: Loading user data...")
        const result = await getCurrentUserWithProfile()

        if (!isMounted) return

        if (!result) {
          console.log("DashboardLayout: No user context found")
          setError("Authentication required")
          setLoading(false)
          return
        }

        console.log("DashboardLayout: User context loaded successfully")
        setUserContext(result)

        // Show location selector if needed
        if (result.needsLocationSelection) {
          console.log("DashboardLayout: User needs location selection")
          setShowLocationSelector(true)
        }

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
      console.log("DashboardLayout: Auth state changed:", event)
      if (event === "SIGNED_OUT" && isMounted) {
        console.log("DashboardLayout: User signed out, redirecting to login")
        window.location.href = "/login"
      }
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  const handleLocationSelected = (location: any) => {
    console.log("DashboardLayout: Location selected:", location.name)
    if (userContext) {
      setUserContext({
        ...userContext,
        currentLocation: location,
        needsLocationSelection: false,
      })
    }
    setShowLocationSelector(false)
  }

  const handleLocationChange = (location: any) => {
    console.log("DashboardLayout: Location changed:", location.name)
    if (userContext) {
      setUserContext({
        ...userContext,
        currentLocation: location,
      })
    }
    // Refresh the page to reload data with new location context
    window.location.reload()
  }

  const handleLogout = async () => {
    try {
      console.log("DashboardLayout: Logging out...")
      await supabase.auth.signOut()

      // Clear cookies
      document.cookie.split(";").forEach((c) => {
        const eqPos = c.indexOf("=")
        const name = eqPos > -1 ? c.substr(0, eqPos) : c
        document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;"
      })

      window.location.href = "/login"
    } catch (error) {
      console.error("DashboardLayout: Logout error:", error)
      window.location.href = "/login"
    }
  }

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading...</span>
        </div>
      </div>
    )
  }

  // Show error state but don't redirect - let middleware handle it
  if (error || !userContext) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <p className="text-red-600">{error || "Authentication required"}</p>
          <p className="text-gray-600">Please refresh the page or contact support if the issue persists.</p>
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

  return (
    <>
      <div className="min-h-screen bg-gray-50">
        <Sidebar profile={userContext.profile} onLogout={handleLogout} />

        {/* Main Content */}
        <div className="lg:pl-80">
          {/* Header */}
          <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-white px-4 sm:px-6">
            <div className="flex flex-1 items-center gap-4 lg:gap-6">
              {/* Mobile menu button space */}
              <div className="w-10 lg:hidden" />

              <div className="flex-1">
                <h1 className="text-lg font-semibold md:text-xl">{getPageTitle()}</h1>
                {userContext.currentLocation && (
                  <p className="text-sm text-gray-600 flex items-center gap-1">
                    {userContext.currentLocation.isAllLocations ? (
                      <>
                        <Globe className="h-3 w-3" />
                        <span>System-wide view across all locations</span>
                      </>
                    ) : (
                      <>
                        <span>Current Location: {userContext.currentLocation.name}</span>
                        {userContext.currentLocation.city && <span> • {userContext.currentLocation.city}</span>}
                      </>
                    )}
                  </p>
                )}
              </div>

              <LocationSwitcher
                currentLocation={userContext.currentLocation}
                availableLocations={userContext.availableLocations}
                userRole={userContext.profile.role}
                onLocationChange={handleLocationChange}
              />
            </div>
          </header>

          {/* Page Content */}
          <main className="p-4 lg:p-8">{children}</main>
        </div>
      </div>

      {/* Location Selector Modal */}
      <LocationSelectorModal
        open={showLocationSelector}
        locations={userContext.availableLocations}
        onLocationSelected={handleLocationSelected}
      />
    </>
  )
}
