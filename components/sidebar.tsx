"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Users,
  MapPin,
  Calendar,
  UserCheck,
  Scissors,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  ChevronDown,
  Building2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

interface SidebarProps {
  profile: {
    id: string
    email: string
    first_name: string
    last_name: string
    full_name: string
    role: string
    is_active: boolean
  }
  onLogout: () => void
}

const navigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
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
    icon: UserCheck,
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
  {
    name: "Treatments",
    href: "/treatments",
    icon: Scissors,
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
  {
    name: "Reports",
    href: "/reports",
    icon: BarChart3,
    roles: ["admin", "office"],
  },
  {
    name: "Management",
    icon: Building2,
    roles: ["admin", "office"],
    children: [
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
        roles: ["admin", "office"],
      },
    ],
  },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
]

function NavigationItems({ profile, onItemClick }: { profile: SidebarProps["profile"]; onItemClick?: () => void }) {
  const pathname = usePathname()
  const [openSections, setOpenSections] = useState<string[]>(["Management"])

  const toggleSection = (sectionName: string) => {
    setOpenSections((prev) =>
      prev.includes(sectionName) ? prev.filter((name) => name !== sectionName) : [...prev, sectionName],
    )
  }

  const filteredNavigation = navigation.filter((item) => item.roles.includes(profile.role))

  return (
    <nav className="flex-1 space-y-1 px-2 py-4">
      {filteredNavigation.map((item) => {
        if (item.children) {
          const filteredChildren = item.children.filter((child) => child.roles.includes(profile.role))

          if (filteredChildren.length === 0) return null

          const isOpen = openSections.includes(item.name)
          const hasActiveChild = filteredChildren.some((child) => pathname === child.href)

          return (
            <Collapsible key={item.name} open={isOpen} onOpenChange={() => toggleSection(item.name)}>
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  className={cn(
                    "w-full justify-between text-gray-600 hover:bg-gray-100 hover:text-gray-900",
                    (isOpen || hasActiveChild) && "bg-gray-100 text-gray-900",
                  )}
                >
                  <div className="flex items-center">
                    <item.icon className="mr-3 h-5 w-5 flex-shrink-0" />
                    <span className="truncate">{item.name}</span>
                  </div>
                  <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-1">
                {filteredChildren.map((child) => (
                  <Link key={child.name} href={child.href} onClick={onItemClick}>
                    <Button
                      variant="ghost"
                      className={cn(
                        "w-full justify-start pl-9 text-gray-600 hover:bg-gray-100 hover:text-gray-900",
                        pathname === child.href && "bg-blue-50 text-blue-700 hover:bg-blue-50 hover:text-blue-700",
                      )}
                    >
                      <child.icon className="mr-3 h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{child.name}</span>
                    </Button>
                  </Link>
                ))}
              </CollapsibleContent>
            </Collapsible>
          )
        }

        return (
          <Link key={item.name} href={item.href} onClick={onItemClick}>
            <Button
              variant="ghost"
              className={cn(
                "w-full justify-start text-gray-600 hover:bg-gray-100 hover:text-gray-900",
                pathname === item.href && "bg-blue-50 text-blue-700 hover:bg-blue-50 hover:text-blue-700",
              )}
            >
              <item.icon className="mr-3 h-5 w-5 flex-shrink-0" />
              <span className="truncate">{item.name}</span>
            </Button>
          </Link>
        )
      })}
    </nav>
  )
}

export function Sidebar({ profile, onLogout }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Logo/Brand */}
      <div className="flex h-16 items-center px-4 border-b">
        <div className="flex items-center space-x-2">
          <div className="h-8 w-8 rounded bg-blue-600 flex items-center justify-center">
            <span className="text-white font-bold text-sm">JS</span>
          </div>
          <span className="font-semibold text-gray-900">JSO Spa</span>
        </div>
      </div>

      {/* Navigation */}
      <NavigationItems profile={profile} onItemClick={() => setMobileOpen(false)} />

      {/* User Profile */}
      <div className="border-t p-4">
        <div className="flex items-center space-x-3 mb-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-gray-200 text-gray-700 text-xs">
              {getInitials(profile.full_name || `${profile.first_name} ${profile.last_name}`)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {profile.full_name || `${profile.first_name} ${profile.last_name}`}
            </p>
            <p className="text-xs text-gray-500 truncate capitalize">{profile.role}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onLogout}
          className="w-full justify-start text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </Button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile Sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="lg:hidden fixed top-4 left-4 z-40">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Open sidebar</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:border-r lg:bg-white">
        <SidebarContent />
      </div>
    </>
  )
}
