"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  LayoutDashboard,
  Users,
  Calendar,
  UserPlus,
  FileText,
  BarChart3,
  Settings,
  LogOut,
  MapPin,
  Clipboard,
  Shield,
  UserCheck,
} from "lucide-react"

interface SidebarProps {
  profile: any
  onLogout: () => void
}

export function Sidebar({ profile, onLogout }: SidebarProps) {
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)

  const navigation = [
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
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
      icon: UserPlus,
      roles: ["admin", "office", "aesthetician", "consultant"],
    },
    {
      name: "First Visit Form",
      href: "/first-visit",
      icon: Clipboard,
      roles: ["aesthetician", "consultant"], // Restricted to location staff only
      badge: "Location Staff Only",
      badgeVariant: "secondary" as const,
    },
    {
      name: "Treatments",
      href: "/treatments",
      icon: FileText,
      roles: ["admin", "office", "aesthetician", "consultant"],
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

  const filteredNavigation = navigation.filter((item) => item.roles.includes(profile?.role))

  return (
    <div className="flex h-full w-80 flex-col bg-white border-r border-gray-200 lg:fixed lg:inset-y-0">
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-6 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">JSO</span>
          </div>
          <span className="font-semibold text-lg">JSO Spa</span>
        </div>
      </div>

      {/* User Info */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
            <Users className="w-5 h-5 text-gray-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {profile?.first_name && profile?.last_name
                ? `${profile.first_name} ${profile.last_name}`
                : profile?.email || "User"}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-xs capitalize">
                {profile?.role || "Unknown"}
              </Badge>
              {(profile?.role === "aesthetician" || profile?.role === "consultant") && (
                <Badge variant="outline" className="text-xs">
                  <UserCheck className="w-3 h-3 mr-1" />
                  Location Staff
                </Badge>
              )}
              {(profile?.role === "admin" || profile?.role === "office") && (
                <Badge variant="outline" className="text-xs">
                  <Shield className="w-3 h-3 mr-1" />
                  Management
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        {filteredNavigation.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon

          return (
            <Link key={item.name} href={item.href}>
              <div
                className={cn(
                  "group flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                  isActive
                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                    : "text-gray-700 hover:bg-gray-50 hover:text-gray-900",
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "w-5 h-5 transition-colors",
                      isActive ? "text-blue-600" : "text-gray-500 group-hover:text-gray-700",
                    )}
                  />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <Badge variant={item.badgeVariant || "secondary"} className="text-xs ml-2">
                    {item.badge}
                  </Badge>
                )}
              </div>
            </Link>
          )
        })}
      </nav>

      {/* Role-based Access Info */}
      <div className="px-4 py-3 border-t border-gray-200">
        <div className="bg-gray-50 rounded-lg p-3">
          <h4 className="text-xs font-medium text-gray-700 mb-2">Access Level</h4>
          <div className="space-y-1 text-xs text-gray-600">
            {profile?.role === "admin" && <p>✓ Full system access and management</p>}
            {profile?.role === "office" && <p>✓ Multi-location oversight and reporting</p>}
            {profile?.role === "aesthetician" && (
              <>
                <p>✓ Client services and first visit forms</p>
                <p>✓ Location-specific access</p>
              </>
            )}
            {profile?.role === "consultant" && (
              <>
                <p>✓ Client consultation and first visit forms</p>
                <p>✓ Location-specific access</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Logout */}
      <div className="px-4 py-4 border-t border-gray-200">
        <Button
          onClick={onLogout}
          variant="ghost"
          className="w-full justify-start text-gray-700 hover:text-gray-900 hover:bg-gray-50"
        >
          <LogOut className="w-5 h-5 mr-3" />
          Sign Out
        </Button>
      </div>
    </div>
  )
}
