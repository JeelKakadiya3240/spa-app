"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
  Calendar,
  Scissors,
  MapPin,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  UserCheck,
  Building2,
  Tag,
} from "lucide-react"
import { useUser } from "@/lib/user"
import { createClient } from "@/lib/supabase"

interface SidebarProps {
  className?: string
}

export function Sidebar({ className }: SidebarProps) {
  const { user, loading } = useUser()
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = "/login"
  }

  const toggleSidebar = () => {
    setIsOpen(!isOpen)
  }

  const closeSidebar = () => {
    setIsOpen(false)
  }

  // Navigation items based on user role
  const getNavigationItems = () => {
    if (!user) return []

    const baseItems = [
      {
        name: "Dashboard",
        href: "/dashboard",
        icon: Home,
        roles: ["admin", "office", "aesthetician", "consultant"],
      },
      {
        name: "Clients",
        href: "/clients",
        icon: Users,
        roles: ["admin", "office", "aesthetician", "consultant"],
      },
      {
        name: "Appointments",
        href: "/appointments",
        icon: Calendar,
        roles: ["admin", "office", "aesthetician", "consultant"],
      },
      {
        name: "Treatments",
        href: "/treatments",
        icon: Scissors,
        roles: ["admin", "office", "aesthetician", "consultant"],
      },
    ]

    const adminItems = [
      {
        name: "Locations",
        href: "/locations",
        icon: MapPin,
        roles: ["admin", "office"],
      },
      {
        name: "Users",
        href: "/users",
        icon: UserCheck,
        roles: ["admin", "office"],
      },
      {
        name: "Categories",
        href: "/categories",
        icon: Tag,
        roles: ["admin", "office"],
      },
      {
        name: "Reports",
        href: "/reports",
        icon: BarChart3,
        roles: ["admin", "office"],
      },
      {
        name: "Settings",
        href: "/settings",
        icon: Settings,
        roles: ["admin", "office"],
      },
    ]

    return [...baseItems, ...adminItems].filter((item) => item.roles.includes(user.role))
  }

  const navigationItems = getNavigationItems()

  if (loading) {
    return (
      <div className={`bg-white border-r border-gray-200 ${className}`}>
        <div className="p-4">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded mb-4"></div>
            <div className="space-y-2">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-10 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Mobile menu button */}
      <Button variant="ghost" size="sm" className="fixed top-4 left-4 z-50 md:hidden" onClick={toggleSidebar}>
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Overlay for mobile */}
      {isOpen && <div className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden" onClick={closeSidebar} />}

      {/* Sidebar */}
      <div
        className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out
          md:relative md:translate-x-0
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          ${className}
        `}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <Building2 className="h-6 w-6 text-blue-600" />
              <span className="font-semibold text-gray-900">JSO Spa</span>
            </div>
            {user && (
              <div className="mt-3 text-sm">
                <p className="font-medium text-gray-900">{user.full_name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="text-xs">
                    {user.role}
                  </Badge>
                  {user.current_location && (
                    <Badge variant="outline" className="text-xs">
                      {user.current_location}
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {navigationItems.map((item) => {
              const isActive = pathname === item.href
              const Icon = item.icon

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeSidebar}
                  className={`
                    flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                    ${
                      isActive
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                    }
                  `}
                >
                  <Icon className="h-4 w-4" />
                  {item.name}
                </Link>
              )
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-gray-200">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-xs font-medium text-blue-600">{user?.full_name?.charAt(0) || "U"}</span>
                    </div>
                    <span className="text-sm font-medium">{user?.full_name}</span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/settings">
                    <Settings className="h-4 w-4 mr-2" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-red-600">
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </>
  )
}

export default Sidebar
