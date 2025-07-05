"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  Menu,
  Home,
  Calendar,
  Users,
  MapPin,
  FileText,
  BarChart3,
  Settings,
  UserPlus,
  ChevronDown,
  ChevronRight,
  LogOut,
  Building2,
} from "lucide-react"

interface SidebarProps {
  user?: {
    id: string
    email: string
    role: string
    first_name?: string
    last_name?: string
  }
  currentLocation?: {
    id: string
    name: string
  }
  onLocationChange?: () => void
  onLogout?: () => void
}

const navigationItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: Home,
  },
  {
    title: "Appointments",
    href: "/appointments",
    icon: Calendar,
  },
  {
    title: "Clients",
    href: "/clients",
    icon: Users,
  },
  {
    title: "First Visit",
    href: "/first-visit",
    icon: UserPlus,
  },
  {
    title: "Treatments",
    href: "/treatments",
    icon: FileText,
  },
  {
    title: "Reports",
    href: "/reports",
    icon: BarChart3,
  },
]

const adminItems = [
  {
    title: "User Management",
    href: "/users",
    icon: Users,
  },
  {
    title: "Locations",
    href: "/locations",
    icon: MapPin,
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
  },
]

function SidebarContent({ user, currentLocation, onLocationChange, onLogout }: SidebarProps) {
  const pathname = usePathname()
  const [adminExpanded, setAdminExpanded] = useState(false)

  const isAdmin = user?.role === "admin" || user?.role === "super_admin"

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Building2 className="h-6 w-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold truncate">JSO Spa</h2>
            {currentLocation && <p className="text-sm text-gray-600 truncate">{currentLocation.name}</p>}
          </div>
        </div>

        {onLocationChange && (
          <Button variant="outline" size="sm" onClick={onLocationChange} className="w-full mt-3 h-10 bg-transparent">
            Switch Location
          </Button>
        )}
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3">
        <div className="space-y-2 py-4">
          {/* Main Navigation */}
          {navigationItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link key={item.href} href={item.href}>
                <Button variant={isActive ? "secondary" : "ghost"} className="w-full justify-start h-12 px-3 text-left">
                  <item.icon className="mr-3 h-5 w-5 flex-shrink-0" />
                  <span className="truncate">{item.title}</span>
                </Button>
              </Link>
            )
          })}

          {/* Admin Section */}
          {isAdmin && (
            <Collapsible open={adminExpanded} onOpenChange={setAdminExpanded}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-start h-12 px-3 text-left">
                  <Settings className="mr-3 h-5 w-5 flex-shrink-0" />
                  <span className="flex-1 truncate">Administration</span>
                  {adminExpanded ? (
                    <ChevronDown className="h-4 w-4 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 flex-shrink-0" />
                  )}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-1 ml-6">
                {adminItems.map((item) => {
                  const isActive = pathname === item.href
                  return (
                    <Link key={item.href} href={item.href}>
                      <Button
                        variant={isActive ? "secondary" : "ghost"}
                        className="w-full justify-start h-10 px-3 text-left text-sm"
                      >
                        <item.icon className="mr-3 h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{item.title}</span>
                      </Button>
                    </Link>
                  )
                })}
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>
      </ScrollArea>

      {/* User Profile */}
      <div className="border-t p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-gray-600">
            <Users className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : user?.email || "User"}
            </p>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {user?.role || "staff"}
              </Badge>
            </div>
          </div>
        </div>

        {onLogout && (
          <Button variant="outline" size="sm" onClick={onLogout} className="w-full h-10 bg-transparent">
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        )}
      </div>
    </div>
  )
}

export function Sidebar(props: SidebarProps) {
  return (
    <>
      {/* Mobile Navigation */}
      <div className="lg:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="fixed top-4 left-4 z-50 h-12 w-12 lg:hidden">
              <Menu className="h-6 w-6" />
              <span className="sr-only">Toggle navigation</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-0">
            <SidebarContent {...props} />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Navigation */}
      <div className="hidden lg:block">
        <div className="fixed inset-y-0 left-0 z-50 w-80 border-r bg-background">
          <SidebarContent {...props} />
        </div>
      </div>
    </>
  )
}
