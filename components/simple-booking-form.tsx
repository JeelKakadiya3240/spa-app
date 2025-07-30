"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Clock, MapPin, User, DollarSign } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { createSimpleAppointment, type CreateSimpleAppointmentData } from "@/lib/simple-appointments"
import { toast } from "sonner"

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
}

interface SimpleBookingFormProps {
  locations: Location[]
  onSuccess?: (appointmentId: string) => void
}

const timeSlots = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
]

const commonTreatments = [
  { name: "Swedish Massage", price: 80 },
  { name: "Deep Tissue Massage", price: 95 },
  { name: "Hot Stone Massage", price: 110 },
  { name: "Facial Treatment", price: 75 },
  { name: "Manicure", price: 35 },
  { name: "Pedicure", price: 45 },
  { name: "Body Wrap", price: 120 },
  { name: "Aromatherapy", price: 90 },
]

export default function SimpleBookingForm({ locations, onSuccess }: SimpleBookingFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date>()
  const [selectedTreatments, setSelectedTreatments] = useState<string[]>([])

  const [formData, setFormData] = useState({
    client_name: "",
    client_email: "",
    client_phone: "",
    location_id: "",
    appointment_time: "",
    notes: "",
  })

  const handleTreatmentToggle = (treatmentName: string) => {
    setSelectedTreatments((prev) =>
      prev.includes(treatmentName) ? prev.filter((t) => t !== treatmentName) : [...prev, treatmentName],
    )
  }

  const calculateTotal = () => {
    return selectedTreatments.reduce((total, treatmentName) => {
      const treatment = commonTreatments.find((t) => t.name === treatmentName)
      return total + (treatment?.price || 0)
    }, 0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedDate || !formData.appointment_time || selectedTreatments.length === 0) {
      toast.error("Please fill in all required fields")
      return
    }

    setIsSubmitting(true)

    try {
      const appointmentData: CreateSimpleAppointmentData = {
        client_name: formData.client_name,
        client_email: formData.client_email,
        client_phone: formData.client_phone,
        location_id: formData.location_id,
        appointment_date: format(selectedDate, "yyyy-MM-dd"),
        appointment_time: formData.appointment_time,
        treatment_names: selectedTreatments.join(", "),
        total_amount: calculateTotal(),
        notes: formData.notes,
      }

      const appointment = await createSimpleAppointment(appointmentData)

      toast.success("Appointment booked successfully!")

      // Reset form
      setFormData({
        client_name: "",
        client_email: "",
        client_phone: "",
        location_id: "",
        appointment_time: "",
        notes: "",
      })
      setSelectedDate(undefined)
      setSelectedTreatments([])

      onSuccess?.(appointment.id)
    } catch (error) {
      console.error("Error booking appointment:", error)
      toast.error("Failed to book appointment. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedLocation = locations.find((l) => l.id === formData.location_id)

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Book Your Appointment
        </CardTitle>
        <CardDescription>Fill out the form below to schedule your spa appointment</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Client Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <User className="h-4 w-4" />
              Your Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="client_name">Full Name *</Label>
                <Input
                  id="client_name"
                  value={formData.client_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, client_name: e.target.value }))}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="client_email">Email *</Label>
                <Input
                  id="client_email"
                  type="email"
                  value={formData.client_email}
                  onChange={(e) => setFormData((prev) => ({ ...prev, client_email: e.target.value }))}
                  placeholder="Enter your email"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="client_phone">Phone Number</Label>
              <Input
                id="client_phone"
                type="tel"
                value={formData.client_phone}
                onChange={(e) => setFormData((prev) => ({ ...prev, client_phone: e.target.value }))}
                placeholder="Enter your phone number"
              />
            </div>
          </div>

          {/* Location Selection */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Location
            </h3>

            <div className="space-y-2">
              <Label htmlFor="location">Select Location *</Label>
              <Select
                value={formData.location_id}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, location_id: value }))}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      <div>
                        <div className="font-medium">{location.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {location.address}, {location.city}, {location.state}
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedLocation && (
              <div className="p-3 bg-muted rounded-lg">
                <div className="font-medium">{selectedLocation.name}</div>
                <div className="text-sm text-muted-foreground">
                  {selectedLocation.address}, {selectedLocation.city}, {selectedLocation.state}
                </div>
              </div>
            )}
          </div>

          {/* Treatment Selection */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Select Treatments *</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {commonTreatments.map((treatment) => (
                <div
                  key={treatment.name}
                  className={cn(
                    "p-3 border rounded-lg cursor-pointer transition-colors",
                    selectedTreatments.includes(treatment.name)
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50",
                  )}
                  onClick={() => handleTreatmentToggle(treatment.name)}
                >
                  <div className="flex justify-between items-center">
                    <div className="font-medium">{treatment.name}</div>
                    <div className="text-sm font-semibold">${treatment.price}</div>
                  </div>
                </div>
              ))}
            </div>

            {selectedTreatments.length > 0 && (
              <div className="p-3 bg-primary/5 rounded-lg">
                <div className="font-medium">Selected Treatments:</div>
                <div className="text-sm text-muted-foreground">{selectedTreatments.join(", ")}</div>
                <div className="flex items-center gap-1 mt-2 font-semibold">
                  <DollarSign className="h-4 w-4" />
                  Total: ${calculateTotal()}
                </div>
              </div>
            )}
          </div>

          {/* Date & Time Selection */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Date & Time
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Select Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !selectedDate && "text-muted-foreground",
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      disabled={(date) => date < new Date() || date < new Date("1900-01-01")}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label htmlFor="appointment_time">Select Time *</Label>
                <Select
                  value={formData.appointment_time}
                  onValueChange={(value) => setFormData((prev) => ({ ...prev, appointment_time: value }))}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a time" />
                  </SelectTrigger>
                  <SelectContent>
                    {timeSlots.map((time) => (
                      <SelectItem key={time} value={time}>
                        {time}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Special Requests or Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Any special requests, allergies, or preferences..."
              rows={3}
            />
          </div>

          {/* Submit Button */}
          <Button type="submit" className="w-full" disabled={isSubmitting || selectedTreatments.length === 0}>
            {isSubmitting ? "Booking..." : `Book Appointment - $${calculateTotal()}`}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
