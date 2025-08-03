"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import {
  Menu,
  Home,
  Users,
  MapPin,
  Calendar,
  Stethoscope,
  Package,
  ShoppingCart,
  Settings,
  Building2,
  BarChart3,
  BookOpen,
  Monitor,
  Database,
  TestTube,
  HelpCircle,
  LogOut,
  User,
  Bell,
  Search,
} from "lucide-react"
import { getCurrentUserWithProfile, signOutUser } from "@/lib/user"
import type { UserProfile } from "@/lib/user"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const loadUser = async () => {
      try {
        const result = await getCurrentUserWithProfile()
        if (result.success && result.profile) {
          setUser(result.profile)
        } else {
          console.warn("No user profile found:", result.error)
          // Don't redirect here - let the middleware handle auth
        }
      } catch (error) {
        console.error("Error loading user:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadUser()
  }, [])

  const handleSignOut = async () => {
    try {
      await signOutUser()
      router.push("/login")
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }

  const navigationItems = [
    {
      title: "Dashboard",
      href: "/dashboard",
      icon: Home,
      description: "Overview and quick access",
    },
    {
      title: "System",
      items: [
        {
          title: "System Overview",
          href: "/system-overview",
          icon: Monitor,
          description: "System health and statistics",
        },
        {
          title: "API Testing",
          href: "/test-all-apis",
          icon: Database,
          description: "Test all system APIs",
        },
        {
          title: "Environment Check",
          href: "/system-status",
          icon: TestTube,
          description: "Check system configuration",
        },
        {
          title: "User Guide",
          href: "/user-guide",
          icon: BookOpen,
          description: "Complete user manual",
        },
      ],
    },
    {
      title: "Core Management",
      items: [
        {
          title: "Users",
          href: "/users",
          icon: Users,
          description: "Manage staff and permissions",
        },
        {
          title: "Locations",
          href: "/admin/locations",
          icon: MapPin,
          description: "Manage spa locations",
        },
        {
          title: "Rooms",
          href: "/admin/rooms",
          icon: Building2,
          description: "Manage treatment rooms",
        },
        {
          title: "Treatments",
          href: "/treatments",
          icon: Stethoscope,
          description: "Manage services and treatments",
        },
      ],
    },
    {
      title: "Operations",
      items: [
        {
          title: "Appointments",
          href: "/appointments",
          icon: Calendar,
          description: "Schedule and manage bookings",
        },
        {
          title: "Clients",
          href: "/clients",
          icon: Users,
          description: "Manage client profiles",
        },
        {
          title: "Packages",
          href: "/packages",
          icon: Package,
          description: "Manage treatment packages",
        },
        {
          title: "Products",
          href: "/test-inventory",
          icon: ShoppingCart,
          description: "Manage inventory and sales",
        },
      ],
    },
    {
      title: "Analytics",
      items: [
        {
          title: "Reports",
          href: "/reports",
          icon: BarChart3,
          description: "Business analytics and reports",
        },
        {
          title: "Analytics",
          href: "/admin/analytics",
          icon: BarChart3,
          description: "Booking and room analytics",
        },
      ],
    },
    {
      title: "Settings",
      items: [
        {
          title: "Settings",
          href: "/settings",
          icon: Settings,
          description: "System configuration",
        },
        {
          title: "Management",
          href: "/admin/management",
          icon: Settings,
          description: "Advanced management tools",
        },
      ],
    },
  ]

  const isActiveLink = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard"
    }
    return pathname.startsWith(href)
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo/Brand */}
      <div className="p-6 border-b">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">JSO</span>
          </div>
          <span className="font-semibold text-lg">Spa Management</span>
        </Link>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {navigationItems.map((section, index) => (
          <div key={index}>
            {section.href ? (
              // Single item
              <Link
                href={section.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActiveLink(section.href) ? "bg-blue-100 text-blue-700" : "text-gray-700 hover:bg-gray-100"
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <section.icon className="h-5 w-5" />
                <div>
                  <div className="font-medium">{section.title}</div>
                  {section.description && <div className="text-xs text-muted-foreground">{section.description}</div>}
                </div>
              </Link>
            ) : (
              // Section with items
              <div>
                <h3 className="font-semibold text-sm text-gray-500 uppercase tracking-wider mb-2">{section.title}</h3>
                <div className="space-y-1">
                  {section.items?.map((item, itemIndex) => (
                    <Link
                      key={itemIndex}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                        isActiveLink(item.href) ? "bg-blue-100 text-blue-700" : "text-gray-700 hover:bg-gray-100"
                      }`}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <item.icon className="h-4 w-4" />
                      <div>
                        <div className="font-medium text-sm">{item.title}</div>
                        <div className="text-xs text-muted-foreground">{item.description}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* User Info */}
      <div className="p-4 border-t">
        {user && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                <User className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">{user.full_name || user.email}</div>
                <div className="text-xs text-muted-foreground capitalize">{user.role}</div>
              </div>
              <Badge variant="outline" className="text-xs">
                {user.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
            <Button variant="outline" size="sm" className="w-full bg-transparent" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        )}
      </div>
    </div>
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-80 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r">
        <SidebarContent />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent side="left" className="w-80 p-0">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex-1 lg:ml-80">
        {/* Top Bar */}
        <div className="bg-white border-b px-4 py-3 flex items-center justify-between lg:px-6">
          <div className="flex items-center gap-4">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="lg:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80 p-0">
                <SidebarContent />
              </SheetContent>
            </Sheet>

            <div className="hidden sm:flex items-center gap-2">
              <Search className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-500">Search...</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm">
              <Bell className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <HelpCircle className="h-4 w-4" />
            </Button>
            {user && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                  <User className="h-4 w-4" />
                </div>
                <span className="hidden sm:inline text-sm font-medium">
                  {user.full_name || user.email.split("@")[0]}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
