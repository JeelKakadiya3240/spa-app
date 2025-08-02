import EnhancedBookingForm from "@/components/enhanced-booking-form"

export default function EnhancedBookingPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto py-8">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Create New Booking</h1>
          <p className="text-lg text-gray-600">
            Book rooms, equipment, and manage appointments with our enhanced booking system
          </p>
        </div>

        <EnhancedBookingForm />
      </div>
    </div>
  )
}
