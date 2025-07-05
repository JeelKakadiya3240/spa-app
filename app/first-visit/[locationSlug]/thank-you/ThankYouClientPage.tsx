"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle, MapPin, Phone, Mail, Clock } from "lucide-react"

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
}

interface ThankYouClientPageProps {
  location: Location
  formId?: string
}

export default function ThankYouClientPage({ location, formId }: ThankYouClientPageProps) {
  const [formDetails, setFormDetails] = useState<any>(null)
  const [loading, setLoading] = useState(!!formId)

  useEffect(() => {
    if (formId) {
      // In a real implementation, you would fetch form details here
      // For now, we'll just set loading to false
      setTimeout(() => {
        setFormDetails({
          id: formId,
          total_amount: 0,
          treatment_count: 0,
          addon_count: 0,
          completed_at: new Date().toISOString(),
        })
        setLoading(false)
      }, 1000)
    }
  }, [formId])

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Card className="text-center">
            <CardHeader>
              <div className="flex justify-center mb-4">
                <CheckCircle className="h-16 w-16 text-green-500" />
              </div>
              <CardTitle className="text-2xl text-green-700">Thank You!</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <p className="text-lg text-gray-700 mb-2">Your first visit form has been successfully submitted.</p>
                <p className="text-gray-600">We look forward to seeing you at {location.name}!</p>
              </div>

              {loading && (
                <div className="flex justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              )}

              {formDetails && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Form Summary</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>Form ID: {formDetails.id}</p>
                    <p>Submitted: {new Date(formDetails.completed_at).toLocaleString()}</p>
                    {formDetails.treatment_count > 0 && <p>Treatments Selected: {formDetails.treatment_count}</p>}
                    {formDetails.addon_count > 0 && <p>Add-ons Selected: {formDetails.addon_count}</p>}
                  </div>
                </div>
              )}

              <div className="border-t pt-6">
                <h3 className="font-semibold text-gray-900 mb-4">Location Information</h3>
                <div className="space-y-3 text-left">
                  <div className="flex items-start space-x-3">
                    <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="font-medium">{location.name}</p>
                      <p className="text-gray-600">{location.address}</p>
                      <p className="text-gray-600">
                        {location.city}, {location.state} {location.zip_code}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <Phone className="h-5 w-5 text-gray-400" />
                    <a href={`tel:${location.phone}`} className="text-blue-600 hover:text-blue-800">
                      {location.phone}
                    </a>
                  </div>

                  <div className="flex items-center space-x-3">
                    <Mail className="h-5 w-5 text-gray-400" />
                    <a href={`mailto:${location.email}`} className="text-blue-600 hover:text-blue-800">
                      {location.email}
                    </a>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <Clock className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div className="text-left">
                    <p className="font-medium text-blue-900">What's Next?</p>
                    <p className="text-blue-700 text-sm mt-1">
                      Our team will review your form and contact you within 24 hours to schedule your appointment.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={() => (window.location.href = "/")} variant="outline">
                  Return to Home
                </Button>
                <Button onClick={() => window.print()} variant="outline">
                  Print Confirmation
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
