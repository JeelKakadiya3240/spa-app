"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Mail, Phone, QrCode, AlertTriangle, ArrowRight, HelpCircle } from "lucide-react"
import { verifyClientCredentials, findClientBy } from "@/lib/client-auth"
import { useRouter } from "next/navigation"

export default function ClientLoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  // Credentials tab state
  const [contactType, setContactType] = useState<"email" | "phone">("email")
  const [emailPhone, setEmailPhone] = useState("")
  const [membershipNumber, setMembershipNumber] = useState("")

  // QR code tab state
  const [qrCode, setQrCode] = useState("")

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    try {
      if (!emailPhone.trim()) {
        setError(`Please enter your ${contactType}`)
        return
      }

      if (!membershipNumber.trim()) {
        setError("Please enter your membership number")
        return
      }

      console.log("Attempting credentials login:", { emailPhone, contactType, membershipNumber })

      const result = await verifyClientCredentials(emailPhone.trim(), contactType, membershipNumber.trim())

      console.log("Login result:", result)

      if (result.success && result.client) {
        setSuccess(`Welcome back, ${result.client.full_name}!`)

        // Store client session (in a real app, you'd use proper session management)
        localStorage.setItem(
          "client_session",
          JSON.stringify({
            client: result.client,
            login_method: "credentials",
            expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          }),
        )

        // Redirect to client dashboard
        setTimeout(() => {
          router.push("/my-account")
        }, 1500)
      } else {
        setError(result.error || "Login failed")
      }
    } catch (error) {
      console.error("Login error:", error)
      setError("An unexpected error occurred. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleQRLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    try {
      if (!qrCode.trim()) {
        setError("Please enter or scan your QR code")
        return
      }

      console.log("Attempting QR login:", { qrCode })

      const result = await findClientBy(qrCode.trim(), "qr_code")

      console.log("QR login result:", result)

      if (result.success && result.client) {
        setSuccess(`Welcome back, ${result.client.full_name}!`)

        // Store client session
        localStorage.setItem(
          "client_session",
          JSON.stringify({
            client: result.client,
            login_method: "qr_code",
            expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          }),
        )

        // Redirect to client dashboard
        setTimeout(() => {
          router.push("/my-account")
        }, 1500)
      } else {
        setError(result.error || "QR code not found")
      }
    } catch (error) {
      console.error("QR login error:", error)
      setError("An unexpected error occurred. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gray-900">Client Portal</h1>
          <p className="text-gray-600">Access your treatments and packages</p>
        </div>

        {/* Login Card */}
        <Card className="w-full">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">Sign In to Your Account</CardTitle>
            <CardDescription>Choose your preferred login method</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Success Message */}
            {success && (
              <Alert className="mb-4 border-green-200 bg-green-50">
                <AlertTriangle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">{success}</AlertDescription>
              </Alert>
            )}

            {/* Error Message */}
            {error && (
              <Alert className="mb-4 border-red-200 bg-red-50">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">{error}</AlertDescription>
              </Alert>
            )}

            <Tabs defaultValue="credentials" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="credentials" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email/Phone + Membership
                </TabsTrigger>
                <TabsTrigger value="qr" className="flex items-center gap-2">
                  <QrCode className="h-4 w-4" />
                  QR Code
                </TabsTrigger>
              </TabsList>

              {/* Credentials Tab */}
              <TabsContent value="credentials" className="space-y-4">
                <form onSubmit={handleCredentialsLogin} className="space-y-4">
                  {/* Contact Information */}
                  <div className="space-y-3">
                    <Label className="text-base font-medium">Contact Information</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant={contactType === "email" ? "default" : "outline"}
                        onClick={() => setContactType("email")}
                        className="flex items-center gap-2"
                      >
                        <Mail className="h-4 w-4" />
                        Email
                      </Button>
                      <Button
                        type="button"
                        variant={contactType === "phone" ? "default" : "outline"}
                        onClick={() => setContactType("phone")}
                        className="flex items-center gap-2"
                      >
                        <Phone className="h-4 w-4" />
                        Phone
                      </Button>
                    </div>
                    <Input
                      type={contactType === "email" ? "email" : "tel"}
                      placeholder={contactType === "email" ? "Enter your email address" : "Enter your phone number"}
                      value={emailPhone}
                      onChange={(e) => setEmailPhone(e.target.value)}
                      className="w-full"
                    />
                  </div>

                  {/* Membership Number */}
                  <div className="space-y-2">
                    <Label htmlFor="membership" className="text-base font-medium">
                      Membership Number
                    </Label>
                    <Input
                      id="membership"
                      type="text"
                      placeholder="Enter your membership number"
                      value={membershipNumber}
                      onChange={(e) => setMembershipNumber(e.target.value.toUpperCase())}
                      className="w-full"
                    />
                    <p className="text-sm text-gray-500">Format: JSO123456789</p>
                  </div>

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Signing In..." : "Sign In"}
                    {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
                  </Button>
                </form>
              </TabsContent>

              {/* QR Code Tab */}
              <TabsContent value="qr" className="space-y-4">
                <form onSubmit={handleQRLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="qrcode" className="text-base font-medium">
                      QR Code
                    </Label>
                    <Input
                      id="qrcode"
                      type="text"
                      placeholder="Scan or enter your QR code"
                      value={qrCode}
                      onChange={(e) => setQrCode(e.target.value)}
                      className="w-full"
                    />
                    <p className="text-sm text-gray-500">Format: QR1234567890123</p>
                  </div>

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Signing In..." : "Sign In"}
                    {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Help Section */}
        <Card className="w-full">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <HelpCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-medium text-gray-900">Need Help?</h3>
                <p className="text-sm text-gray-600">
                  Contact our front desk for assistance with your login credentials or to create a new account.
                </p>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>📞 Phone: (555) 123-4567</p>
                  <p>✉️ Email: support@jsospa.com</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
