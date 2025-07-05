"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Clock,
  DollarSign,
  Users,
  TrendingUp,
  Filter,
  Download,
  Star,
  Calendar,
  Activity,
  Zap,
  Heart,
  Sparkles,
  Shield,
} from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"

export default function TreatmentsPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterCategory, setFilterCategory] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Sample treatments data
  const treatments = [
    {
      id: 1,
      name: "LED Facial Treatment",
      category: "Facial",
      description: "Advanced LED light therapy for skin rejuvenation and acne treatment",
      duration: 60,
      basePrice: 150,
      status: "active",
      popularity: 95,
      bookings: 45,
      revenue: 6750,
      rating: 4.8,
      icon: Zap,
      color: "blue",
    },
    {
      id: 2,
      name: "HydraFacial MD",
      category: "Facial",
      description: "Deep cleansing, exfoliation, and hydration treatment",
      duration: 45,
      basePrice: 200,
      status: "active",
      popularity: 88,
      bookings: 38,
      revenue: 7600,
      rating: 4.9,
      icon: Heart,
      color: "pink",
    },
    {
      id: 3,
      name: "Microneedling",
      category: "Anti-Aging",
      description: "Collagen induction therapy for skin texture improvement",
      duration: 90,
      basePrice: 300,
      status: "active",
      popularity: 76,
      bookings: 22,
      revenue: 6600,
      rating: 4.7,
      icon: Sparkles,
      color: "purple",
    },
    {
      id: 4,
      name: "Chemical Peel",
      category: "Resurfacing",
      description: "Professional chemical exfoliation for skin renewal",
      duration: 30,
      basePrice: 120,
      status: "active",
      popularity: 82,
      bookings: 31,
      revenue: 3720,
      rating: 4.6,
      icon: Shield,
      color: "green",
    },
    {
      id: 5,
      name: "Laser Hair Removal",
      category: "Laser",
      description: "Permanent hair reduction using advanced laser technology",
      duration: 30,
      basePrice: 180,
      status: "active",
      popularity: 91,
      bookings: 52,
      revenue: 9360,
      rating: 4.8,
      icon: Zap,
      color: "orange",
    },
    {
      id: 6,
      name: "Botox Treatment",
      category: "Injectable",
      description: "Wrinkle reduction and prevention treatment",
      duration: 15,
      basePrice: 350,
      status: "active",
      popularity: 73,
      bookings: 18,
      revenue: 6300,
      rating: 4.9,
      icon: Star,
      color: "indigo",
    },
  ]

  const categories = ["All", "Facial", "Anti-Aging", "Resurfacing", "Laser", "Injectable"]

  const filteredTreatments = treatments.filter((treatment) => {
    const matchesSearch =
      treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      treatment.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = !filterCategory || filterCategory === "All" || treatment.category === filterCategory
    const matchesStatus = !filterStatus || treatment.status === filterStatus
    return matchesSearch && matchesCategory && matchesStatus
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="text-xs bg-green-100 text-green-800 border-green-200">Active</Badge>
      case "inactive":
        return <Badge className="text-xs bg-gray-100 text-gray-800 border-gray-200">Inactive</Badge>
      case "draft":
        return <Badge className="text-xs bg-yellow-100 text-yellow-800 border-yellow-200">Draft</Badge>
      default:
        return (
          <Badge variant="secondary" className="text-xs">
            {status}
          </Badge>
        )
    }
  }

  const getColorClasses = (color: string) => {
    const colorMap = {
      blue: "bg-blue-100 text-blue-600 border-blue-200",
      pink: "bg-pink-100 text-pink-600 border-pink-200",
      purple: "bg-purple-100 text-purple-600 border-purple-200",
      green: "bg-green-100 text-green-600 border-green-200",
      orange: "bg-orange-100 text-orange-600 border-orange-200",
      indigo: "bg-indigo-100 text-indigo-600 border-indigo-200",
    }
    return colorMap[color as keyof typeof colorMap] || "bg-gray-100 text-gray-600 border-gray-200"
  }

  const totalRevenue = treatments.reduce((sum, t) => sum + t.revenue, 0)
  const totalBookings = treatments.reduce((sum, t) => sum + t.bookings, 0)
  const avgRating = treatments.reduce((sum, t) => sum + t.rating, 0) / treatments.length

  return (
    <DashboardLayout currentPath="/treatments">
      <div className="space-y-4 md:space-y-6 lg:space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 md:text-2xl lg:text-3xl">Treatment Management</h1>
            <p className="text-sm text-gray-600 md:text-base">Manage your spa treatments and services</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="touch-target bg-transparent">
              <Download className="h-4 w-4 mr-2" />
              <span className="hidden md:inline">Export</span>
            </Button>
            <Button className="touch-target">
              <Plus className="h-4 w-4 mr-2" />
              Add Treatment
            </Button>
          </div>
        </div>

        {message && (
          <Alert variant={message.type === "error" ? "destructive" : "default"}>
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        {/* Search and Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search treatments..."
                  className="pl-10 touch-target"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
                <select
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm touch-target whitespace-nowrap"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  {categories.map((category) => (
                    <option key={category} value={category === "All" ? "" : category}>
                      {category}
                    </option>
                  ))}
                </select>
                <select
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm touch-target whitespace-nowrap"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="draft">Draft</option>
                </select>
                <Button variant="outline" size="sm" className="touch-target shrink-0 bg-transparent">
                  <Filter className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 lg:gap-6">
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">Total Treatments</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl">{treatments.length}</p>
                </div>
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Activity className="h-4 w-4 text-blue-600 md:h-5 md:w-5" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
                <TrendingUp className="h-3 w-3" />
                <span>+2 this month</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">Total Revenue</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl">${totalRevenue.toLocaleString()}</p>
                </div>
                <div className="p-2 bg-green-100 rounded-lg">
                  <DollarSign className="h-4 w-4 text-green-600 md:h-5 md:w-5" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
                <TrendingUp className="h-3 w-3" />
                <span>+15% this month</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">Total Bookings</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl">{totalBookings}</p>
                </div>
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Calendar className="h-4 w-4 text-purple-600 md:h-5 md:w-5" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
                <TrendingUp className="h-3 w-3" />
                <span>+8% this week</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-gray-600 md:text-sm">Avg Rating</p>
                  <p className="text-lg font-bold text-gray-900 md:text-2xl">{avgRating.toFixed(1)}</p>
                </div>
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Star className="h-4 w-4 text-yellow-600 md:h-5 md:w-5" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
                <TrendingUp className="h-3 w-3" />
                <span>+0.2 this month</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Treatments Content */}
        <Tabs defaultValue="grid" className="space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <TabsList className="grid w-full grid-cols-2 md:w-auto">
              <TabsTrigger value="grid" className="touch-target">
                Grid View
              </TabsTrigger>
              <TabsTrigger value="list" className="touch-target">
                List View
              </TabsTrigger>
            </TabsList>
            <div className="text-sm text-gray-600">
              Showing {filteredTreatments.length} of {treatments.length} treatments
            </div>
          </div>

          <TabsContent value="grid" className="space-y-4">
            {/* Grid Layout - Responsive */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredTreatments.map((treatment) => {
                const Icon = treatment.icon
                return (
                  <Card key={treatment.id} className="hover:shadow-lg transition-all duration-200 touch-manipulation">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className={`p-2 rounded-lg ${getColorClasses(treatment.color)}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(treatment.status)}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 touch-target">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit Treatment
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Users className="h-4 w-4 mr-2" />
                                View Bookings
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-red-600">
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                      <div>
                        <CardTitle className="text-base leading-tight">{treatment.name}</CardTitle>
                        <CardDescription className="text-sm mt-1 line-clamp-2">{treatment.description}</CardDescription>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-500">Duration</p>
                          <div className="flex items-center gap-1 font-medium">
                            <Clock className="h-3 w-3" />
                            <span>{treatment.duration} min</span>
                          </div>
                        </div>
                        <div>
                          <p className="text-gray-500">Price</p>
                          <div className="flex items-center gap-1 font-medium">
                            <DollarSign className="h-3 w-3" />
                            <span>${treatment.basePrice}</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">Popularity</span>
                          <span className="font-medium">{treatment.popularity}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div
                            className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                            style={{ width: `${treatment.popularity}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="p-2 bg-gray-50 rounded">
                          <p className="font-semibold text-gray-900">{treatment.bookings}</p>
                          <p className="text-gray-500">Bookings</p>
                        </div>
                        <div className="p-2 bg-gray-50 rounded">
                          <p className="font-semibold text-gray-900">${treatment.revenue.toLocaleString()}</p>
                          <p className="text-gray-500">Revenue</p>
                        </div>
                        <div className="p-2 bg-gray-50 rounded">
                          <div className="flex items-center justify-center gap-1">
                            <Star className="h-3 w-3 text-yellow-500 fill-current" />
                            <span className="font-semibold text-gray-900">{treatment.rating}</span>
                          </div>
                          <p className="text-gray-500">Rating</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>

          <TabsContent value="list" className="space-y-4">
            <Card>
              <CardContent className="p-0">
                {/* Mobile List Layout */}
                <div className="md:hidden">
                  {filteredTreatments.map((treatment, index) => {
                    const Icon = treatment.icon
                    return (
                      <div
                        key={treatment.id}
                        className={`p-4 ${index !== filteredTreatments.length - 1 ? "border-b" : ""}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg ${getColorClasses(treatment.color)} shrink-0`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h3 className="font-medium text-sm leading-tight">{treatment.name}</h3>
                                <p className="text-xs text-gray-600 mt-1">{treatment.category}</p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {getStatusBadge(treatment.status)}
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>

                            <p className="text-xs text-gray-600 line-clamp-2 mb-3">{treatment.description}</p>

                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3 text-gray-400" />
                                <span>{treatment.duration} min</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <DollarSign className="h-3 w-3 text-gray-400" />
                                <span>${treatment.basePrice}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Users className="h-3 w-3 text-gray-400" />
                                <span>{treatment.bookings} bookings</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Star className="h-3 w-3 text-yellow-500 fill-current" />
                                <span>{treatment.rating}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Desktop Table Layout */}
                <div className="hidden md:block">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-4 font-medium text-sm">Treatment</th>
                        <th className="text-left p-4 font-medium text-sm">Category</th>
                        <th className="text-left p-4 font-medium text-sm">Duration</th>
                        <th className="text-left p-4 font-medium text-sm">Price</th>
                        <th className="text-left p-4 font-medium text-sm">Bookings</th>
                        <th className="text-left p-4 font-medium text-sm">Revenue</th>
                        <th className="text-left p-4 font-medium text-sm">Rating</th>
                        <th className="text-left p-4 font-medium text-sm">Status</th>
                        <th className="text-left p-4 font-medium text-sm">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTreatments.map((treatment) => {
                        const Icon = treatment.icon
                        return (
                          <tr key={treatment.id} className="border-b hover:bg-gray-50 transition-colors">
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${getColorClasses(treatment.color)}`}>
                                  <Icon className="h-4 w-4" />
                                </div>
                                <div>
                                  <p className="font-medium text-sm">{treatment.name}</p>
                                  <p className="text-xs text-gray-600 line-clamp-1 max-w-[200px]">
                                    {treatment.description}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <Badge variant="outline" className="text-xs">
                                {treatment.category}
                              </Badge>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1 text-sm">
                                <Clock className="h-3 w-3 text-gray-400" />
                                <span>{treatment.duration} min</span>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1 text-sm font-medium">
                                <DollarSign className="h-3 w-3 text-gray-400" />
                                <span>${treatment.basePrice}</span>
                              </div>
                            </td>
                            <td className="p-4">
                              <p className="text-sm font-medium">{treatment.bookings}</p>
                            </td>
                            <td className="p-4">
                              <p className="text-sm font-medium">${treatment.revenue.toLocaleString()}</p>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1">
                                <Star className="h-3 w-3 text-yellow-500 fill-current" />
                                <span className="text-sm font-medium">{treatment.rating}</span>
                              </div>
                            </td>
                            <td className="p-4">{getStatusBadge(treatment.status)}</td>
                            <td className="p-4">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  <DropdownMenuItem>
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit Treatment
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <Users className="h-4 w-4 mr-2" />
                                    View Bookings
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem className="text-red-600">
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {filteredTreatments.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">No treatments found</p>
              <p className="text-sm text-gray-400 mb-6">Try adjusting your search or filters</p>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Treatment
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
