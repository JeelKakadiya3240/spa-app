import SystemNavigation from "@/components/system-navigation"

export default function NavigationPage() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">System Navigation</h1>
        <p className="text-muted-foreground">Explore all available pages and features in the spa management system</p>
      </div>
      <SystemNavigation />
    </div>
  )
}
