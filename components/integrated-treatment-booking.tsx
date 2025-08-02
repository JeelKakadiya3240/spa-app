"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Calendar } from "@/components/ui/calendar"
import { Clock, MapPin, Users, Wrench, CheckCircle, AlertCircle } from "lucide-react"
import { format, isBefore, startOfDay } from "date-fns"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface Location {
  id: string
  name: string
  address: string
  phone: string
  is_active: boolean
}

interface Treatment {
  id: string
  name: string
  description: string
  base_price: number
  duration_minutes: number
  category_id: string
  is_active: boolean
  treatment_categories: {
    id: string
    name: string
    color: string
    icon: string
  }
  treatment_room_requirements: Array<{
    id: string
    room_type_id: string
    is_required: boolean
    is_preferred: boolean
    priority: number
    room_types: {
      id: string
      name: string
      color: string
      icon: string
    }
  }>
  treatment_equipment_requirements: Array<{
    id: string
    equipment_id: string
    is_required: boolean
    quantity_required: number
    equipment: {
      id: string
      name: string
      is_portable: boolean
      requires_booking: boolean
    }
  }>
  treatment_addons: Array<{
    id: string
    addon_id: string
    is_default: boolean
    addons: {
      id: string
      name: string
      description: string
      price: number
      duration_minutes: number
      requires_consent: boolean
    }
  }>
  compatible_rooms_count: number
  equipment_available: boolean
  can_be_booked: boolean
}

interface Room {
  id: string
  name: string
  room_number: string
  capacity: number
  room_type_id: string
  room_types: {
    id: string
    name: string
    color: string
    icon: string
  }
}

interface TimeSlot {
  time: string
  available: boolean
  room: Room
}

interface ClientInfo {
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth?: string
  emergencyContactName?: string
  emergencyContactPhone?: string
}

export default function IntegratedTreatmentBooking() {
  const [currentStep, setCurrentStep] = useState(1)
  const [locations, setLocations] = useState<Location[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [availableRooms, setAvailableRooms] = useState<Room[]>([])
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Form state
  const [selectedLocation, setSelectedLocation] = useState<string>("")
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date>()
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<TimeSlot | null>(null)
  const [selectedAddons, setSelectedAddons] = useState<string[]>([])
  const [clientInfo, setClientInfo] = useState<ClientInfo>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  })
  const [paymentMethod, setPaymentMethod] = useState<string>("")
  const [notes, setNotes] = useState<string>("")

  // Load locations on mount
  useEffect(() => {
    loadLocations()
  }, [])

  // Load treatments when location changes
  useEffect(() => {
    if (selectedLocation) {
      loadTreatments()
    }
  }, [selectedLocation])

  // Load time slots when treatment and date are selected
  useEffect(() => {
    if (selectedTreatment && selectedDate) {
      loadTimeSlots()
    }
  }, [selectedTreatment, selectedDate])

  const loadLocations = async () => {
    try {
      const response = await fetch("/api/locations")
      const data = await response.json()
      setLocations(data.locations || [])
    } catch (error) {
      console.error("Error loading locations:", error)
      toast.error("Failed to load locations")
    }
  }

  const loadTreatments = async () => {
    if (!selectedLocation) return

    setLoading(true)
    try {
      const response = await fetch(`/api/treatments/enhanced?locationId=${selectedLocation}`)
      const data = await response.json()
      setTreatments(data.treatments || [])
      setAvailableRooms(data.available_rooms || [])
    } catch (error) {
      console.error("Error loading treatments:", error)
      toast.error("Failed to load treatments")
    } finally {
      setLoading(false)
    }
  }

  const loadTimeSlots = async () => {
    if (!selectedTreatment || !selectedDate) return

    setLoading(true)
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd")
      const response = await fetch(
        `/api/room-bookings/availability?locationId=${selectedLocation}&treatmentId=${selectedTreatment.id}&date=${dateStr}`,
      )
      const data = await response.json()

      // Generate time slots based on available rooms
      const slots: TimeSlot[] = []
      const startHour = 9 // 9 AM
      const endHour = 18 // 6 PM
      const slotDuration = 30 // 30 minutes

      for (let hour = startHour; hour < endHour; hour++) {
        for (let minute = 0; minute < 60; minute += slotDuration) {
          const timeStr = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`

          // Find available rooms for this time slot
          const compatibleRooms = availableRooms.filter((room) => {
            const roomRequirements = selectedTreatment.treatment_room_requirements || []
            if (roomRequirements.length === 0) return true
            return roomRequirements.some((req) => req.room_type_id === room.room_type_id)
          })

          // Check if any compatible room is available at this time
          const availableRoom = compatibleRooms.find((room) => {
            const isAvailable = !data.bookings?.some((booking: any) => {
              const bookingStart =
                new Date(booking.start_time).getHours() * 60 + new Date(booking.start_time).getMinutes()
              const bookingEnd = new Date(booking.end_time).getHours() * 60 + new Date(booking.end_time).getMinutes()
              const slotStart = hour * 60 + minute
              const slotEnd = slotStart + selectedTreatment.duration_minutes

              return (
                booking.room_id === room.id &&
                ((slotStart >= bookingStart && slotStart < bookingEnd) ||
                  (slotEnd > bookingStart && slotEnd <= bookingEnd) ||
                  (slotStart <= bookingStart && slotEnd >= bookingEnd))
              )
            })
            return isAvailable
          })

          if (availableRoom) {
            slots.push({
              time: timeStr,
              available: true,
              room: availableRoom,
            })
          }
        }
      }

      setTimeSlots(slots)
    } catch (error) {
      console.error("Error loading time slots:", error)
      toast.error("Failed to load available times")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!selectedLocation || !selectedTreatment || !selectedTimeSlot || !selectedDate) {
      toast.error("Please complete all required fields")
      return
    }

    if (!clientInfo.firstName || !clientInfo.lastName || !clientInfo.email || !clientInfo.phone) {
      toast.error("Please fill in all client information")
      return
    }

    if (!paymentMethod) {
      toast.error("Please select a payment method")
      return
    }

    setSubmitting(true)
    try {
      const appointmentDate = format(selectedDate, "yyyy-MM-dd")
      const startTime = selectedTimeSlot.time
      const endTime = format(
        new Date(`${appointmentDate}T${startTime}`).getTime() + selectedTreatment.duration_minutes * 60000,
        "HH:mm",
      )

      const response = await fetch("/api/appointments/integrated", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          locationId: selectedLocation,
          treatmentId: selectedTreatment.id,
          roomId: selectedTimeSlot.room.id,
          appointmentDate,
          startTime,
          endTime,
          clientInfo,
          selectedAddons,
          paymentMethod,
          notes,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        toast.success("Appointment booked successfully!")
        // Reset form or redirect
        setCurrentStep(5) // Success step
      } else {
        toast.error(result.error || "Failed to book appointment")
      }
    } catch (error) {
      console.error("Error booking appointment:", error)
      toast.error("Failed to book appointment")
    } finally {
      setSubmitting(false)
    }
  }

  const calculateTotal = () => {
    let total = selectedTreatment?.base_price || 0
    selectedAddons.forEach((addonId) => {
      const addon = selectedTreatment?.treatment_addons.find((ta) => ta.addon_id === addonId)
      if (addon) {
        total += addon.addons.price
      }
    })
    return total
  }

  const canProceedToStep = (step: number) => {
    switch (step) {
      case 2:
        return selectedLocation && selectedTreatment
      case 3:
        return selectedDate && selectedTimeSlot
      case 4:
        return clientInfo.firstName && clientInfo.lastName && clientInfo.email && clientInfo.phone
      default:
        return true
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        {[1, 2, 3, 4].map((step) => (
          <div key={step} className="flex items-center">
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
                currentStep >= step ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-600",
              )}
            >
              {step}
            </div>
            <div className="ml-2 text-sm">
              {step === 1 && "Location & Treatment"}
              {step === 2 && "Date & Time"}
              {step === 3 && "Client Info"}
              {step === 4 && "Review & Book"}
            </div>
            {step < 4 && <div className="w-16 h-px bg-gray-300 mx-4" />}
          </div>
        ))}
      </div>

      {/* Step 1: Location & Treatment Selection */}
      {currentStep === 1 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Select Location
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {locations.map((location) => (
                  <Card
                    key={location.id}
                    className={cn(
                      "cursor-pointer transition-colors",
                      selectedLocation === location.id ? "ring-2 ring-blue-500" : "hover:bg-gray-50",
                    )}
                    onClick={() => setSelectedLocation(location.id)}
                  >
                    <CardContent className="p-4">
                      <h3 className="font-medium">{location.name}</h3>
                      <p className="text-sm text-gray-600">{location.address}</p>
                      <p className="text-sm text-gray-600">{location.phone}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {selectedLocation && (
            <Card>
              <CardHeader>
                <CardTitle>Select Treatment</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8">Loading treatments...</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {treatments.map((treatment) => (
                      <Card
                        key={treatment.id}
                        className={cn(
                          "cursor-pointer transition-colors",
                          selectedTreatment?.id === treatment.id ? "ring-2 ring-blue-500" : "hover:bg-gray-50",
                          !treatment.can_be_booked && "opacity-50 cursor-not-allowed",
                        )}
                        onClick={() => treatment.can_be_booked && setSelectedTreatment(treatment)}
                      >
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="font-medium">{treatment.name}</h3>
                            <Badge variant="secondary">${treatment.base_price}</Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">{treatment.description}</p>

                          <div className="flex items-center gap-2 mb-2">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span className="text-sm">{treatment.duration_minutes} minutes</span>
                          </div>

                          {/* Room Requirements */}
                          {treatment.treatment_room_requirements.length > 0 && (
                            <div className="mb-2">
                              <div className="flex items-center gap-1 mb-1">
                                <Users className="w-4 h-4 text-gray-400" />
                                <span className="text-xs text-gray-600">Room Requirements:</span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {treatment.treatment_room_requirements.map((req) => (
                                  <Badge
                                    key={req.id}
                                    variant={req.is_required ? "default" : "secondary"}
                                    className="text-xs"
                                  >
                                    {req.room_types.name}
                                    {req.is_required && " *"}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Equipment Requirements */}
                          {treatment.treatment_equipment_requirements.length > 0 && (
                            <div className="mb-2">
                              <div className="flex items-center gap-1 mb-1">
                                <Wrench className="w-4 h-4 text-gray-400" />
                                <span className="text-xs text-gray-600">Equipment:</span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {treatment.treatment_equipment_requirements.map((req) => (
                                  <Badge
                                    key={req.id}
                                    variant={req.is_required ? "default" : "secondary"}
                                    className="text-xs"
                                  >
                                    {req.equipment.name}
                                    {req.quantity_required > 1 && ` (${req.quantity_required})`}
                                    {req.is_required && " *"}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Availability Status */}
                          <div className="flex items-center gap-2 mt-2">
                            {treatment.can_be_booked ? (
                              <>
                                <CheckCircle className="w-4 h-4 text-green-500" />
                                <span className="text-xs text-green-600">
                                  Available ({treatment.compatible_rooms_count} compatible rooms)
                                </span>
                              </>
                            ) : (
                              <>
                                <AlertCircle className="w-4 h-4 text-red-500" />
                                <span className="text-xs text-red-600">
                                  {treatment.compatible_rooms_count === 0
                                    ? "No compatible rooms"
                                    : "Equipment unavailable"}
                                </span>
                              </>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <div className="flex justify-end">
            <Button onClick={() => setCurrentStep(2)} disabled={!canProceedToStep(2)}>
              Next: Select Date & Time
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Date & Time Selection */}
      {currentStep === 2 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Select Date</CardTitle>
            </CardHeader>
            <CardContent>
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                disabled={(date) => isBefore(date, startOfDay(new Date()))}
                className="rounded-md border"
              />
            </CardContent>
          </Card>

          {selectedDate && (
            <Card>
              <CardHeader>
                <CardTitle>Available Time Slots</CardTitle>
                <p className="text-sm text-gray-600">{format(selectedDate, "EEEE, MMMM d, yyyy")}</p>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8">Loading available times...</div>
                ) : timeSlots.length > 0 ? (
                  <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                    {timeSlots.map((slot, index) => (
                      <Button
                        key={index}
                        variant={selectedTimeSlot?.time === slot.time ? "default" : "outline"}
                        className="flex flex-col items-center p-3 h-auto"
                        onClick={() => setSelectedTimeSlot(slot)}
                      >
                        <span className="font-medium">{slot.time}</span>
                        <span className="text-xs text-gray-600">{slot.room.name}</span>
                        <Badge variant="secondary" className="text-xs mt-1">
                          {slot.room.room_types.name}
                        </Badge>
                      </Button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">No available time slots for this date</div>
                )}
              </CardContent>
            </Card>
          )}

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setCurrentStep(1)}>
              Back
            </Button>
            <Button onClick={() => setCurrentStep(3)} disabled={!canProceedToStep(3)}>
              Next: Client Information
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Client Information */}
      {currentStep === 3 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Client Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={clientInfo.firstName}
                    onChange={(e) => setClientInfo((prev) => ({ ...prev, firstName: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={clientInfo.lastName}
                    onChange={(e) => setClientInfo((prev) => ({ ...prev, lastName: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={clientInfo.email}
                    onChange={(e) => setClientInfo((prev) => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={clientInfo.phone}
                    onChange={(e) => setClientInfo((prev) => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="dateOfBirth">Date of Birth (Optional)</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={clientInfo.dateOfBirth || ""}
                  onChange={(e) => setClientInfo((prev) => ({ ...prev, dateOfBirth: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="emergencyContactName">Emergency Contact Name (Optional)</Label>
                  <Input
                    id="emergencyContactName"
                    value={clientInfo.emergencyContactName || ""}
                    onChange={(e) => setClientInfo((prev) => ({ ...prev, emergencyContactName: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="emergencyContactPhone">Emergency Contact Phone (Optional)</Label>
                  <Input
                    id="emergencyContactPhone"
                    type="tel"
                    value={clientInfo.emergencyContactPhone || ""}
                    onChange={(e) => setClientInfo((prev) => ({ ...prev, emergencyContactPhone: e.target.value }))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Add-ons Selection */}
          {selectedTreatment?.treatment_addons && selectedTreatment.treatment_addons.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Add-ons (Optional)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {selectedTreatment.treatment_addons.map((ta) => (
                    <div key={ta.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={ta.addon_id}
                        checked={selectedAddons.includes(ta.addon_id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedAddons((prev) => [...prev, ta.addon_id])
                          } else {
                            setSelectedAddons((prev) => prev.filter((id) => id !== ta.addon_id))
                          }
                        }}
                      />
                      <div className="flex-1">
                        <Label htmlFor={ta.addon_id} className="flex justify-between">
                          <span>{ta.addons.name}</span>
                          <span>${ta.addons.price}</span>
                        </Label>
                        <p className="text-sm text-gray-600">{ta.addons.description}</p>
                        {ta.addons.duration_minutes > 0 && (
                          <p className="text-xs text-gray-500">+{ta.addons.duration_minutes} minutes</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setCurrentStep(2)}>
              Back
            </Button>
            <Button onClick={() => setCurrentStep(4)} disabled={!canProceedToStep(4)}>
              Next: Review & Book
            </Button>
          </div>
        </div>
      )}

      {/* Step 4: Review & Book */}
      {currentStep === 4 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Booking Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium mb-2">Appointment Details</h4>
                  <div className="space-y-2 text-sm">
                    <p>
                      <strong>Treatment:</strong> {selectedTreatment?.name}
                    </p>
                    <p>
                      <strong>Date:</strong> {selectedDate && format(selectedDate, "EEEE, MMMM d, yyyy")}
                    </p>
                    <p>
                      <strong>Time:</strong> {selectedTimeSlot?.time}
                    </p>
                    <p>
                      <strong>Duration:</strong> {selectedTreatment?.duration_minutes} minutes
                    </p>
                    <p>
                      <strong>Room:</strong> {selectedTimeSlot?.room.name} ({selectedTimeSlot?.room.room_types.name})
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Client Information</h4>
                  <div className="space-y-2 text-sm">
                    <p>
                      <strong>Name:</strong> {clientInfo.firstName} {clientInfo.lastName}
                    </p>
                    <p>
                      <strong>Email:</strong> {clientInfo.email}
                    </p>
                    <p>
                      <strong>Phone:</strong> {clientInfo.phone}
                    </p>
                  </div>
                </div>
              </div>

              {selectedAddons.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Selected Add-ons</h4>
                  <div className="space-y-1">
                    {selectedAddons.map((addonId) => {
                      const addon = selectedTreatment?.treatment_addons.find((ta) => ta.addon_id === addonId)
                      return addon ? (
                        <div key={addonId} className="flex justify-between text-sm">
                          <span>{addon.addons.name}</span>
                          <span>${addon.addons.price}</span>
                        </div>
                      ) : null
                    })}
                  </div>
                </div>
              )}

              <div className="border-t pt-4">
                <div className="flex justify-between font-medium">
                  <span>Total Amount:</span>
                  <span>${calculateTotal()}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment & Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="paymentMethod">Payment Method *</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Credit/Debit Card</SelectItem>
                    <SelectItem value="package">Package Session</SelectItem>
                    <SelectItem value="gift_card">Gift Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="notes">Special Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any special requests or notes..."
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setCurrentStep(3)}>
              Back
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting || !paymentMethod}
              className="bg-green-600 hover:bg-green-700"
            >
              {submitting ? "Booking..." : `Confirm Booking - $${calculateTotal()}`}
            </Button>
          </div>
        </div>
      )}

      {/* Step 5: Success */}
      {currentStep === 5 && (
        <Card>
          <CardContent className="text-center py-12">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-green-600 mb-2">Booking Confirmed!</h2>
            <p className="text-gray-600 mb-6">
              Your appointment has been successfully booked. You will receive a confirmation email shortly.
            </p>
            <div className="space-y-2 text-sm text-gray-600 mb-6">
              <p>
                <strong>Treatment:</strong> {selectedTreatment?.name}
              </p>
              <p>
                <strong>Date & Time:</strong> {selectedDate && format(selectedDate, "EEEE, MMMM d, yyyy")} at{" "}
                {selectedTimeSlot?.time}
              </p>
              <p>
                <strong>Room:</strong> {selectedTimeSlot?.room.name}
              </p>
              <p>
                <strong>Total:</strong> ${calculateTotal()}
              </p>
            </div>
            <Button onClick={() => window.location.reload()}>Book Another Appointment</Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
