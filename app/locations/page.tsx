import { Suspense } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MapPin, Phone, Clock, Calendar } from "lucide-react"
import Link from "next/link"
import { getAllActiveLocations } from "@/lib/locations"

async function LocationsList() {
  const { success, locations, error } = await getAllActiveLocations()

  if (!success || !locations) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">{error || "Unable to load locations at this time."}</p>
      </div>
    )
  }

  if (locations.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No locations available.</p>
      </div>
    )
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {locations.map((location) => (
        <Card key={location.id} className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-xl">{location.name}</CardTitle>
                <CardDescription className="flex items-center gap-1 mt-2">
                  <MapPin className="h-4 w-4" />
                  {location.address && <span>{location.address}, </span>}
                  {location.city}, {location.state}
                  {location.zip_code && ` ${location.zip_code}`}
                </CardDescription>
              </div>
              <Badge variant="secondary">Active</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {location.phone && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Phone className="h-4 w-4" />
                <span>{location.phone}</span>
              </div>
            )}

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Open Today</span>
            </div>

            <div className="pt-4 space-y-2">
              <Link href={`/locations/${location.slug}/book`}>
                <Button className="w-full" size="lg">
                  <Calendar className="h-4 w-4 mr-2" />
                  Book Treatment
                </Button>
              </Link>

              <div className="text-xs text-center text-muted-foreground">View available treatments and book online</div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default function LocationsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Our Locations</h1>
        <p className="text-muted-foreground mt-2">Choose a location to book your treatment</p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-6 bg-muted rounded w-3/4"></div>
                  <div className="h-4 bg-muted rounded w-1/2 mt-2"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="h-4 bg-muted rounded w-2/3"></div>
                    <div className="h-4 bg-muted rounded w-1/2"></div>
                    <div className="h-10 bg-muted rounded w-full mt-4"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        }
      >
        <LocationsList />
      </Suspense>
    </div>
  )
}
