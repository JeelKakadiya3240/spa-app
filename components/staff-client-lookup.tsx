"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Search, User, Phone, Mail, CreditCard, QrCode, MapPin, Calendar } from "lucide-react"
import { searchClients, staffLookupClient, type ClientProfile } from "@/lib/client-auth"

interface StaffClientLookupProps {
  onClientSelect?: (client: ClientProfile) => void
  selectedClient?: ClientProfile | null
  mode?: "search" | "lookup" | "both"
}

export function StaffClientLookup({ onClientSelect, selectedClient, mode = "both" }: StaffClientLookupProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [lookupValue, setLookupValue] = useState("")
  const [lookupType, setLookupType] = useState<"email" | "phone" | "membership" | "qr_code">("membership")
  const [searchResults, setSearchResults] = useState<ClientProfile[]>([])
  const [lookupResult, setLookupResult] = useState<ClientProfile | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showLookupDialog, setShowLookupDialog] = useState(false)

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim().length >= 2) {
        handleSearch()
      } else {
        setSearchResults([])
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleSearch = async () => {
    try {
      setLoading(true)
      setError(null)

      const result = await searchClients(searchQuery.trim(), 10)

      if (result.success) {
        setSearchResults(result.clients || [])
      } else {
        setError(result.error || "Search failed")
        setSearchResults([])
      }
    } catch (err) {
      console.error("Search error:", err)
      setError("Search failed")
      setSearchResults([])
    } finally {
      setLoading(false)
    }
  }

  const handleLookup = async () => {
    if (!lookupValue.trim()) return

    try {
      setLoading(true)
      setError(null)

      const result = await staffLookupClient(lookupValue.trim(), lookupType)

      if (result.success && result.client) {
        setLookupResult(result.client)
        if (onClientSelect) {
          onClientSelect(result.client)
        }
      } else {
        setError(result.error || "Client not found")
        setLookupResult(null)
      }
    } catch (err) {
      console.error("Lookup error:", err)
      setError("Lookup failed")
      setLookupResult(null)
    } finally {
      setLoading(false)
    }
  }

  const handleClientSelect = (client: ClientProfile) => {
    if (onClientSelect) {
      onClientSelect(client)
    }
  }

  const formatPhoneNumber = (phone: string) => {
    if (!phone) return ""
    const cleaned = phone.replace(/\D/g, "")
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`
    }
    return phone
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="space-y-6">
      {/* Search Section */}
      {(mode === "search" || mode === "both") && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Search Clients
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, phone, or membership number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {loading && searchQuery.trim() && (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
              </div>
            )}

            {searchResults.length > 0 && (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {searchResults.map((client) => (
                  <div
                    key={client.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedClient?.id === client.id ? "bg-primary/10 border-primary" : "hover:bg-muted/50"
                    }`}
                    onClick={() => handleClientSelect(client)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium">{getInitials(client.full_name)}</span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{client.full_name}</p>
                          <Badge variant="outline" className="text-xs">
                            {client.membership_number}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {client.email}
                          </span>
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {formatPhoneNumber(client.phone)}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {client.total_visits} visits
                          </span>
                          {client.last_visit && (
                            <span>Last visit: {new Date(client.last_visit).toLocaleDateString()}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {searchQuery.trim().length >= 2 && searchResults.length === 0 && !loading && (
              <div className="text-center py-8 text-muted-foreground">
                <User className="h-8 w-8 mx-auto mb-2" />
                <p>No clients found matching "{searchQuery}"</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Direct Lookup Section */}
      {(mode === "lookup" || mode === "both") && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" />
              Direct Lookup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Dialog open={showLookupDialog} onOpenChange={setShowLookupDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="flex-1 bg-transparent">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Membership #
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Lookup by Membership Number</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Input
                        placeholder="Enter membership number (JSO123456789)"
                        value={lookupValue}
                        onChange={(e) => {
                          setLookupValue(e.target.value.toUpperCase())
                          setLookupType("membership")
                        }}
                        onKeyPress={(e) => e.key === "Enter" && handleLookup()}
                      />
                    </div>
                    <Button onClick={handleLookup} disabled={loading || !lookupValue.trim()} className="w-full">
                      {loading ? "Looking up..." : "Find Client"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="flex-1 bg-transparent">
                    <QrCode className="h-4 w-4 mr-2" />
                    QR Code
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Lookup by QR Code</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Input
                        placeholder="Scan or enter QR code"
                        value={lookupValue}
                        onChange={(e) => {
                          setLookupValue(e.target.value)
                          setLookupType("qr_code")
                        }}
                        onKeyPress={(e) => e.key === "Enter" && handleLookup()}
                      />
                    </div>
                    <Button onClick={handleLookup} disabled={loading || !lookupValue.trim()} className="w-full">
                      {loading ? "Looking up..." : "Find Client"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="flex-1 bg-transparent">
                    <Mail className="h-4 w-4 mr-2" />
                    Email
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Lookup by Email</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Input
                        type="email"
                        placeholder="Enter email address"
                        value={lookupValue}
                        onChange={(e) => {
                          setLookupValue(e.target.value)
                          setLookupType("email")
                        }}
                        onKeyPress={(e) => e.key === "Enter" && handleLookup()}
                      />
                    </div>
                    <Button onClick={handleLookup} disabled={loading || !lookupValue.trim()} className="w-full">
                      {loading ? "Looking up..." : "Find Client"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="flex-1 bg-transparent">
                    <Phone className="h-4 w-4 mr-2" />
                    Phone
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Lookup by Phone</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Input
                        type="tel"
                        placeholder="Enter phone number"
                        value={lookupValue}
                        onChange={(e) => {
                          setLookupValue(e.target.value)
                          setLookupType("phone")
                        }}
                        onKeyPress={(e) => e.key === "Enter" && handleLookup()}
                      />
                    </div>
                    <Button onClick={handleLookup} disabled={loading || !lookupValue.trim()} className="w-full">
                      {loading ? "Looking up..." : "Find Client"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {/* Lookup Result */}
            {lookupResult && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-green-700">{getInitials(lookupResult.full_name)}</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{lookupResult.full_name}</p>
                      <Badge className="bg-green-100 text-green-800">Found</Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>#{lookupResult.membership_number}</span>
                      <span>{lookupResult.email}</span>
                      <span>{formatPhoneNumber(lookupResult.phone)}</span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleClientSelect(lookupResult)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    Select
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Selected Client Display */}
      {selectedClient && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Selected Client
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                <span className="text-lg font-medium">{getInitials(selectedClient.full_name)}</span>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-lg font-semibold">{selectedClient.full_name}</h3>
                  <Badge variant="outline">{selectedClient.membership_number}</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    {selectedClient.email}
                  </div>
                  <div className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {formatPhoneNumber(selectedClient.phone)}
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {selectedClient.total_visits} total visits
                  </div>
                  {selectedClient.last_visit && (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      Last visit: {new Date(selectedClient.last_visit).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error Display */}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
