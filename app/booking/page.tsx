"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { CalendarIcon, MapPin, User, PackageIcon, Sparkles, ShoppingBag, X, Check } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { toast } from "@/hooks/use-toast"

// Types
interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  category?: {
    name: string
    color: string
  }
  location_settings?: Array<{
    location_id: string
    price?: number
    duration?: number
    is_available: boolean
  }>
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  consent_required: boolean
  consent_text?: string
}

interface SpaPackage {
  id: string
  name: string
  description: string
  total_price: number
  expires_months: number
  treatments: Array<{
    treatment_id: string
    quantity: number
    treatment?: Treatment
  }>
  products: Array<{
    product_id: string
    quantity: number
    product?: {
      id: string
      name: string
      brand: string
      base_retail_price: number
    }
  }>
  locations: Array<{
    location_id: string
    custom_price?: number
  }>
}

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  phone: string
  is_active: boolean
}

interface BookingData {
  client_info: {
    first_name: string
    last_name: string
    email: string
    phone: string
    notes?: string
  }
  location_id: string
  appointment_date: Date | null
  appointment_time: string
  selected_treatments: Array<{
    treatment_id: string
    addons: string[]
    consent_given: boolean
  }>
  selected_package?: string
  total_amount: number
  payment_method: string
}

export default function BookingPage() {
  // State
  const [locations, setLocations] = useState<Location[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [packages, setPackages] = useState<SpaPackage[]>([])
  const [selectedLocation, setSelectedLocation] = useState<string>("")
  const [bookingData, setBookingData] = useState<BookingData>({
    client_info: {
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      notes: "",
    },
    location_id: "",
    appointment_date: null,
    appointment_time: "",
    selected_treatments: [],
    total_amount: 0,
    payment_method: "card",
  })
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedTreatmentAddons, setSelectedTreatmentAddons] = useState<Record<string, string[]>>({})
  const [consentGiven, setConsentGiven] = useState<Record<string, boolean>>({})

  // Load initial data
  useEffect(() => {
    loadBookingData()
  }, [])

  const loadBookingData = async () => {
    setIsLoading(true)
    try {
      // Mock data - replace with actual API calls
      const mockLocations: Location[] = [
        {
          id: "1",
          name: "Downtown Spa",
          address: "123 Main St",
          city: "New York",
          state: "NY",
          phone: "(555) 123-4567",
          is_active: true,
        },
        {
          id: "2",
          name: "Uptown Wellness",
          address: "456 Park Ave",
          city: "New York",
          state: "NY",
          phone: "(555) 987-6543",
          is_active: true,
        },
      ]

      const mockTreatments: Treatment[] = [
        {
          id: "1",
          name: "Swedish Massage",
          description: "Relaxing full-body massage with gentle pressure",
          duration: 60,
          base_price: 120,
          category: { name: "Massage", color: "#3b82f6" },
          location_settings: [
            { location_id: "1", price: 120, duration: 60, is_available: true },
            { location_id: "2", price: 130, duration: 60, is_available: true },
          ],
        },
        {
          id: "2",
          name: "Deep Tissue Massage",
          description: "Therapeutic massage targeting muscle tension",
          duration: 90,
          base_price: 160,
          category: { name: "Massage", color: "#3b82f6" },
          location_settings: [
            { location_id: "1", price: 160, duration: 90, is_available: true },
            { location_id: "2", price: 170, duration: 90, is_available: true },
          ],
        },
        {
          id: "3",
          name: "European Facial",
          description: "Deep cleansing facial with customized treatment",
          duration: 75,
          base_price: 140,
          category: { name: "Facial", color: "#10b981" },
          location_settings: [
            { location_id: "1", price: 140, duration: 75, is_available: true },
            { location_id: "2", price: 150, duration: 75, is_available: true },
          ],
        },
      ]

      const mockAddons: TreatmentAddon[] = [
        {
          id: "1",
          name: "Aromatherapy Enhancement",
          description: "Add essential oils to your treatment",
          duration: 0,
          base_price: 25,
          consent_required: false,
        },
        {
          id: "2",
          name: "Hot Stone Addition",
          description: "Heated stones for deeper relaxation",
          duration: 15,
          base_price: 35,
          consent_required: false,
        },
        {
          id: "3",
          name: "CBD Oil Treatment",
          description: "Premium CBD-infused oils for enhanced relaxation",
          duration: 0,
          base_price: 45,
          consent_required: true,
          consent_text: "I understand that CBD products may have effects and I consent to their use in my treatment.",
        },
      ]

      const mockPackages: SpaPackage[] = [
        {
          id: "1",
          name: "Relaxation Package",
          description: "Perfect combination for ultimate relaxation",
          total_price: 220,
          expires_months: 6,
          treatments: [
            { treatment_id: "1", quantity: 1, treatment: mockTreatments[0] },
            { treatment_id: "3", quantity: 1, treatment: mockTreatments[2] },
          ],
          products: [],
          locations: [
            { location_id: "1", custom_price: 220 },
            { location_id: "2", custom_price: 240 },
          ],
        },
      ]

      setLocations(mockLocations)
      setTreatments(mockTreatments)
      setAddons(mockAddons)
      setPackages(mockPackages)
    } catch (error) {
      console.error("Error loading booking data:", error)
      toast({
        title: "Error",
        description: "Failed to load booking data",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Helper functions
  const getLocationTreatments = () => {
    if (!selectedLocation) return []
    return treatments.filter((treatment) =>
      treatment.location_settings?.some((ls) => ls.location_id === selectedLocation && ls.is_available),
    )
  }

  const getTreatmentPrice = (treatment: Treatment) => {
    if (!selectedLocation) return treatment.base_price
    const locationSetting = treatment.location_settings?.find((ls) => ls.location_id === selectedLocation)
    return locationSetting?.price || treatment.base_price
  }

  const getTreatmentDuration = (treatment: Treatment) => {
    if (!selectedLocation) return treatment.duration
    const locationSetting = treatment.location_settings?.find((ls) => ls.location_id === selectedLocation)
    return locationSetting?.duration || treatment.duration
  }

  const addTreatmentToBooking = (treatmentId: string) => {
    const newTreatment = {
      treatment_id: treatmentId,
      addons: [],
      consent_given: false,
    }
    setBookingData((prev) => ({
      ...prev,
      selected_treatments: [...prev.selected_treatments, newTreatment],
    }))
    calculateTotal()
  }

  const removeTreatmentFromBooking = (index: number) => {
    setBookingData((prev) => ({
      ...prev,
      selected_treatments: prev.selected_treatments.filter((_, i) => i !== index),
    }))
    calculateTotal()
  }

  const toggleAddon = (treatmentIndex: number, addonId: string) => {
    setBookingData((prev) => {
      const newTreatments = [...prev.selected_treatments]
      const treatment = newTreatments[treatmentIndex]

      if (treatment.addons.includes(addonId)) {
        treatment.addons = treatment.addons.filter((id) => id !== addonId)
      } else {
        treatment.addons.push(addonId)
      }

      return {
        ...prev,
        selected_treatments: newTreatments,
      }
    })
    calculateTotal()
  }

  const calculateTotal = () => {
    let total = 0

    // Calculate treatment costs
    bookingData.selected_treatments.forEach((selectedTreatment) => {
      const treatment = treatments.find((t) => t.id === selectedTreatment.treatment_id)
      if (treatment) {
        total += getTreatmentPrice(treatment)

        // Add addon costs
        selectedTreatment.addons.forEach((addonId) => {
          const addon = addons.find((a) => a.id === addonId)
          if (addon) {
            total += addon.base_price
          }
        })
      }
    })

    // Add package cost if selected
    if (bookingData.selected_package) {
      const selectedPkg = packages.find((p) => p.id === bookingData.selected_package)
      if (selectedPkg) {
        const locationPackage = selectedPkg.locations.find((l) => l.location_id === selectedLocation)
        total += locationPackage?.custom_price || selectedPkg.total_price
      }
    }

    setBookingData((prev) => ({ ...prev, total_amount: total }))
  }

  const handleSubmitBooking = async () => {
    try {
      // Validate required fields
      if (!bookingData.client_info.first_name || !bookingData.client_info.last_name || !bookingData.client_info.email) {
        toast({
          title: "Missing Information",
          description: "Please fill in all required client information",
          variant: "destructive",
        })
        return
      }

      if (!bookingData.appointment_date || !bookingData.appointment_time) {
        toast({
          title: "Missing Information",
          description: "Please select an appointment date and time",
          variant: "destructive",
        })
        return
      }

      if (bookingData.selected_treatments.length === 0 && !bookingData.selected_package) {
        toast({
          title: "Missing Information",
          description: "Please select at least one treatment or package",
          variant: "destructive",
        })
        return
      }

      // Check consent for treatments requiring it
      for (const selectedTreatment of bookingData.selected_treatments) {
        for (const addonId of selectedTreatment.addons) {
          const addon = addons.find((a) => a.id === addonId)
          if (addon?.consent_required && !consentGiven[addonId]) {
            toast({
              title: "Consent Required",
              description: `Please provide consent for ${addon.name}`,
              variant: "destructive",
            })
            return
          }
        }
      }

      // Submit booking (mock implementation)
      console.log("Submitting booking:", bookingData)

      toast({
        title: "Booking Confirmed!",
        description: "Your appointment has been successfully booked. You will receive a confirmation email shortly.",
      })

      // Reset form or redirect
      setCurrentStep(5) // Show confirmation step
    } catch (error) {
      console.error("Error submitting booking:", error)
      toast({
        title: "Booking Failed",
        description: "There was an error processing your booking. Please try again.",
        variant: "destructive",
      })
    }
  }

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3, 4].map((step) => (
        <div key={step} className="flex items-center">
          <div
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
              currentStep >= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
            )}
          >
            {currentStep > step ? <Check className="h-4 w-4" /> : step}
          </div>
          {step < 4 && <div className={cn("w-16 h-0.5 mx-2", currentStep > step ? "bg-primary" : "bg-muted")} />}
        </div>
      ))}
    </div>
  )

  const renderLocationSelection = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Select Location
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {locations.map((location) => (
          <div
            key={location.id}
            className={cn(
              "p-4 border rounded-lg cursor-pointer transition-colors",
              selectedLocation === location.id
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50",
            )}
            onClick={() => {
              setSelectedLocation(location.id)
              setBookingData((prev) => ({ ...prev, location_id: location.id }))
            }}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold">{location.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {location.address}, {location.city}, {location.state}
                </p>
                <p className="text-sm text-muted-foreground">{location.phone}</p>
              </div>
              {selectedLocation === location.id && <Check className="h-5 w-5 text-primary" />}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )

  const renderServiceSelection = () => (
    <div className="space-y-6">
      <Tabs defaultValue="treatments" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="treatments">Individual Treatments</TabsTrigger>
          <TabsTrigger value="packages">Packages</TabsTrigger>
        </TabsList>

        <TabsContent value="treatments" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {getLocationTreatments().map((treatment) => (
              <Card key={treatment.id} className="relative">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{treatment.name}</CardTitle>
                      {treatment.category && (
                        <Badge
                          variant="secondary"
                          className="mt-1"
                          style={{
                            backgroundColor: `${treatment.category.color}20`,
                            color: treatment.category.color,
                          }}
                        >
                          {treatment.category.name}
                        </Badge>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">${getTreatmentPrice(treatment)}</div>
                      <div className="text-sm text-muted-foreground">{getTreatmentDuration(treatment)} min</div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">{treatment.description}</p>
                  <Button
                    onClick={() => addTreatmentToBooking(treatment.id)}
                    className="w-full"
                    disabled={bookingData.selected_treatments.some((t) => t.treatment_id === treatment.id)}
                  >
                    {bookingData.selected_treatments.some((t) => t.treatment_id === treatment.id)
                      ? "Added"
                      : "Add to Booking"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="packages" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {packages.map((pkg) => {
              const locationPackage = pkg.locations.find((l) => l.location_id === selectedLocation)
              const packagePrice = locationPackage?.custom_price || pkg.total_price
              const individualTotal = pkg.treatments.reduce((sum, t) => {
                const treatment = treatments.find((tr) => tr.id === t.treatment_id)
                return sum + (treatment ? getTreatmentPrice(treatment) * t.quantity : 0)
              }, 0)
              const savings = individualTotal - packagePrice

              return (
                <Card key={pkg.id} className="relative">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <PackageIcon className="h-5 w-5" />
                          {pkg.name}
                        </CardTitle>
                        <Badge variant="outline" className="mt-1">
                          Expires in {pkg.expires_months} months
                        </Badge>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">${packagePrice}</div>
                        {savings > 0 && <div className="text-sm text-green-600">Save ${savings}</div>}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">{pkg.description}</p>
                    <div className="space-y-2 mb-4">
                      <h4 className="font-medium">Includes:</h4>
                      {pkg.treatments.map((t) => (
                        <div key={t.treatment_id} className="flex items-center gap-2 text-sm">
                          <Sparkles className="h-3 w-3" />
                          <span>
                            {t.treatment?.name} × {t.quantity}
                          </span>
                        </div>
                      ))}
                      {pkg.products.map((p) => (
                        <div key={p.product_id} className="flex items-center gap-2 text-sm">
                          <ShoppingBag className="h-3 w-3" />
                          <span>
                            {p.product?.name} × {p.quantity}
                          </span>
                        </div>
                      ))}
                    </div>
                    <Button
                      onClick={() => setBookingData((prev) => ({ ...prev, selected_package: pkg.id }))}
                      className="w-full"
                      variant={bookingData.selected_package === pkg.id ? "default" : "outline"}
                    >
                      {bookingData.selected_package === pkg.id ? "Selected" : "Select Package"}
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* Selected Treatments Summary */}
      {bookingData.selected_treatments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Selected Treatments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {bookingData.selected_treatments.map((selectedTreatment, index) => {
              const treatment = treatments.find((t) => t.id === selectedTreatment.treatment_id)
              if (!treatment) return null

              return (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-medium">{treatment.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        ${getTreatmentPrice(treatment)} • {getTreatmentDuration(treatment)} min
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => removeTreatmentFromBooking(index)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Add-ons */}
                  <div className="space-y-2">
                    <h5 className="text-sm font-medium">Available Add-ons:</h5>
                    {addons.map((addon) => (
                      <div key={addon.id} className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`addon-${index}-${addon.id}`}
                            checked={selectedTreatment.addons.includes(addon.id)}
                            onCheckedChange={() => toggleAddon(index, addon.id)}
                          />
                          <Label htmlFor={`addon-${index}-${addon.id}`} className="text-sm">
                            {addon.name} (+${addon.base_price})
                          </Label>
                        </div>
                        {addon.consent_required && selectedTreatment.addons.includes(addon.id) && (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                Consent Required
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Consent Required</DialogTitle>
                                <DialogDescription>{addon.name}</DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <p className="text-sm">{addon.consent_text}</p>
                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`consent-${addon.id}`}
                                    checked={consentGiven[addon.id] || false}
                                    onCheckedChange={(checked) =>
                                      setConsentGiven((prev) => ({ ...prev, [addon.id]: checked as boolean }))
                                    }
                                  />
                                  <Label htmlFor={`consent-${addon.id}`}>
                                    I understand and consent to this treatment
                                  </Label>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )

  const renderDateTimeSelection = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            Select Date & Time
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label>Appointment Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !bookingData.appointment_date && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {bookingData.appointment_date ? (
                    format(bookingData.appointment_date, "PPP")
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={bookingData.appointment_date || undefined}
                  onSelect={(date) => setBookingData((prev) => ({ ...prev, appointment_date: date || null }))}
                  disabled={(date) => date < new Date() || date < new Date("1900-01-01")}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Label>Appointment Time</Label>
            <Select
              value={bookingData.appointment_time}
              onValueChange={(value) => setBookingData((prev) => ({ ...prev, appointment_time: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select time" />
              </SelectTrigger>
              <SelectContent>
                {[
                  "9:00 AM",
                  "9:30 AM",
                  "10:00 AM",
                  "10:30 AM",
                  "11:00 AM",
                  "11:30 AM",
                  "12:00 PM",
                  "12:30 PM",
                  "1:00 PM",
                  "1:30 PM",
                  "2:00 PM",
                  "2:30 PM",
                  "3:00 PM",
                  "3:30 PM",
                  "4:00 PM",
                  "4:30 PM",
                  "5:00 PM",
                  "5:30 PM",
                ].map((time) => (
                  <SelectItem key={time} value={time}>
                    {time}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  )

  const renderClientInfo = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Client Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="first_name">First Name *</Label>
              <Input
                id="first_name"
                value={bookingData.client_info.first_name}
                onChange={(e) =>
                  setBookingData((prev) => ({
                    ...prev,
                    client_info: { ...prev.client_info, first_name: e.target.value },
                  }))
                }
                required
              />
            </div>
            <div>
              <Label htmlFor="last_name">Last Name *</Label>
              <Input
                id="last_name"
                value={bookingData.client_info.last_name}
                onChange={(e) =>
                  setBookingData((prev) => ({
                    ...prev,
                    client_info: { ...prev.client_info, last_name: e.target.value },
                  }))
                }
                required
              />
            </div>
          </div>
          <div>
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              value={bookingData.client_info.email}
              onChange={(e) =>
                setBookingData((prev) => ({
                  ...prev,
                  client_info: { ...prev.client_info, email: e.target.value },
                }))
              }
              required
            />
          </div>
          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              value={bookingData.client_info.phone}
              onChange={(e) =>
                setBookingData((prev) => ({
                  ...prev,
                  client_info: { ...prev.client_info, phone: e.target.value },
                }))
              }
            />
          </div>
          <div>
            <Label htmlFor="notes">Special Requests or Notes</Label>
            <Textarea
              id="notes"
              value={bookingData.client_info.notes}
              onChange={(e) =>
                setBookingData((prev) => ({
                  ...prev,
                  client_info: { ...prev.client_info, notes: e.target.value },
                }))
              }
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Booking Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Booking Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>Location:</span>
              <span className="font-medium">{locations.find((l) => l.id === selectedLocation)?.name}</span>
            </div>
            <div className="flex justify-between">
              <span>Date & Time:</span>
              <span className="font-medium">
                {bookingData.appointment_date && bookingData.appointment_time
                  ? `${format(bookingData.appointment_date, "PPP")} at ${bookingData.appointment_time}`
                  : "Not selected"}
              </span>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            {bookingData.selected_treatments.map((selectedTreatment, index) => {
              const treatment = treatments.find((t) => t.id === selectedTreatment.treatment_id)
              if (!treatment) return null

              return (
                <div key={index} className="space-y-1">
                  <div className="flex justify-between">
                    <span>{treatment.name}</span>
                    <span>${getTreatmentPrice(treatment)}</span>
                  </div>
                  {selectedTreatment.addons.map((addonId) => {
                    const addon = addons.find((a) => a.id === addonId)
                    if (!addon) return null
                    return (
                      <div key={addonId} className="flex justify-between text-sm text-muted-foreground ml-4">
                        <span>+ {addon.name}</span>
                        <span>+${addon.base_price}</span>
                      </div>
                    )
                  })}
                </div>
              )
            })}

            {bookingData.selected_package && (
              <div className="flex justify-between">
                <span>{packages.find((p) => p.id === bookingData.selected_package)?.name}</span>
                <span>
                  $
                  {packages
                    .find((p) => p.id === bookingData.selected_package)
                    ?.locations.find((l) => l.location_id === selectedLocation)?.custom_price ||
                    packages.find((p) => p.id === bookingData.selected_package)?.total_price}
                </span>
              </div>
            )}
          </div>

          <Separator />

          <div className="flex justify-between text-lg font-bold">
            <span>Total:</span>
            <span>${bookingData.total_amount}</span>
          </div>

          <div className="space-y-2">
            <Label>Payment Method</Label>
            <Select
              value={bookingData.payment_method}
              onValueChange={(value) => setBookingData((prev) => ({ ...prev, payment_method: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="card">Credit/Debit Card</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="gift_card">Gift Card</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  )

  const renderConfirmation = () => (
    <Card>
      <CardContent className="text-center py-12">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Check className="h-8 w-8 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Booking Confirmed!</h2>
        <p className="text-muted-foreground mb-6">
          Your appointment has been successfully booked. You will receive a confirmation email shortly.
        </p>
        <div className="space-y-2 text-left max-w-md mx-auto">
          <div className="flex justify-between">
            <span>Confirmation #:</span>
            <span className="font-medium">SPA-{Date.now()}</span>
          </div>
          <div className="flex justify-between">
            <span>Location:</span>
            <span className="font-medium">{locations.find((l) => l.id === selectedLocation)?.name}</span>
          </div>
          <div className="flex justify-between">
            <span>Date & Time:</span>
            <span className="font-medium">
              {bookingData.appointment_date && bookingData.appointment_time
                ? `${format(bookingData.appointment_date, "PPP")} at ${bookingData.appointment_time}`
                : ""}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Total:</span>
            <span className="font-medium">${bookingData.total_amount}</span>
          </div>
        </div>
        <Button className="mt-6" onClick={() => window.location.reload()}>
          Book Another Appointment
        </Button>
      </CardContent>
    </Card>
  )

  // Calculate total when data changes
  useEffect(() => {
    calculateTotal()
  }, [bookingData.selected_treatments, bookingData.selected_package, selectedLocation])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading booking system...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Book Your Spa Experience</h1>
            <p className="text-lg text-gray-600">Relax, rejuvenate, and restore your well-being</p>
          </div>

          {currentStep < 5 && renderStepIndicator()}

          <div className="bg-white rounded-lg shadow-lg p-6">
            {currentStep === 1 && renderLocationSelection()}
            {currentStep === 2 && renderServiceSelection()}
            {currentStep === 3 && renderDateTimeSelection()}
            {currentStep === 4 && renderClientInfo()}
            {currentStep === 5 && renderConfirmation()}

            {currentStep < 5 && (
              <div className="flex justify-between mt-8">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
                  disabled={currentStep === 1}
                >
                  Previous
                </Button>
                <Button
                  onClick={() => {
                    if (currentStep === 4) {
                      handleSubmitBooking()
                    } else {
                      setCurrentStep(Math.min(4, currentStep + 1))
                    }
                  }}
                  disabled={
                    (currentStep === 1 && !selectedLocation) ||
                    (currentStep === 2 &&
                      bookingData.selected_treatments.length === 0 &&
                      !bookingData.selected_package) ||
                    (currentStep === 3 && (!bookingData.appointment_date || !bookingData.appointment_time))
                  }
                >
                  {currentStep === 4 ? "Confirm Booking" : "Next"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
