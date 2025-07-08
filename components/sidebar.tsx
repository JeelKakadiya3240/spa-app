"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { supabase } from "@/lib/supabase"
import {
  LayoutDashboard,
  Calendar,
  Users,
  Stethoscope,
  BarChart3,
  Settings,
  MapPin,
  UserCog,
  LogOut,
  ChevronDown,
  ChevronRight,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface UserProfile {
  id: string
  email: string
  full_name?: string
  role?: string
}

interface MobileSidebarContentProps {
  user?: UserProfile
  onLinkClick?: () => void
}

const navigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Appointments",
    href: "/appointments",
    icon: Calendar,
  },
  {
    name: "Clients",
    href: "/clients",
    icon: Users,
  },
  {
    name: "Treatments",
    href: "/treatments",
    icon: Stethoscope,
  },
  {
    name: "Reports",
    href: "/reports",
    icon: BarChart3,
  },
]

const managementNavigation = [
  {
    name: "Users",
    href: "/users",
    icon: UserCog,
  },
  {
    name: "Locations",
    href: "/locations",
    icon: MapPin,
  },
]

// This component contains the actual content of the sidebar,
// used by both desktop and the mobile sheet in DashboardLayout.
function _SidebarContentInternal({ user, onLinkClick }: MobileSidebarContentProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [managementOpen, setManagementOpen] = useState(true)

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut()
      router.push("/login")
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex h-16 items-center border-b px-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded bg-blue-600 flex items-center justify-center">
            <span className="text-white font-bold text-sm">JS</span>
          </div>
          <div>
            <h1 className="font-semibold text-lg">JSO Spa</h1>
            <p className="text-xs text-muted-foreground">System-wide view across all locations</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onLinkClick}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive ? "bg-blue-100 text-blue-700" : "text-gray-700 hover:bg-gray-100 hover:text-gray-900",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          )
        })}

        {/* Management Section */}
        <Collapsible open={managementOpen} onOpenChange={setManagementOpen}>
          <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900">
            <div className="flex items-center gap-3">
              <Settings className="h-4 w-4" />
              Management
            </div>
            {managementOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-1 pl-4">
            {managementNavigation.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={onLinkClick}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive ? "bg-blue-100 text-blue-700" : "text-gray-700 hover:bg-gray-100 hover:text-gray-900",
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              )
            })}
          </CollapsibleContent>
        </Collapsible>

        <Link
          href="/settings"
          onClick={onLinkClick}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            pathname === "/settings"
              ? "bg-blue-100 text-blue-700"
              : "text-gray-700 hover:bg-gray-100 hover:text-gray-900",
          )}
        >
          <Settings className="h-4 w-4" />
          Settings
        </Link>
      </nav>

      {/* User Profile */}
      <div className="border-t p-4">
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-blue-100 text-blue-700">
              {user?.full_name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.full_name || user?.email?.split("@")[0] || "User"}</p>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {user?.role || "User"}
              </Badge>
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          className="w-full justify-start text-gray-700 hover:text-gray-900"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign out
        </Button>
      </div>
    </div>
  )
}

// Export this component to be used in DashboardLayout for mobile sidebar content
export { _SidebarContentInternal as MobileSidebarContent }

// This is the main exported Sidebar component, now only for desktop.
export function Sidebar({ user }: { user?: UserProfile }) {
  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-64 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto border-r border-gray-200 bg-white">
          <_SidebarContentInternal user={user} />
        </div>
      </div>
      {/* The mobile Sheet and SheetTrigger have been removed from here.
          Mobile sidebar is now handled by DashboardLayout. */}
    </>
  )
}
