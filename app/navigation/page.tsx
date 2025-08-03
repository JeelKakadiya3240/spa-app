import SystemNavigation from "@/components/system-navigation"
import { Navigation } from "lucide-react"

export default function NavigationPage() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3 mb-8">
        <Navigation className="h-8 w-8" />
        <div>
          <h1 className="text-3xl font-bold">System Navigation</h1>
          <p className="text-muted-foreground">
            Navigate to all available pages and features in the spa management system
          </p>
        </div>
      </div>

      <SystemNavigation />
    </div>
  )
}
