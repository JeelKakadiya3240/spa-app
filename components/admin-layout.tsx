"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Home, MapPin, Scissors, Calendar, Bed, Building, Users, UserCheck, Package, ShoppingCart, Clock, BarChart3, Settings, Menu, Sparkles } from 'lucide-react'

interface NavItem {
  title: string
  href: string
  icon: any
  description: string
}

const mainNavItems: NavItem[] = [
  {
    title: "Dashboard",
    href: "/admin/dashboard",
    icon: Home,
    description: "Overview and analytics"
  },
  {
    title: "Locations",
    href: "/admin/locations",
    icon: MapPin,
    description: "Manage spa locations"
  },
  {
    title: "Treatments",
    href: "/admin/treatments",
    icon: Scissors,
    description: "Manage treatments, categories & add-ons"
  },
  {
    title: "Bookings",
    href: "/admin/bookings",
    icon: Calendar,
    description: "View and manage appointments"
  },
  {
    title: "Room Bookings",
    href: "/admin/room-bookings",
    icon: Bed,
    description: "Manage room reservations"
  },
  {
    title: "Rooms",
    href: "/admin/rooms",
    icon: Building,
    description: "Room and equipment management"
  },
  {
    title: "Clients",
    href: "/clients",
    icon: Users,
    description: "Client management"
  },
  {
    title: "Users",
    href: "/users",
    icon: UserCheck,
    description: "Staff and user management"
  },
  {
    title: "Packages",
    href: "/admin/packages",
    icon: Package,
    description: "Treatment packages"
  },
  {
    title: "Products",
    href: "/admin/products",
    icon: ShoppingCart,
    description: "Inventory management"
  },
  {
    title: "Staff Scheduling",
    href: "/staff-scheduling",
    icon: Clock,
    description: "Staff schedules and shifts"
  },
  {
    title: "Analytics",
    href: "/admin/analytics",
    icon: BarChart3,
    description: "Reports and insights"
  },
  {
    title: "Management",
    href: "/admin/management",
    icon: Settings,
    description: "System management"
  }
]

function NavItems({ items, onItemClick }: { items: NavItem[], onItemClick?: () => void }) {
  const pathname = usePathname()

  return (
    <div className="space-y-2">
      {items.map((item) => {
        const Icon = item.icon
        const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
        
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onItemClick}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all hover:bg-accent hover:text-accent-foreground",
              isActive ? "bg-accent text-accent-foreground font-medium" : "text-muted-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            <div className="flex flex-col">
              <span>{item.title}</span>
              <span className="text-xs text-muted-foreground">{item.description}</span>
            </div>
          </Link>
        )
      })}
    </div>
  )
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[280px_1fr] lg:grid-cols-[300px_1fr]">
      {/* Desktop Sidebar */}
      <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/admin/dashboard" className="flex items-center gap-2 font-semibold">
              <Sparkles className="h-6 w-6" />
              <span>JSO Spa Admin</span>
            </Link>
          </div>
          <div className="flex-1 overflow-auto">
            <nav className="grid gap-2 px-2 py-4 lg:px-4">
              <div className="space-y-4">
                <div>
                  <h3 className="mb-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Main Menu
                  </h3>
                  <NavItems items={mainNavItems} />
                </div>
              </div>
            </nav>
          </div>
        </div>
      </div>

      {/* Mobile Header & Content */}
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6 md:hidden">
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col">
              <Link href="/admin/dashboard" className="flex items-center gap-2 font-semibold mb-4">
                <Sparkles className="h-6 w-6" />
                <span>JSO Spa Admin</span>
              </Link>
              <nav className="grid gap-2 text-lg font-medium flex-1">
                <div className="space-y-4">
                  <div>
                    <h3 className="mb-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Main Menu
                    </h3>
                    <NavItems items={mainNavItems} onItemClick={() => setSidebarOpen(false)} />
                  </div>
                </div>
              </nav>
            </SheetContent>
          </Sheet>
          <Link href="/admin/dashboard" className="flex items-center gap-2 font-semibold">
            <Sparkles className="h-6 w-6" />
            <span>JSO Spa Admin</span>
          </Link>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
          <div className="w-full max-w-none">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
