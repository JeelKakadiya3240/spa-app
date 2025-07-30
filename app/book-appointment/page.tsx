"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle, ArrowLeft } from "lucide-react"
import SimpleBookingForm from "@/components/simple-booking-form"
import { getLocations } from "@/lib/locations"
import { getSimpleAppointmentById, type SimpleAppointment } from "@/lib/simple-appointments"
import Link from "next/link"

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
}

export default function BookAppointmentPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [bookedAppointment, setBookedAppointment] = useState<SimpleAppointment | null>(null)
  const [showSuccess, setShowSuccess] = useState(false)

  useEffect(() => {
    loadLocations()
  }, [])

  const loadLocations = async () => {
    try {
      const data = await getLocations()
      setLocations(data)
    } catch (error) {
      console.error("Error loading locations:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleBookingSuccess = async (appointmentId: string) => {
    try {
      const appointment = await getSimpleAppointmentById(appointmentId)
      if (appointment) {
        setBookedAppointment(appointment)
        setShowSuccess(true)
      }
    } catch (error) {
      console.error("Error loading appointment details:", error)
    }
  }

  const handleBookAnother = () => {
    setShowSuccess(false)
    setBookedAppointment(null)
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading booking form...</p>
          </div>
        </div>
      </div>
    )
  }

  if (showSuccess && bookedAppointment) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="w-full max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <CardTitle className="text-2xl text-green-600">Booking Confirmed!</CardTitle>
            <CardDescription>Your appointment has been successfully scheduled</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Client</h4>
                  <p className="font-medium">{bookedAppointment.client_name}</p>
                  <p className="text-sm text-muted-foreground">{bookedAppointment.client_email}</p>
                  {bookedAppointment.client_phone && (
                    <p className="text-sm text-muted-foreground">{bookedAppointment.client_phone}</p>
                  )}
                </div>

                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Location</h4>
                  <p className="font-medium">{bookedAppointment.location?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {bookedAppointment.location?.address}, {bookedAppointment.location?.city}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Date & Time</h4>
                  <p className="font-medium">
                    {new Date(bookedAppointment.appointment_date).toLocaleDateString("en-US", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                  <p className="text-sm text-muted-foreground">{bookedAppointment.appointment_time}</p>
                </div>

                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Total Amount</h4>
                  <p className="font-medium text-lg">${bookedAppointment.total_amount}</p>
                  <p className="text-sm text-muted-foreground">Payment pending</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Treatments</h4>
                <p className="font-medium">{bookedAppointment.treatment_names}</p>
              </div>

              {bookedAppointment.notes && (
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Notes</h4>
                  <p className="text-sm">{bookedAppointment.notes}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={handleBookAnother} className="flex-1">
                Book Another Appointment
              </Button>
              <Button variant="outline" asChild className="flex-1 bg-transparent">
                <Link href="/dashboard" className="flex items-center justify-center gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Dashboard
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2">Book Your Spa Appointment</h1>
        <p className="text-muted-foreground">Choose your treatments and schedule your relaxing spa experience</p>
      </div>

      <SimpleBookingForm locations={locations} onSuccess={handleBookingSuccess} />
    </div>
  )
}
