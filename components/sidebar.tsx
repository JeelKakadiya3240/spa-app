"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Home, Users, Calendar, MapPin, Settings, FileText, Activity, Menu, LogOut, Tag, Scissors } from "lucide-react"
import { useUser } from "@/lib/user"

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: Home, roles: ["admin", "office", "staff"] },
  { name: "Appointments", href: "/appointments", icon: Calendar, roles: ["admin", "office", "staff"] },
  { name: "Clients", href: "/clients", icon: Users, roles: ["admin", "office", "staff"] },
  { name: "Treatments", href: "/treatments", icon: Scissors, roles: ["admin", "office"] },
  { name: "Categories", href: "/categories", icon: Tag, roles: ["admin", "office"] },
  { name: "Locations", href: "/locations", icon: MapPin, roles: ["admin"] },
  { name: "Users", href: "/users", icon: Users, roles: ["admin"] },
  { name: "Reports", href: "/reports", icon: FileText, roles: ["admin", "office"] },
  { name: "Settings", href: "/settings", icon: Settings, roles: ["admin", "office"] },
]

interface SidebarProps {
  className?: string
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname()
  const { user, loading } = useUser()
  const [isMobileOpen, setIsMobileOpen] = useState(false)

  const filteredNavigation = navigation.filter((item) => {
    if (!user) return false
    return item.roles.includes(user.role)
  })

  const handleSignOut = async () => {
    // Implement sign out logic
    window.location.href = "/login"
  }

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-16 items-center border-b px-6">
        <Link href="/dashboard" className="flex items-center space-x-2">
          <Activity className="h-6 w-6" />
          <span className="text-lg font-semibold">JSO Spa</span>
        </Link>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {filteredNavigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setIsMobileOpen(false)}
                className={cn(
                  "flex items-center space-x-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </nav>
      </ScrollArea>

      {/* User Info */}
      {user && (
        <div className="border-t p-4">
          <div className="flex items-center space-x-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user.full_name}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
              <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )

  if (loading) {
    return (
      <div className={cn("border-r bg-background", className)}>
        <div className="flex h-16 items-center border-b px-6">
          <div className="h-6 w-24 bg-muted animate-pulse rounded" />
        </div>
        <div className="p-4 space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 bg-muted animate-pulse rounded" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <div className={cn("hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0", className)}>
        <div className="border-r bg-background">
          <SidebarContent />
        </div>
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="sm" className="md:hidden">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-64">
          <SidebarContent />
        </SheetContent>
      </Sheet>
    </>
  )
}

export default Sidebar
