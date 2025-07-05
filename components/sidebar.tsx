"use client"

import type React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Users,
  Calendar,
  FileText,
  Settings,
  BarChart3,
  UserCheck,
  Clock,
  Stethoscope,
  BookOpen,
  LogOut,
  Menu,
  Home,
  ChevronRight,
  MapPin,
  Scissors,
  UserPlus,
} from "lucide-react"
import type { UserProfile } from "@/lib/user"

interface SidebarProps {
  profile: UserProfile
  onLogout: () => void
}

interface MenuItem {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  path: string
  badge?: string
  roles: string[]
  subItems?: MenuItem[]
}

const menuItems: MenuItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    path: "/dashboard",
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
  {
    id: "appointments",
    label: "Appointments",
    icon: Calendar,
    path: "/appointments",
    roles: ["admin", "office", "aesthetician"],
    subItems: [
      {
        id: "appointments-schedule",
        label: "Schedule",
        icon: Calendar,
        path: "/appointments",
        roles: ["admin", "office", "aesthetician"],
      },
      {
        id: "appointments-history",
        label: "History",
        icon: Clock,
        path: "/appointments/history",
        roles: ["admin", "office", "aesthetician"],
      },
    ],
  },
  {
    id: "clients",
    label: "Client Management",
    icon: Users,
    path: "/clients",
    roles: ["admin", "office", "aesthetician", "consultant"],
    subItems: [
      {
        id: "clients-list",
        label: "All Clients",
        icon: Users,
        path: "/clients",
        roles: ["admin", "office", "aesthetician", "consultant"],
      },
      {
        id: "clients-new",
        label: "New Client",
        icon: Users,
        path: "/clients/new",
        roles: ["admin", "office"],
      },
    ],
  },
  {
    id: "firstVisitForm",
    label: "First Visit Form",
    icon: FileText,
    path: "/first-visit",
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
  {
    id: "treatments",
    label: "Treatments",
    icon: Scissors,
    path: "/treatments",
    roles: ["admin", "aesthetician", "consultant"],
    subItems: [
      {
        id: "treatments-active",
        label: "Active Treatments",
        icon: Stethoscope,
        path: "/treatments",
        roles: ["admin", "aesthetician", "consultant"],
      },
      {
        id: "treatments-notes",
        label: "Treatment Notes",
        icon: FileText,
        path: "/treatments/notes",
        roles: ["aesthetician", "consultant"],
      },
    ],
  },
  {
    id: "locations",
    label: "Location Management",
    icon: MapPin,
    path: "/locations",
    roles: ["admin"],
    subItems: [
      {
        id: "locations-list",
        label: "All Locations",
        icon: MapPin,
        path: "/locations",
        roles: ["admin"],
      },
      {
        id: "locations-staff",
        label: "Staff Assignment",
        icon: Users,
        path: "/locations/staff",
        roles: ["admin"],
      },
    ],
  },
  {
    id: "users",
    label: "User Management",
    icon: UserPlus,
    path: "/users",
    roles: ["admin"],
    subItems: [
      {
        id: "users-list",
        label: "All Users",
        icon: Users,
        path: "/users",
        roles: ["admin"],
      },
      {
        id: "users-roles",
        label: "Roles & Permissions",
        icon: UserCheck,
        path: "/users/roles",
        roles: ["admin"],
      },
    ],
  },
  {
    id: "reports",
    label: "Reports & Analytics",
    icon: BarChart3,
    path: "/reports",
    roles: ["admin", "office"],
    subItems: [
      {
        id: "reports-overview",
        label: "Overview",
        icon: BarChart3,
        path: "/reports",
        roles: ["admin", "office"],
      },
      {
        id: "reports-financial",
        label: "Financial",
        icon: BarChart3,
        path: "/reports/financial",
        roles: ["admin"],
      },
    ],
  },
  {
    id: "knowledge",
    label: "Knowledge Base",
    icon: BookOpen,
    path: "/knowledge",
    roles: ["admin", "aesthetician", "consultant"],
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    path: "/settings",
    roles: ["admin", "office", "aesthetician", "consultant"],
  },
]

export function Sidebar({ profile, onLogout }: SidebarProps) {
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [expandedItems, setExpandedItems] = useState<string[]>(["dashboard"])

  const filteredMenuItems = menuItems.filter((item) => item.roles.includes(profile.role))

  const toggleExpanded = (itemId: string) => {
    setExpandedItems((prev) => (prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]))
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "admin":
        return "destructive"
      case "office":
        return "default"
      case "aesthetician":
        return "secondary"
      case "consultant":
        return "outline"
      default:
        return "default"
    }
  }

  const isItemActive = (path: string) => {
    return pathname === path || pathname.startsWith(path + "/")
  }

  const renderMenuItem = (item: MenuItem, isSubItem = false) => {
    const Icon = item.icon
    const hasSubItems = item.subItems && item.subItems.length > 0
    const isExpanded = expandedItems.includes(item.id)
    const isActive = isItemActive(item.path)
    const filteredSubItems = item.subItems?.filter((subItem) => subItem.roles.includes(profile.role))

    return (
      <div key={item.id} className={isSubItem ? "ml-4" : ""}>
        <Link
          href={item.path}
          className={cn(
            isActive ? "bg-gray-800 text-white" : "text-gray-400 hover:text-white hover:bg-gray-800",
            "group flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold",
          )}
        >
          <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
          {(!isCollapsed || isSubItem) && (
            <>
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge && (
                <Badge variant="secondary" className="ml-2 text-xs">
                  {item.badge}
                </Badge>
              )}
              {hasSubItems && (
                <ChevronRight className={`h-4 w-4 ml-2 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
              )}
            </>
          )}
        </Link>

        {hasSubItems && isExpanded && filteredSubItems && (!isCollapsed || isSubItem) && (
          <div className="mt-1 space-y-1">{filteredSubItems.map((subItem) => renderMenuItem(subItem, true))}</div>
        )}
      </div>
    )
  }

  return (
    <>
      {/* Sidebar */}
      <div
        className={`fixed left-0 top-0 h-full bg-gray-900 border-r border-gray-200 z-40 transition-all duration-300 ${
          isCollapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className={`p-4 border-b border-gray-200 ${isCollapsed ? "px-2" : ""}`}>
            <div className="flex items-center justify-between">
              {!isCollapsed && (
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">JSO</span>
                  </div>
                  <div>
                    <h2 className="font-semibold text-gray-900">JSO Spa</h2>
                    <p className="text-xs text-gray-500">Management System</p>
                  </div>
                </div>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="hidden md:flex p-1"
                onClick={() => setIsCollapsed(!isCollapsed)}
              >
                <Menu className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* User Profile */}
          {!isCollapsed && (
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                  <span className="text-gray-600 font-medium text-sm">
                    {profile.first_name.charAt(0)}
                    {profile.last_name.charAt(0)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {profile.first_name} {profile.last_name}
                  </p>
                  <div className="flex items-center space-x-2">
                    <Badge variant={getRoleBadgeVariant(profile.role)} className="text-xs">
                      {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {filteredMenuItems.map((item) => renderMenuItem(item))}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-gray-200">
            <Button
              variant="ghost"
              className={`w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 ${isCollapsed ? "px-2" : ""}`}
              onClick={onLogout}
            >
              <LogOut className={`${isCollapsed ? "h-5 w-5" : "h-4 w-4 mr-3"} flex-shrink-0`} />
              {!isCollapsed && "Sign Out"}
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
