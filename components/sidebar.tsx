"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Calendar, Users, MapPin, Settings, BarChart3, Stethoscope, UserPlus, Menu, Home } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { getCurrentUserWithProfile, type UserWithLocationContext } from "@/lib/user"

interface SidebarProps {
  className?: string
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname()
  const [userContext, setUserContext] = useState<UserWithLocationContext | null>(null)
  const [loading, setLoading] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    async function loadUserContext() {
      try {
        const context = await getCurrentUserWithProfile()
        setUserContext(context)
      } catch (error) {
        console.error("Error loading user context:", error)
      } finally {
        setLoading(false)
      }
    }

    loadUserContext()
  }, [])

  if (loading) {
    return (
      <div className="w-80 bg-white border-r border-gray-200 p-4">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-8 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!userContext) {
    return null
  }

  const { profile, currentLocation } = userContext

  const navigationItems = [
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: Home,
      roles: ["admin", "office", "aesthetician", "consultant"],
    },
    {
      name: "Appointments",
      href: "/appointments",
      icon: Calendar,
      roles: ["admin", "office", "aesthetician", "consultant"],
    },
    {
      name: "Clients",
      href: "/clients",
      icon: Users,
      roles: ["admin", "office", "aesthetician", "consultant"],
    },
    {
      name: "Treatments",
      href: "/treatments",
      icon: Stethoscope,
      roles: ["admin", "office", "aesthetician", "consultant"],
    },
    {
      name: "First Visit",
      href: "/first-visit",
      icon: UserPlus,
      roles: ["aesthetician", "consultant"],
      badge: "Staff Only",
    },
    {
      name: "Reports",
      href: "/reports",
      icon: BarChart3,
      roles: ["admin", "office"],
    },
    {
      name: "Users",
      href: "/users",
      icon: Users,
      roles: ["admin"],
    },
    {
      name: "Locations",
      href: "/locations",
      icon: MapPin,
      roles: ["admin"],
    },
    {
      name: "Settings",
      href: "/settings",
      icon: Settings,
      roles: ["admin", "office", "aesthetician", "consultant"],
    },
  ]

  const filteredItems = navigationItems.filter((item) => item.roles.includes(profile.role))

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Profile Section */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex flex-col space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 truncate">
              {profile.first_name} {profile.last_name}
            </h2>
            <Badge variant="secondary" className="text-xs">
              {profile.role}
            </Badge>
          </div>
          <p className="text-sm text-gray-600 truncate">{profile.email}</p>
          {currentLocation && (
            <div className="text-xs text-gray-500">
              <span className="font-medium">Location:</span>{" "}
              {currentLocation.isAllLocations ? "All Locations" : currentLocation.name}
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {filteredItems.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`
                flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors
                ${
                  isActive
                    ? "bg-blue-100 text-blue-700 border border-blue-200"
                    : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                }
              `}
            >
              <div className="flex items-center space-x-3 min-w-0">
                <Icon className="h-5 w-5 flex-shrink-0" />
                <span className="truncate">{item.name}</span>
              </div>
              {item.badge && (
                <Badge variant="outline" className="text-xs ml-2 flex-shrink-0">
                  {item.badge}
                </Badge>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Access Level Info - Hidden on mobile */}
      <div className="hidden md:block p-4 border-t border-gray-200">
        <div className="text-xs text-gray-500">
          <div className="font-medium mb-1">Access Level</div>
          <div className="capitalize">{profile.role} User</div>
          {(profile.role === "aesthetician" || profile.role === "consultant") && (
            <div className="mt-1 text-orange-600">Location Staff Only</div>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile Menu Button - Fixed position */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="h-10 w-10 bg-white shadow-md border-gray-300">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Open menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-0">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Sidebar */}
      <div className={`hidden md:flex w-80 bg-white border-r border-gray-200 ${className}`}>
        <SidebarContent />
      </div>
    </>
  )
}
