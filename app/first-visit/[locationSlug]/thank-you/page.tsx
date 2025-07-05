import { notFound } from "next/navigation"
import { getLocationBySlug } from "@/lib/locations"
import ThankYouClientPage from "./ThankYouClientPage"

interface PageProps {
  params: {
    locationSlug: string
  }
  searchParams: {
    formId?: string
  }
}

export default async function ThankYouPage({ params, searchParams }: PageProps) {
  const { locationSlug } = params
  const { formId } = searchParams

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

  return <ThankYouClientPage location={location} formId={formId} />
}

export async function generateMetadata({ params }: PageProps) {
  const { locationSlug } = params

  const locationResult = await getLocationBySlug(locationSlug)

  if (!locationResult.success || !locationResult.location) {
    return {
      title: "Thank You",
      description: "Thank you for completing your first visit form.",
    }
  }

  const location = locationResult.location

  return {
    title: `Thank You - ${location.name}`,
    description: `Thank you for completing your first visit form for ${location.name}.`,
  }
}
