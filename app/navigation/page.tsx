import SystemNavigation from "@/components/system-navigation"

export default function NavigationPage() {
  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold">JSO Spa System Navigation</h1>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
          Welcome to the JSO Spa management system. Navigate to different sections using the organized categories below.
          Each section contains related functionality for managing your spa business.
        </p>
      </div>

      <SystemNavigation />

      <div className="mt-12 p-6 bg-muted rounded-lg">
        <h3 className="text-lg font-semibold mb-2">Quick Start Guide</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h4 className="font-medium mb-2">For Administrators:</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Start with System Health to verify all components</li>
              <li>• Set up Locations and Rooms first</li>
              <li>• Configure Treatments and Equipment</li>
              <li>• Create Staff Users and assign roles</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-2">For Daily Operations:</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Use Appointments for booking management</li>
              <li>• Check Room Bookings for availability</li>
              <li>• Manage Clients and their packages</li>
              <li>• View Analytics for business insights</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
