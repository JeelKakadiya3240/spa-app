"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Search,
  Plus,
  Users,
  Calendar,
  Package,
  Phone,
  Mail,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  User,
  CreditCard,
  Activity,
  Filter,
  MoreHorizontal,
  Edit,
  UserCheck,
  UserX,
} from "lucide-react"
import {
  getAllClients,
  searchClients,
  getClientById,
  getClientPackages,
  deactivateClient,
  reactivateClient,
  type ClientProfile,
  type ClientPackage,
  type ClientAppointment,
} from "@/lib/client-auth"
import { createClient } from "@/lib/supabase"
import { DashboardLayout } from "@/components/dashboard-layout"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ClientDetails {
  profile: ClientProfile
  packages: ClientPackage[]
  appointments: ClientAppointment[]
  stats: {
    totalPackages: number
    activePackages: number
    totalAppointments: number
    upcomingAppointments: number
    completedAppointments: number
    totalSpent: number
    lastVisit: string | null
  }
}

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientProfile[]>([])
  const [filteredClients, setFilteredClients] = useState<ClientProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedClient, setSelectedClient] = useState<ClientDetails | null>(null)
  const [clientDetailsOpen, setClientDetailsOpen] = useState(false)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [error, setError] = useState("")
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all")

  // Load clients on component mount
  useEffect(() => {
    loadClients()
  }, [])

  // Filter clients based on search term and status
  useEffect(() => {
    let filtered = clients

    // Filter by status
    if (filterStatus !== "all") {
      filtered = filtered.filter((client) => {
        if (filterStatus === "active") return client.is_active
        if (filterStatus === "inactive") return !client.is_active
        return true
      })
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (client) =>
          client.full_name?.toLowerCase().includes(term) ||
          client.email?.toLowerCase().includes(term) ||
          client.phone?.toLowerCase().includes(term) ||
          client.membership_number?.toLowerCase().includes(term),
      )
    }

    setFilteredClients(filtered)
  }, [clients, searchTerm, filterStatus])

  const loadClients = async () => {
    try {
      setLoading(true)
      setError("")
      const clientsData = await getAllClients()
      setClients(clientsData)
    } catch (error) {
      console.error("Error loading clients:", error)
      setError("Failed to load clients. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (term: string) => {
    setSearchTerm(term)
    if (term.trim()) {
      try {
        const searchResults = await searchClients(term)
        setClients(searchResults)
      } catch (error) {
        console.error("Error searching clients:", error)
        setError("Failed to search clients. Please try again.")
      }
    } else {
      loadClients()
    }
  }

  const fetchClientDetails = async (clientId: string): Promise<ClientDetails> => {
    const supabase = createClient()

    // Get client profile
    const client = await getClientById(clientId)
    if (!client) {
      throw new Error("Client not found")
    }

    // Get client packages
    const packages = await getClientPackages(clientId)

    // Get client appointments with treatment details
    const { data: appointments, error: appointmentsError } = await supabase
      .from("client_appointments")
      .select(
        `
        *,
        treatments (id, name),
        locations (id, name)
      `,
      )
      .eq("client_id", clientId)
      .order("appointment_date", { ascending: false })
      .limit(20)

    if (appointmentsError) {
      console.error("Error fetching client appointments:", appointmentsError)
      throw new Error(appointmentsError.message || "Failed to fetch client appointments")
    }

    // Calculate stats
    const totalPackages = packages.length
    const activePackages = packages.filter((pkg) => pkg.is_active && pkg.sessions_remaining > 0).length
    const totalAppointments = appointments?.length || 0
    const upcomingAppointments =
      appointments?.filter((apt) => new Date(apt.appointment_date) > new Date() && apt.status !== "cancelled").length ||
      0
    const completedAppointments = appointments?.filter((apt) => apt.status === "completed").length || 0
    const totalSpent = packages.reduce((sum, pkg) => sum + (pkg.amount_paid || 0), 0)
    const lastVisit =
      appointments?.find((apt) => apt.status === "completed")?.appointment_date || client.last_visit || null

    return {
      profile: client,
      packages,
      appointments: appointments || [],
      stats: {
        totalPackages,
        activePackages,
        totalAppointments,
        upcomingAppointments,
        completedAppointments,
        totalSpent,
        lastVisit,
      },
    }
  }

  const handleClientSelect = async (client: ClientProfile) => {
    try {
      setLoadingDetails(true)
      setClientDetailsOpen(true)
      const details = await fetchClientDetails(client.id!)
      setSelectedClient(details)
    } catch (error) {
      console.error("Error fetching client details:", error)
      setError("Failed to load client details. Please try again.")
      setClientDetailsOpen(false)
    } finally {
      setLoadingDetails(false)
    }
  }

  const handleDeactivateClient = async (clientId: string) => {
    try {
      await deactivateClient(clientId)
      await loadClients()
      setClientDetailsOpen(false)
      setSelectedClient(null)
    } catch (error) {
      console.error("Error deactivating client:", error)
      setError("Failed to deactivate client. Please try again.")
    }
  }

  const handleReactivateClient = async (clientId: string) => {
    try {
      await reactivateClient(clientId)
      await loadClients()
      setClientDetailsOpen(false)
      setSelectedClient(null)
    } catch (error) {
      console.error("Error reactivating client:", error)
      setError("Failed to reactivate client. Please try again.")
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      scheduled: { variant: "secondary" as const, label: "Scheduled" },
      confirmed: { variant: "default" as const, label: "Confirmed" },
      in_progress: { variant: "default" as const, label: "In Progress" },
      completed: { variant: "default" as const, label: "Completed" },
      cancelled: { variant: "destructive" as const, label: "Cancelled" },
      no_show: { variant: "destructive" as const, label: "No Show" },
    }

    const config = statusConfig[status as keyof typeof statusConfig] || {
      variant: "secondary" as const,
      label: status,
    }

    return (
      <Badge variant={config.variant} className="text-xs">
        {config.label}
      </Badge>
    )
  }

  // Calculate summary stats
  const totalClients = clients.length
  const activeClients = clients.filter((client) => client.is_active).length
  const inactiveClients = totalClients - activeClients
  const newClientsThisMonth = clients.filter((client) => {
    if (!client.created_at) return false
    const createdDate = new Date(client.created_at)
    const now = new Date()
    return createdDate.getMonth() === now.getMonth() && createdDate.getFullYear() === now.getFullYear()
  }).length

  return (
    <DashboardLayout>
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        {/* Header */}
        <div className="flex items-center justify-between space-y-2">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Clients</h2>
            <p className="text-muted-foreground">Manage your client database and view client details</p>
          </div>
          <div className="flex items-center space-x-2">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Client
            </Button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert className="border-red-200 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalClients}</div>
              <p className="text-xs text-muted-foreground">All registered clients</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Clients</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeClients}</div>
              <p className="text-xs text-muted-foreground">Currently active</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Inactive Clients</CardTitle>
              <XCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{inactiveClients}</div>
              <p className="text-xs text-muted-foreground">Currently inactive</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">New This Month</CardTitle>
              <Activity className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{newClientsThisMonth}</div>
              <p className="text-xs text-muted-foreground">New registrations</p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Client Directory</CardTitle>
            <CardDescription>Search and filter your client database</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search clients by name, email, phone, or membership number..."
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Button
                  variant={filterStatus === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterStatus("all")}
                >
                  All
                </Button>
                <Button
                  variant={filterStatus === "active" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterStatus("active")}
                >
                  Active
                </Button>
                <Button
                  variant={filterStatus === "inactive" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterStatus("inactive")}
                >
                  Inactive
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Clients List */}
        <Card>
          <CardHeader>
            <CardTitle>Clients ({filteredClients.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading clients...</p>
                </div>
              </div>
            ) : filteredClients.length === 0 ? (
              <div className="text-center py-8">
                <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No clients found</h3>
                <p className="text-muted-foreground mb-4">
                  {searchTerm ? "Try adjusting your search criteria" : "Get started by adding your first client"}
                </p>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Client
                </Button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredClients.map((client) => (
                  <Card
                    key={client.id}
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => handleClientSelect(client)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-base">{client.full_name}</CardTitle>
                            <CardDescription className="text-sm">{client.membership_number}</CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant={client.is_active ? "default" : "secondary"}>
                            {client.is_active ? "Active" : "Inactive"}
                          </Badge>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem onClick={(e) => e.stopPropagation()}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit Client
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {client.is_active ? (
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleDeactivateClient(client.id!)
                                  }}
                                  className="text-red-600"
                                >
                                  <UserX className="mr-2 h-4 w-4" />
                                  Deactivate
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleReactivateClient(client.id!)
                                  }}
                                  className="text-green-600"
                                >
                                  <UserCheck className="mr-2 h-4 w-4" />
                                  Reactivate
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2">
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Mail className="mr-2 h-3 w-3" />
                          {client.email}
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Phone className="mr-2 h-3 w-3" />
                          {client.phone}
                        </div>
                        {client.last_visit && (
                          <div className="flex items-center text-sm text-muted-foreground">
                            <Clock className="mr-2 h-3 w-3" />
                            Last visit: {formatDate(client.last_visit)}
                          </div>
                        )}
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Activity className="mr-2 h-3 w-3" />
                          {client.total_visits || 0} total visits
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Client Details Dialog */}
        <Dialog open={clientDetailsOpen} onOpenChange={setClientDetailsOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle className="flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>{selectedClient?.profile.full_name}</span>
                <Badge variant={selectedClient?.profile.is_active ? "default" : "secondary"}>
                  {selectedClient?.profile.is_active ? "Active" : "Inactive"}
                </Badge>
              </DialogTitle>
              <DialogDescription>
                Member since {selectedClient?.profile.created_at && formatDate(selectedClient.profile.created_at)}
              </DialogDescription>
            </DialogHeader>

            {loadingDetails ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading client details...</p>
                </div>
              </div>
            ) : selectedClient ? (
              <ScrollArea className="max-h-[70vh]">
                <div className="space-y-6">
                  {/* Client Info */}
                  <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Contact Information</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{selectedClient.profile.email}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{selectedClient.profile.phone}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <CreditCard className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{selectedClient.profile.membership_number}</span>
                        </div>
                        {selectedClient.profile.date_of_birth && (
                          <div className="flex items-center space-x-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">Born {formatDate(selectedClient.profile.date_of_birth)}</span>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Client Statistics</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Total Packages:</span>
                          <span className="text-sm font-medium">{selectedClient.stats.totalPackages}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Active Packages:</span>
                          <span className="text-sm font-medium">{selectedClient.stats.activePackages}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Total Appointments:</span>
                          <span className="text-sm font-medium">{selectedClient.stats.totalAppointments}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Completed:</span>
                          <span className="text-sm font-medium">{selectedClient.stats.completedAppointments}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Total Spent:</span>
                          <span className="text-sm font-medium">{formatCurrency(selectedClient.stats.totalSpent)}</span>
                        </div>
                        {selectedClient.stats.lastVisit && (
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Last Visit:</span>
                            <span className="text-sm font-medium">{formatDate(selectedClient.stats.lastVisit)}</span>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Tabs for Packages and Appointments */}
                  <Tabs defaultValue="packages" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="packages" className="flex items-center space-x-2">
                        <Package className="h-4 w-4" />
                        <span>Packages ({selectedClient.packages.length})</span>
                      </TabsTrigger>
                      <TabsTrigger value="appointments" className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4" />
                        <span>Appointments ({selectedClient.appointments.length})</span>
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="packages" className="space-y-4">
                      {selectedClient.packages.length === 0 ? (
                        <div className="text-center py-8">
                          <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                          <p className="text-muted-foreground">No packages found</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {selectedClient.packages.map((pkg) => (
                            <Card key={pkg.id}>
                              <CardContent className="pt-4">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <h4 className="font-medium">Package #{pkg.id.slice(-8)}</h4>
                                    <p className="text-sm text-muted-foreground">
                                      Purchased {formatDate(pkg.purchase_date)}
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    <Badge variant={pkg.is_active ? "default" : "secondary"}>
                                      {pkg.is_active ? "Active" : "Inactive"}
                                    </Badge>
                                    <p className="text-sm text-muted-foreground mt-1">
                                      {formatCurrency(pkg.amount_paid)}
                                    </p>
                                  </div>
                                </div>
                                <Separator className="my-3" />
                                <div className="grid grid-cols-3 gap-4 text-sm">
                                  <div>
                                    <p className="text-muted-foreground">Total Sessions</p>
                                    <p className="font-medium">{pkg.sessions_total}</p>
                                  </div>
                                  <div>
                                    <p className="text-muted-foreground">Used</p>
                                    <p className="font-medium">{pkg.sessions_used}</p>
                                  </div>
                                  <div>
                                    <p className="text-muted-foreground">Remaining</p>
                                    <p className="font-medium">{pkg.sessions_remaining}</p>
                                  </div>
                                </div>
                                {pkg.expiry_date && (
                                  <div className="mt-3 pt-3 border-t">
                                    <p className="text-sm text-muted-foreground">
                                      Expires: {formatDate(pkg.expiry_date)}
                                    </p>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="appointments" className="space-y-4">
                      {selectedClient.appointments.length === 0 ? (
                        <div className="text-center py-8">
                          <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                          <p className="text-muted-foreground">No appointments found</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {selectedClient.appointments.map((appointment) => (
                            <Card key={appointment.id}>
                              <CardContent className="pt-4">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <h4 className="font-medium">
                                      {(appointment as any).treatments?.name || "Treatment"}
                                    </h4>
                                    <p className="text-sm text-muted-foreground">
                                      {formatDateTime(appointment.appointment_date)}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                      {(appointment as any).locations?.name || "Location"}
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    {getStatusBadge(appointment.status)}
                                    <p className="text-sm text-muted-foreground mt-1">{appointment.duration} min</p>
                                  </div>
                                </div>
                                {appointment.notes && (
                                  <div className="mt-3 pt-3 border-t">
                                    <p className="text-sm text-muted-foreground">Notes:</p>
                                    <p className="text-sm">{appointment.notes}</p>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </div>
              </ScrollArea>
            ) : null}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
