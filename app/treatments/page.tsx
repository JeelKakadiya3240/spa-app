import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import Link from "next/link"

interface Treatment {
  id: string
  name: string
  description: string | null
  duration: number // Changed from duration_minutes
  price: number // Make sure this matches your database
  category_id: string
  is_active: boolean
  treatment_categories: {
    name: string
    color: string
  }
  location_treatments: [
    {
      location_id: string
      is_active: boolean
    },
  ]
}

async function fetchTreatments(): Promise<Treatment[]> {
  const supabase = createServerComponentClient({ cookies })

  const { data, error } = await supabase
    .from("treatments")
    .select(`
    *,
    treatment_categories(name, color),
    location_treatments!inner(location_id, is_active)
  `)
    .eq("location_treatments.is_active", true)

  if (error) {
    console.error("Error fetching treatments:", error)
    return []
  }

  return data as Treatment[]
}

export default async function TreatmentsPage() {
  const treatments = await fetchTreatments()

  return (
    <div>
      <h1>Treatments</h1>
      <ul>
        {treatments.map((treatment) => (
          <li key={treatment.id}>
            <Link href={`/treatments/${treatment.id}`}>
              {treatment.name} - {treatment.treatment_categories.name} ({treatment.duration} minutes)
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
