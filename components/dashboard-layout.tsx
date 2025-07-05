"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Sidebar } from "@/components/sidebar"
import { LocationSelectorModal } from "@/components/location-selector-modal"
import { getCurrentUserWithProfile } from "@/lib/user"
import { supabase } from "@/lib/supabase"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [currentLocation, setCurrentLocation] = useState<any>(null)
  const [showLocationSelector, setShowLocationSelector] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadUserData()
  }, [])

  const loadUserData = async () => {
    try {
      const result = await getCurrentUserWithProfile()
      if (result.success && result.user) {
        setUser(result.user)
        setCurrentLocation(result.currentLocation)
      } else {
        router.push("/login")
      }
    } catch (error) {
      console.error("Error loading user data:", error)
      router.push("/login")
    } finally {
      setLoading(false)
    }
  }

  const handleLocationChange = () => {
    setShowLocationSelector(true)
  }

  const handleLocationSelected = (location: any) => {
    setCurrentLocation(location)
    setShowLocationSelector(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/login")
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar
        user={user}
        currentLocation={currentLocation}
        onLocationChange={handleLocationChange}
        onLogout={handleLogout}
      />

      {/* Main Content */}
      <div className="flex-1 lg:ml-80">
        <main className="h-full overflow-auto">
          <div className="p-4 pt-20 lg:pt-4">{children}</div>
        </main>
      </div>

      {/* Location Selector Modal */}
      {showLocationSelector && (
        <LocationSelectorModal
          isOpen={showLocationSelector}
          onClose={() => setShowLocationSelector(false)}
          onLocationSelected={handleLocationSelected}
          currentUserId={user?.id}
        />
      )}
    </div>
  )
}
