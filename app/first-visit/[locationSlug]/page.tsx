import { notFound } from "next/navigation"
import { getLocationBySlug } from "@/lib/locations"
import LocationFirstVisitForm from "@/components/location-first-visit-form"

interface PageProps {
  params: {
    locationSlug: string
  }
}

export default async function LocationFirstVisitPage({ params }: PageProps) {
  const { locationSlug } = params

  // Validate slug format
  if (!/^[a-z0-9-]+$/.test(locationSlug)) {
    notFound()
  }

  // Get location data
  const locationResult = await getLocationBySlug(locationSlug)

  if (!locationResult.success || !locationResult.location) {
    notFound()
  }

  const location = locationResult.location

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome to {location.name}</h1>
            <p className="text-lg text-gray-600">
              {location.city}, {location.state}
            </p>
            <p className="text-gray-500 mt-2">Please complete your first visit form below</p>
          </div>

          <LocationFirstVisitForm location={location} locationSlug={locationSlug} />
        </div>
      </div>
    </div>
  )
}

export async function generateMetadata({ params }: PageProps) {
  const { locationSlug } = params

  const locationResult = await getLocationBySlug(locationSlug)

  if (!locationResult.success || !locationResult.location) {
    return {
      title: "Location Not Found",
      description: "The requested location could not be found.",
    }
  }

  const location = locationResult.location

  return {
    title: `First Visit Form - ${location.name}`,
    description: `Complete your first visit form for ${location.name} in ${location.city}, ${location.state}. Select your treatments and provide your information.`,
    openGraph: {
      title: `First Visit Form - ${location.name}`,
      description: `Complete your first visit form for ${location.name}`,
      type: "website",
    },
  }
}
