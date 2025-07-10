"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Calendar, Clock, Package, CreditCard, CheckCircle, AlertTriangle, Phone } from "lucide-react"

interface Treatment {
  id: string
  name: string
  duration: number
  price: number
  description: string
}

interface AvailablePackage {
  id: string
  package_name: string
  sessions_remaining: number
  expires_at: string
  includes_treatment: boolean
}

interface AppointmentBookingWithPackagesProps {
  clientId: string
  selectedTreatment: Treatment
  selectedDate: string
  selectedTime: string
  onBookingComplete: (bookingData: any) => void
  onCancel: () => void
}

export function AppointmentBookingWithPackages({
  clientId,
  selectedTreatment,
  selectedDate,
  selectedTime,
  onBookingComplete,
  onCancel,
}: AppointmentBookingWithPackagesProps) {
  const [availablePackages, setAvailablePackages] = useState<AvailablePackage[]>([])
  const [paymentMethod, setPaymentMethod] = useState<"package" | "individual" | "contact">("")
  const [selectedPackage, setSelectedPackage] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const [booking, setBooKing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadAvailablePackages()
  }, [clientId, selectedTreatment.id])

  const loadAvailablePackages = async () => {
    try {
      setLoading(true)
      setError(null)

      // Mock data - replace with actual API call
      const mockPackages: AvailablePackage[] = [
        {
          id: "1",
          package_name: "Wellness Essentials Package",
          sessions_remaining: 6,
          expires_at: "2024-06-15",
          includes_treatment:
            selectedTreatment.name === "Facial Treatment" || selectedTreatment.name === "Massage Therapy",
        },
        {
          id: "2",
          package_name: "Laser Treatment Series",
          sessions_remaining: 4,
          expires_at: "2024-08-20",
          includes_treatment: selectedTreatment.name === "Laser Hair Removal",
        },
      ]

      // Filter packages that include the selected treatment and have remaining sessions
      const validPackages = mockPackages.filter((pkg) => pkg.includes_treatment && pkg.sessions_remaining > 0)

      setAvailablePackages(validPackages)

      // Auto-select payment method based on available packages
      if (validPackages.length > 0) {
        setPaymentMethod("package")
        setSelectedPackage(validPackages[0].id)
      } else {
        setPaymentMethod("contact")
      }
    } catch (err) {
      console.error("Error loading packages:", err)
      setError(err instanceof Error ? err.message : "Failed to load packages")
    } finally {
      setLoading(false)
    }
  }

  const handleBookAppointment = async () => {
    try {
      setBooKing(true)
      setError(null)

      const bookingData = {
        client_id: clientId,
        treatment_id: selectedTreatment.id,
        date: selectedDate,
        time: selectedTime,
        payment_method: paymentMethod,
        package_id: paymentMethod === "package" ? selectedPackage : null,
        individual_price: paymentMethod === "individual" ? selectedTreatment.price : null,
      }

      // Mock booking - replace with actual API call
      await new Promise((resolve) => setTimeout(resolve, 2000))

      onBookingComplete(bookingData)
    } catch (err) {
      console.error("Error booking appointment:", err)
      setError(err instanceof Error ? err.message : "Failed to book appointment")
    } finally {
      setBooKing(false)
    }
  }

  const isExpiringSoon = (expiresAt: string) => {
    const expirationDate = new Date(expiresAt)
    const thirtyDaysFromNow = new Date()
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
    return expirationDate <= thirtyDaysFromNow
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2 text-sm text-muted-foreground">Checking your packages...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Appointment Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Appointment Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Treatment</p>
              <p className="font-semibold">{selectedTreatment.name}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Duration</p>
              <p className="font-semibold">{selectedTreatment.duration} minutes</p>
            </div>
            <div>
              <p className="text-muted-foreground">Date</p>
              <p className="font-semibold">{new Date(selectedDate).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Time</p>
              <p className="font-semibold">{selectedTime}</p>
            </div>
          </div>
          {selectedTreatment.description && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">{selectedTreatment.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Method Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Method</CardTitle>
          <CardDescription>Choose how you'd like to pay for this appointment</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <RadioGroup
            value={paymentMethod}
            onValueChange={(value: "package" | "individual" | "contact") => setPaymentMethod(value)}
          >
            {/* Package Payment Options */}
            {availablePackages.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="package" id="package" />
                  <Label htmlFor="package" className="font-medium">
                    Use Package Session
                  </Label>
                </div>

                {paymentMethod === "package" && (
                  <div className="ml-6 space-y-3">
                    <RadioGroup value={selectedPackage} onValueChange={setSelectedPackage}>
                      {availablePackages.map((pkg) => (
                        <div key={pkg.id} className="flex items-center space-x-2">
                          <RadioGroupItem value={pkg.id} id={pkg.id} />
                          <Label htmlFor={pkg.id} className="flex-1">
                            <Card className="p-3 cursor-pointer hover:bg-muted/50">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium text-sm">{pkg.package_name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {pkg.sessions_remaining} sessions remaining
                                  </p>
                                </div>
                                <div className="flex flex-col items-end gap-1">
                                  <Badge variant="outline" className="text-xs">
                                    <Package className="h-3 w-3 mr-1" />
                                    Free Session
                                  </Badge>
                                  {isExpiringSoon(pkg.expires_at) && (
                                    <Badge variant="outline" className="text-xs text-orange-600 border-orange-600">
                                      <Clock className="h-3 w-3 mr-1" />
                                      Expires Soon
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              <div className="mt-2 text-xs text-muted-foreground">
                                Expires: {new Date(pkg.expires_at).toLocaleDateString()}
                              </div>
                            </Card>
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                )}
              </div>
            )}

            {/* Individual Payment Option */}
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="individual" id="individual" />
              <Label htmlFor="individual" className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Pay Per Session</p>
                    <p className="text-sm text-muted-foreground">One-time payment for this appointment</p>
                  </div>
                  <Badge variant="outline">
                    <CreditCard className="h-3 w-3 mr-1" />${selectedTreatment.price}
                  </Badge>
                </div>
              </Label>
            </div>

            {/* Contact Staff Option */}
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="contact" id="contact" />
              <Label htmlFor="contact" className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Contact Staff</p>
                    <p className="text-sm text-muted-foreground">
                      {availablePackages.length === 0
                        ? "No packages available for this treatment"
                        : "Speak with staff about payment options"}
                    </p>
                  </div>
                  <Badge variant="outline">
                    <Phone className="h-3 w-3 mr-1" />
                    Call Required
                  </Badge>
                </div>
              </Label>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Booking Actions */}
      <div className="flex gap-3">
        <Button variant="outline" onClick={onCancel} className="flex-1 bg-transparent">
          Cancel
        </Button>

        {paymentMethod === "contact" ? (
          <Button variant="outline" className="flex-1 bg-transparent">
            <Phone className="h-4 w-4 mr-2" />
            Contact Staff
          </Button>
        ) : (
          <Button
            onClick={handleBookAppointment}
            disabled={booking || !paymentMethod || (paymentMethod === "package" && !selectedPackage)}
            className="flex-1"
          >
            {booking ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Booking...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                {paymentMethod === "package" ? "Book with Package" : "Book & Pay"}
              </>
            )}
          </Button>
        )}
      </div>

      {/* Payment Method Info */}
      {paymentMethod === "package" && selectedPackage && (
        <Alert>
          <Package className="h-4 w-4" />
          <AlertDescription>
            This appointment will use 1 session from your selected package. Your remaining sessions will be updated
            after the appointment.
          </AlertDescription>
        </Alert>
      )}

      {paymentMethod === "individual" && (
        <Alert>
          <CreditCard className="h-4 w-4" />
          <AlertDescription>
            You will be charged ${selectedTreatment.price} for this appointment. Payment will be processed when you
            arrive for your appointment.
          </AlertDescription>
        </Alert>
      )}

      {paymentMethod === "contact" && (
        <Alert>
          <Phone className="h-4 w-4" />
          <AlertDescription>
            Please contact our staff to discuss payment options and complete your booking. We'll help you find the best
            solution for your needs.
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
