"use client"

import { Suspense } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { getAllActiveLocations } from "@/lib/locations"
import { MapPin, Phone, Mail, Calendar, ArrowRight } from 'lucide-react'

interface Location {
  id: string
  name: string
  slug: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  is_active: boolean
  created_at: string
  updated_at: string
  deleted_at?: string
}

async function PublicLocationsList() {
  const { success, locations, error } = await getAllActiveLocations()

  if (!success || !locations) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Unable to load locations at this time.</p>
      </div>
    )
  }

  const activeLocations = locations.filter(l => !l.deleted_at)

  if (activeLocations.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No locations are currently available.</p>
      </div>
    )
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {activeLocations.map((location) => (
        <Card key={location.id} className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-blue-600" />
              {location.name}
            </CardTitle>
            <CardDescription>
              {location.address && <div>{location.address}</div>}
              <div>{location.city}, {location.state} {location.zip_code}</div>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {location.phone && (
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{location.phone}</span>
              </div>
            )}

            {location.email && (
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span>{location.email}</span>
              </div>
            )}

            <Button asChild className="w-full">
              <Link href={`/locations/${location.slug}/book`}>
                Book Treatment
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default function PublicLocationsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold tracking-tight mb-4">Our Locations</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Find the perfect spa location near you and book your relaxing treatment today.
        </p>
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
        <PublicLocationsList />
      </Suspense>
    </div>
  )
}
