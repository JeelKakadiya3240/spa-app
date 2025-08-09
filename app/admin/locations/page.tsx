import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { requireAdmin } from "@/lib/auth"
import { getLocations } from "@/lib/database"
import { Plus } from "lucide-react"

export default async function AdminLocationsPage() {
  const user = await requireAdmin()
  const locations = await getLocations()

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Location Management</h1>
          <p className="text-muted-foreground">Manage spa locations and settings</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Location
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {locations.map((location) => (
          <Card key={location.id}>
            <CardHeader>
              <CardTitle>{location.name}</CardTitle>
              <CardDescription>{location.address}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm">
                  <span className="font-medium">Phone:</span> {location.phone}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Email:</span> {location.email}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Status:</span>{" "}
                  <span className={location.is_active ? "text-green-600" : "text-red-600"}>
                    {location.is_active ? "Active" : "Inactive"}
                  </span>
                </p>
              </div>
              <div className="flex gap-2 mt-4">
                <Button variant="outline" size="sm">
                  Edit
                </Button>
                <Button variant="outline" size="sm">
                  Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {locations.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">No locations found</p>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Location
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
