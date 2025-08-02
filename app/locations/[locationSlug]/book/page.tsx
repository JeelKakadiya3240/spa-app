import { notFound } from "next/navigation"
import { getLocationBySlug } from "@/lib/locations"
import { IntegratedTreatmentBooking } from "@/components/integrated-treatment-booking"

interface BookingPageProps {
  params: {
    locationSlug: string
  }
}

export default async function LocationBookingPage({ params }: BookingPageProps) {
  const { locationSlug } = params

  const { success, location, error } = await getLocationBySlug(locationSlug)

  if (!success || !location) {
    console.error("Location not found:", { locationSlug, error })
    notFound()
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Book Treatment at {location.name}</h1>
        <p className="text-muted-foreground mt-2">
          {location.address && `${location.address}, `}
          {location.city}, {location.state}
          {location.zip_code && ` ${location.zip_code}`}
        </p>
        {location.phone && <p className="text-sm text-muted-foreground mt-1">📞 {location.phone}</p>}
      </div>

      <IntegratedTreatmentBooking locationId={location.id} />
    </div>
  )
}

export async function generateMetadata({ params }: BookingPageProps) {
  const { locationSlug } = params
  const { success, location } = await getLocationBySlug(locationSlug)

  if (!success || !location) {
    return {
      title: "Location Not Found",
    }
  }

  return {
    title: `Book Treatment - ${location.name}`,
    description: `Book your spa treatment at ${location.name} in ${location.city}, ${location.state}`,
  }
}
