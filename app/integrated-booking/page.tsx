import { Suspense } from "react"
import IntegratedTreatmentBooking from "@/components/integrated-treatment-booking"

export default function IntegratedBookingPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Book Treatment Appointment</h1>
          <p className="text-gray-600 mt-1">
            Select your treatment and we'll automatically find the perfect room and equipment for you
          </p>
        </div>
      </div>

      <div className="py-8">
        <Suspense
          fallback={
            <div className="max-w-4xl mx-auto p-6">
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading booking system...</p>
              </div>
            </div>
          }
        >
          <IntegratedTreatmentBooking />
        </Suspense>
      </div>
    </div>
  )
}
