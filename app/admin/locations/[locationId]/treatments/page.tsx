import { notFound } from "next/navigation"
import { getAllLocations } from "@/lib/locations"
import LocationTreatmentManager from "@/components/location-treatment-manager"

interface PageProps {
  params: {
    locationId: string
  }
}

export default async function LocationTreatmentsPage({ params }: PageProps) {
  const { locationId } = params

  // Get location details
  const locationsResult = await getAllLocations()
  if (!locationsResult.success) {
    notFound()
  }

  const location = locationsResult.locations?.find((loc: any) => loc.id === locationId)
  if (!location) {
    notFound()
  }

  return (
    <div className="container mx-auto py-6">
      <LocationTreatmentManager locationId={locationId} locationName={location.name} />
    </div>
  )
}
