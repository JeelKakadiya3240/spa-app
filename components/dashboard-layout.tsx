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
    loadUserData()

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        window.location.href = "/login"
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const loadUserData = async () => {
    try {
      const result = await getCurrentUserWithProfile()

      if (!result) {
        window.location.href = "/login"
        return
      }

      setUserContext(result)

      // Show location selector if needed
      if (result.needsLocationSelection) {
        setShowLocationSelector(true)
      }
    } catch (error) {
      setError("Failed to load user data")
    } finally {
      setLoading(false)
    }
  }

  const handleLocationSelected = (location: any) => {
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
      await supabase.auth.signOut()

      // Clear cookies
      document.cookie.split(";").forEach((c) => {
        const eqPos = c.indexOf("=")
        const name = eqPos > -1 ? c.substr(0, eqPos) : c
        document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;"
      })

      window.location.href = "/login"
    } catch (error) {
      window.location.href = "/login"
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (error || !userContext) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || "Failed to load user data"}</p>
          <button
            onClick={() => (window.location.href = "/login")}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Back to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="flex h-screen bg-gray-50">
        <Sidebar profile={userContext.profile} onLogout={handleLogout} currentPath={currentPath} />
        <main className="flex-1 overflow-y-auto md:ml-0">
          {/* Header with Location Switcher */}
          <div className="bg-white border-b border-gray-200 px-6 py-4 md:hidden lg:block">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="md:hidden h-8" /> {/* Spacer for mobile menu button */}
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {currentPath === "/dashboard" && "Dashboard"}
                    {currentPath === "/users" && "User Management"}
                    {currentPath === "/locations" && "Location Management"}
                    {currentPath === "/appointments" && "Appointments"}
                    {currentPath === "/clients" && "Client Management"}
                    {currentPath === "/treatments" && "Treatments"}
                    {currentPath === "/reports" && "Reports & Analytics"}
                    {currentPath === "/settings" && "Settings"}
                  </h2>
                  {userContext.currentLocation && (
                    <p className="text-sm text-gray-600 flex items-center space-x-1">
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
              </div>
              <div className="flex items-center space-x-4">
                <LocationSwitcher
                  currentLocation={userContext.currentLocation}
                  availableLocations={userContext.availableLocations}
                  userRole={userContext.profile.role}
                  onLocationChange={handleLocationChange}
                />
              </div>
            </div>
          </div>
          <div className="md:hidden h-16" /> {/* Spacer for mobile menu button */}
          {children}
        </main>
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
