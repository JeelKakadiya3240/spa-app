"use client"
import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import {
  LayoutDashboard,
  Users,
  MapPin,
  Calendar,
  UserCheck,
  Clipboard,
  Stethoscope,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  User,
} from "lucide-react"
import type { UserProfile } from "@/lib/user"

interface SidebarProps {
  profile: UserProfile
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
    name: "First Visit Form",
    href: "/first-visit",
    icon: Clipboard,
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
  {
    name: "User Management",
    href: "/users",
    icon: Users,
    roles: ["admin", "office"],
  },
  {
    name: "Location Management",
    href: "/locations",
    icon: MapPin,
    roles: ["admin", "office"],
  },
  {
    name: "Appointments",
    href: "/appointments",
    icon: Calendar,
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
  {
    name: "Client Management",
    href: "/clients",
    icon: UserCheck,
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
  {
    name: "Treatments",
    href: "/treatments",
    icon: Stethoscope,
    roles: ["admin", "office"],
  },
  {
    name: "Reports & Analytics",
    href: "/reports",
    icon: BarChart3,
    roles: ["admin", "office"],
  },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
]

function SidebarContent({ profile, onLogout, onNavigate }: SidebarProps & { onNavigate?: () => void }) {
  const pathname = usePathname()

  const filteredNavigation = navigation.filter((item) => item.roles.includes(profile.role))

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-800"
      case "office":
        return "bg-blue-100 text-blue-800"
      case "aesthetician":
        return "bg-green-100 text-green-800"
      case "consultant":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-16 items-center border-b px-6">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">JSO</span>
          </div>
          <span className="text-xl font-bold">JSO Spa</span>
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-2">
          {filteredNavigation.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center space-x-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors",
                  "min-h-[48px] lg:min-h-[40px]", // Touch-friendly height
                  isActive ? "bg-indigo-100 text-indigo-700" : "text-gray-700 hover:bg-gray-100 hover:text-gray-900",
                )}
              >
                <item.icon className="h-5 w-5 lg:h-4 lg:w-4" />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </nav>
      </ScrollArea>

      {/* User Profile */}
      <div className="border-t p-4">
        <div className="flex items-center space-x-3 mb-3">
          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
            <User className="h-5 w-5 text-gray-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {profile.first_name} {profile.last_name}
            </p>
            <p className="text-xs text-gray-500 truncate">{profile.email}</p>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Badge className={cn("text-xs", getRoleBadgeColor(profile.role))}>
            {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            className="text-gray-500 hover:text-gray-700 min-h-[44px] lg:min-h-[36px]"
          >
            <LogOut className="h-4 w-4" />
            <span className="ml-2">Logout</span>
          </Button>
        </div>
      </div>
    </div>
  )
}

export function Sidebar({ profile, onLogout }: SidebarProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Mobile Sidebar */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="fixed top-4 left-4 z-50 lg:hidden min-h-[44px] min-w-[44px]">
            <Menu className="h-6 w-6" />
            <span className="sr-only">Toggle navigation menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-80 p-0">
          <SidebarContent profile={profile} onLogout={onLogout} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-80 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto border-r border-gray-200 bg-white">
          <SidebarContent profile={profile} onLogout={onLogout} />
        </div>
      </div>
    </>
  )
}
