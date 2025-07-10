"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import { createClient } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Badge } from "@/components/ui/badge"
import {
  LayoutDashboard,
  Users,
  Calendar,
  Settings,
  LogOut,
  Menu,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  UserCheck,
  Building2,
  BarChart3,
  Shield,
  MessageSquare,
} from "lucide-react"
import { LocationSwitcher } from "./location-switcher"
import { cn } from "@/lib/utils"

interface User {
  id: string
  email: string
  full_name: string
  role: string
  view_all_locations?: boolean
}

interface Location {
  id: string
  name: string
  city: string
  state: string
  slug: string
  is_active: boolean
}

interface DashboardLayoutProps {
  children: React.ReactNode
}

const roleConfig = {
  admin: {
    label: "Administrator",
    icon: Shield,
    color: "text-red-600",
    bgColor: "bg-red-50",
  },
  office: {
    label: "Office Staff",
    icon: Users,
    color: "text-blue-600",
    bgColor: "bg-blue-50",
  },
  aesthetician: {
    label: "Aesthetician",
    icon: Stethoscope,
    color: "text-green-600",
    bgColor: "bg-green-50",
  },
  consultant: {
    label: "Consultant",
    icon: MessageSquare,
    color: "text-purple-600",
    bgColor: "bg-purple-50",
  },
}

const navigationItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
  {
    title: "Appointments",
    href: "/appointments",
    icon: Calendar,
    roles: ["admin", "office", "aesthetician"],
  },
  {
    title: "Clients",
    href: "/clients",
    icon: UserCheck,
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
  {
    title: "Treatments",
    href: "/treatments",
    icon: Stethoscope,
    roles: ["admin", "office", "aesthetician"],
  },
  {
    title: "Locations",
    href: "/locations",
    icon: Building2,
    roles: ["admin"],
  },
  {
    title: "Users",
    href: "/users",
    icon: Users,
    roles: ["admin"],
  },
  {
    title: "Reports",
    href: "/reports",
    icon: BarChart3,
    roles: ["admin", "office"],
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
    roles: ["admin", "office"],
  },
]

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [user, setUser] = useState<User | null>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [currentLocationId, setCurrentLocationId] = useState<string>("")
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    fetchUserData()
    fetchLocations()
  }, [])

  const fetchUserData = async () => {
    try {
      const supabase = createClient()
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser()

      if (!authUser) {
        router.push("/login")
        return
      }

      const { data: profile } = await supabase.from("user_profiles").select("*").eq("id", authUser.id).single()

      if (profile) {
        setUser(profile)
      }
    } catch (error) {
      console.error("Error fetching user data:", error)
      router.push("/login")
    } finally {
      setLoading(false)
    }
  }

  const fetchLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      if (response.ok) {
        const data = await response.json()
        const activeLocations = data.filter((loc: Location) => loc.is_active)
        setLocations(activeLocations)

        // Set first location as default if none selected
        if (activeLocations.length > 0 && !currentLocationId) {
          setCurrentLocationId(activeLocations[0].id)
        }
      }
    } catch (error) {
      console.error("Error fetching locations:", error)
    }
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/login")
  }

  const handleLocationChange = (locationId: string) => {
    setCurrentLocationId(locationId)
    // You might want to store this in localStorage or context
    localStorage.setItem("currentLocationId", locationId)
  }

  const filteredNavigation = navigationItems.filter((item) => (user ? item.roles.includes(user.role) : false))

  const currentRoleConfig = user?.role ? roleConfig[user.role as keyof typeof roleConfig] : null

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex flex-col h-full">
      {/* Logo/Brand */}
      <div
        className={cn(
          "flex items-center px-4 py-6 border-b",
          sidebarCollapsed && !isMobile ? "justify-center px-2" : "",
        )}
      >
        {sidebarCollapsed && !isMobile ? (
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">J</span>
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">J</span>
            </div>
            <span className="font-semibold text-lg">JSO Spa</span>
          </div>
        )}
      </div>

      {/* Location Switcher */}
      {!sidebarCollapsed && !isMobile && user.role !== "admin" && locations.length > 0 && (
        <div className="px-4 py-4 border-b">
          <LocationSwitcher
            locations={locations}
            currentLocationId={currentLocationId}
            onLocationChange={handleLocationChange}
          />
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1">
        {filteredNavigation.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href

          const navItem = (
            <Button
              key={item.href}
              variant={isActive ? "secondary" : "ghost"}
              className={cn(
                "w-full justify-start",
                sidebarCollapsed && !isMobile ? "px-2" : "px-3",
                isActive ? "bg-secondary" : "",
              )}
              onClick={() => {
                router.push(item.href)
                if (isMobile) setMobileMenuOpen(false)
              }}
            >
              <Icon className={cn("h-4 w-4", sidebarCollapsed && !isMobile ? "" : "mr-2")} />
              {(!sidebarCollapsed || isMobile) && <span className="truncate">{item.title}</span>}
            </Button>
          )

          // Wrap with tooltip for collapsed sidebar
          if (sidebarCollapsed && !isMobile) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>{navItem}</TooltipTrigger>
                <TooltipContent side="right">
                  <p>{item.title}</p>
                </TooltipContent>
              </Tooltip>
            )
          }

          return navItem
        })}
      </nav>

      {/* User Profile */}
      <div className="border-t p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className={cn("w-full", sidebarCollapsed && !isMobile ? "px-2" : "justify-start px-3")}
            >
              <div className="flex items-center space-x-2">
                <Avatar className="h-6 w-6">
                  <AvatarImage src="/placeholder.svg" />
                  <AvatarFallback className="text-xs">
                    {user.full_name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                {(!sidebarCollapsed || isMobile) && (
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium truncate">{user.full_name}</p>
                    {currentRoleConfig && (
                      <Badge variant="outline" className="text-xs">
                        {currentRoleConfig.label}
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div>
                <p className="font-medium">{user.full_name}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/settings")}>
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )

  return (
    <TooltipProvider>
      <div className="flex h-screen bg-background">
        {/* Desktop Sidebar */}
        <div
          className={cn(
            "hidden md:flex flex-col border-r bg-card transition-all duration-300",
            sidebarCollapsed ? "w-16" : "w-64",
          )}
        >
          <SidebarContent />

          {/* Collapse Toggle */}
          <Button
            variant="ghost"
            size="sm"
            className="absolute -right-3 top-6 z-10 h-6 w-6 rounded-full border bg-background shadow-md"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          >
            {sidebarCollapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
          </Button>
        </div>

        {/* Mobile Sidebar */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="left" className="p-0 w-64">
            <SidebarContent isMobile />
          </SheetContent>
        </Sheet>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="border-b bg-card px-4 py-3 md:px-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                {/* Mobile Menu Button */}
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="sm" className="md:hidden">
                      <Menu className="h-5 w-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="p-0 w-64">
                    <SidebarContent isMobile />
                  </SheetContent>
                </Sheet>

                {/* Page Title */}
                <div>
                  <h1 className="text-xl font-semibold">
                    {filteredNavigation.find((item) => item.href === pathname)?.title || "Dashboard"}
                  </h1>
                </div>
              </div>

              {/* Mobile Location Switcher */}
              {user.role !== "admin" && locations.length > 0 && (
                <div className="md:hidden">
                  <LocationSwitcher
                    locations={locations}
                    currentLocationId={currentLocationId}
                    onLocationChange={handleLocationChange}
                  />
                </div>
              )}
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 overflow-auto p-4 md:p-6">{children}</main>
        </div>
      </div>
    </TooltipProvider>
  )
}
