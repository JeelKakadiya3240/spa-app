"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Home,
  Users,
  MapPin,
  Calendar,
  Stethoscope,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  Shield,
  MessageSquare,
  PanelLeftOpen,
  PanelLeftClose,
} from "lucide-react"
import { createClient } from "@/lib/supabase"
import { toast } from "sonner"
import { LocationSwitcher } from "./location-switcher"

interface User {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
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

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [user, setUser] = useState<User | null>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null)
  const [loading, setLoading] = useState(true)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    loadUserData()
  }, [])

  const loadUserData = async () => {
    try {
      const supabase = createClient()

      const {
        data: { user: authUser },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !authUser) {
        router.push("/login")
        return
      }

      // Get user profile
      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", authUser.id)
        .single()

      if (profileError || !profile) {
        console.error("Error loading user profile:", profileError)
        toast.error("Failed to load user profile")
        return
      }

      setUser(profile)

      // Load locations based on user permissions
      await loadLocations(profile)
    } catch (error) {
      console.error("Error loading user data:", error)
      toast.error("Failed to load user data")
    } finally {
      setLoading(false)
    }
  }

  const loadLocations = async (userProfile: User) => {
    try {
      const supabase = createClient()

      if (userProfile.role === "admin" || userProfile.view_all_locations) {
        // Admin or global access users see all locations
        const { data: allLocations, error } = await supabase
          .from("locations")
          .select("*")
          .eq("is_active", true)
          .order("name")

        if (error) throw error
        setLocations(allLocations || [])
        if (allLocations && allLocations.length > 0) {
          setCurrentLocation(allLocations[0])
        }
      } else {
        // Regular users see only assigned locations
        const { data: userLocations, error } = await supabase
          .from("user_location_assignments")
          .select(`
            locations!inner(*)
          `)
          .eq("user_id", userProfile.id)
          .eq("is_active", true)
          .eq("locations.is_active", true)

        if (error) throw error

        const assignedLocations = (userLocations || []).map((assignment: any) => assignment.locations)
        setLocations(assignedLocations)
        if (assignedLocations.length > 0) {
          setCurrentLocation(assignedLocations[0])
        }
      }
    } catch (error) {
      console.error("Error loading locations:", error)
      toast.error("Failed to load locations")
    }
  }

  const handleLogout = async () => {
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
      router.push("/login")
    } catch (error) {
      console.error("Error logging out:", error)
      toast.error("Failed to log out")
    }
  }

  const getNavItems = () => {
    const baseItems = [
      { href: "/dashboard", icon: Home, label: "Dashboard" },
      { href: "/clients", icon: Users, label: "Clients" },
      { href: "/appointments", icon: Calendar, label: "Appointments" },
      { href: "/treatments", icon: Stethoscope, label: "Treatments" },
    ]

    // Add admin-only items
    if (user?.role === "admin") {
      baseItems.push(
        { href: "/users", icon: Users, label: "Users" },
        { href: "/locations", icon: MapPin, label: "Locations" },
        { href: "/reports", icon: BarChart3, label: "Reports" },
      )
    }

    baseItems.push({ href: "/settings", icon: Settings, label: "Settings" })

    return baseItems
  }

  const isActiveRoute = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/" || pathname === "/dashboard"
    }
    return pathname.startsWith(href)
  }

  const getUserInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const getRoleConfig = (role: string) => {
    return roleConfig[role as keyof typeof roleConfig] || roleConfig.office
  }

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const navItems = getNavItems()
    const config = user ? getRoleConfig(user.role) : null
    const RoleIcon = config?.icon || Users

    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">JSO</span>
              </div>
              {(!sidebarCollapsed || isMobile) && (
                <div>
                  <h2 className="font-semibold text-lg">JSO Spa</h2>
                  <p className="text-xs text-muted-foreground">Management System</p>
                </div>
              )}
            </div>
            {!isMobile && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="h-8 w-8 p-0"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </Button>
            )}
          </div>
        </div>

        {/* Location Switcher */}
        {(!sidebarCollapsed || isMobile) && locations.length > 0 && (
          <div className="p-4 border-b">
            <LocationSwitcher
              locations={locations}
              currentLocation={currentLocation}
              onLocationChange={setCurrentLocation}
              userRole={user?.role || "office"}
              viewAllLocations={user?.view_all_locations}
            />
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = isActiveRoute(item.href)

            if (sidebarCollapsed && !isMobile) {
              return (
                <TooltipProvider key={item.href}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Link href={item.href}>
                        <Button
                          variant={isActive ? "default" : "ghost"}
                          size="sm"
                          className="w-full h-10 p-0 justify-center"
                        >
                          <Icon className="h-4 w-4" />
                        </Button>
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      <p>{item.label}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )
            }

            return (
              <Link key={item.href} href={item.href}>
                <Button variant={isActive ? "default" : "ghost"} size="sm" className="w-full justify-start">
                  <Icon className="mr-2 h-4 w-4" />
                  {item.label}
                </Button>
              </Link>
            )
          })}
        </nav>

        {/* User Profile */}
        <div className="p-4 border-t">
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start p-2">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src="/placeholder-user.jpg" />
                      <AvatarFallback className="text-xs">{getUserInitials(user.full_name)}</AvatarFallback>
                    </Avatar>
                    {(!sidebarCollapsed || isMobile) && (
                      <div className="flex-1 text-left">
                        <div className="font-medium text-sm">{user.full_name}</div>
                        <div className="flex items-center space-x-1">
                          <RoleIcon className={`h-3 w-3 ${config?.color}`} />
                          <span className="text-xs text-muted-foreground">{config?.label}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium">{user.full_name}</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                    <Badge variant="outline" className={`w-fit text-xs ${config?.color}`}>
                      <RoleIcon className="mr-1 h-3 w-3" />
                      {config?.label}
                    </Badge>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar */}
      <div
        className={`hidden md:flex flex-col border-r bg-background transition-all duration-200 ${
          sidebarCollapsed ? "w-16" : "w-64"
        }`}
      >
        <SidebarContent />
      </div>

      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b bg-background">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">JSO</span>
          </div>
          <h1 className="font-semibold">JSO Spa</h1>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="sm">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64">
            <SidebarContent isMobile />
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  )
}
