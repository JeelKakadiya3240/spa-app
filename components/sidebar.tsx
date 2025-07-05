"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Calendar, Users, MapPin, Settings, BarChart3, Stethoscope, UserPlus, Menu, Home, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { getCurrentUserWithProfile, type UserWithLocationContext } from "@/lib/user"
import { supabase } from "@/lib/supabase"

interface SidebarProps {
  className?: string
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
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

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()

      // Clear cookies
      document.cookie.split(";").forEach((c) => {
        const eqPos = c.indexOf("=")
        const name = eqPos > -1 ? c.substr(0, eqPos) : c
        document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;"
      })

      router.push("/login")
    } catch (error) {
      console.error("Error logging out:", error)
      router.push("/login")
    }
  }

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
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center gap-3 p-6 border-b border-gray-100">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white font-bold text-sm flex-shrink-0">
          JSO
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold text-gray-900 truncate">JSO Spa</h1>
        </div>
      </div>

      {/* Profile Section */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-start gap-3">
          <Avatar className="h-12 w-12 flex-shrink-0">
            <AvatarFallback className="bg-gray-100 text-gray-600 font-medium">
              {profile.first_name?.[0]}
              {profile.last_name?.[0]}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-col gap-2">
              <h3 className="font-medium text-gray-900 truncate">
                {profile.first_name} {profile.last_name}
              </h3>
              <div className="flex flex-col gap-1">
                <Badge variant="secondary" className="w-fit text-xs">
                  {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
                </Badge>
                {(profile.role === "aesthetician" || profile.role === "consultant") && (
                  <Badge variant="outline" className="w-fit text-xs flex items-center gap-1">
                    <MapPin className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">Location Staff</span>
                  </Badge>
                )}
              </div>
              {currentLocation && (
                <div className="text-xs text-gray-500">
                  <span className="font-medium">Location:</span>{" "}
                  {currentLocation.isAllLocations ? "All Locations" : currentLocation.name}
                </div>
              )}
            </div>
          </div>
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
                flex items-center justify-between px-3 py-3 rounded-lg text-sm font-medium transition-colors min-h-[44px]
                ${
                  isActive
                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                    : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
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

      {/* Access Level Info - Hidden on mobile to save space */}
      <div className="hidden lg:block p-4 border-t border-gray-100">
        <div className="space-y-2">
          <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide">Access Level</h4>
          <div className="space-y-1">
            {profile.role === "admin" && (
              <>
                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <div className="w-1 h-1 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
                  <span className="leading-relaxed">Full system administration</span>
                </div>
                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <div className="w-1 h-1 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
                  <span className="leading-relaxed">User and location management</span>
                </div>
                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <div className="w-1 h-1 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
                  <span className="leading-relaxed">All reports and analytics</span>
                </div>
              </>
            )}
            {profile.role === "office" && (
              <>
                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <div className="w-1 h-1 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
                  <span className="leading-relaxed">Multi-location oversight</span>
                </div>
                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <div className="w-1 h-1 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
                  <span className="leading-relaxed">Staff management</span>
                </div>
                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <div className="w-1 h-1 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
                  <span className="leading-relaxed">Advanced reporting</span>
                </div>
              </>
            )}
            {(profile.role === "aesthetician" || profile.role === "consultant") && (
              <>
                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <div className="w-1 h-1 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
                  <span className="leading-relaxed">Client consultation and first visit forms</span>
                </div>
                <div className="flex items-start gap-2 text-xs text-gray-600">
                  <div className="w-1 h-1 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
                  <span className="leading-relaxed">Location-specific access</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Logout Button */}
      <div className="p-4 border-t border-gray-100">
        <Button
          variant="ghost"
          onClick={() => {
            handleLogout()
            setMobileOpen(false)
          }}
          className="w-full justify-start gap-3 text-gray-700 hover:text-gray-900 hover:bg-gray-50 min-h-[44px]"
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          Sign Out
        </Button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile Menu Button - Fixed position */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 bg-white shadow-md border-gray-200"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-0">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Sidebar */}
      <div className={`hidden lg:flex w-80 bg-white border-r border-gray-200 ${className}`}>
        <SidebarContent />
      </div>
    </>
  )
}
