// Development mode detection and mock data
export const isDevelopmentMode = (): boolean => {
  // Always return true in v0 environment
  if (typeof window !== "undefined") {
    return (
      window.location.hostname.includes("v0.dev") ||
      window.location.hostname === "localhost" ||
      process.env.NODE_ENV === "development"
    )
  }
  return process.env.NODE_ENV === "development" || true
}

export const isV0Environment = (): boolean => {
  if (typeof window !== "undefined") {
    return window.location.hostname.includes("v0.dev")
  }
  return true // Assume v0 environment by default
}

// Mock user data
export const mockUsers = [
  {
    id: "1",
    email: "admin@jsospa.com",
    password: "password123",
    role: "admin",
    full_name: "Admin User",
    is_active: true,
    created_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "2",
    email: "manager@jsospa.com",
    password: "password123",
    role: "manager",
    full_name: "Manager User",
    is_active: true,
    created_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "3",
    email: "staff@jsospa.com",
    password: "password123",
    role: "staff",
    full_name: "Staff User",
    is_active: true,
    created_at: "2024-01-01T00:00:00Z",
  },
]

// Mock locations data
export const mockLocations = [
  {
    id: "1",
    name: "Downtown Spa",
    slug: "downtown-spa",
    address: "123 Main St, Downtown",
    city: "New York",
    state: "NY",
    zip_code: "10001",
    phone: "(555) 123-4567",
    email: "downtown@jsospa.com",
    is_active: true,
    created_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "2",
    name: "Uptown Wellness",
    slug: "uptown-wellness",
    address: "456 Park Ave, Uptown",
    city: "New York",
    state: "NY",
    zip_code: "10002",
    phone: "(555) 234-5678",
    email: "uptown@jsospa.com",
    is_active: true,
    created_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "3",
    name: "Westside Retreat",
    slug: "westside-retreat",
    address: "789 West St, Westside",
    city: "New York",
    state: "NY",
    zip_code: "10003",
    phone: "(555) 345-6789",
    email: "westside@jsospa.com",
    is_active: false,
    created_at: "2024-01-01T00:00:00Z",
  },
]

// Mock appointments data
export const mockAppointments = [
  {
    id: "1",
    client_name: "Sarah Johnson",
    treatment: "Deep Tissue Massage",
    date: "2024-01-15",
    time: "10:00 AM",
    duration: 60,
    status: "confirmed",
    location_id: "1",
  },
  {
    id: "2",
    client_name: "Mike Chen",
    treatment: "Facial Treatment",
    date: "2024-01-15",
    time: "2:00 PM",
    duration: 90,
    status: "pending",
    location_id: "1",
  },
  {
    id: "3",
    client_name: "Emily Davis",
    treatment: "Hot Stone Massage",
    date: "2024-01-16",
    time: "11:00 AM",
    duration: 75,
    status: "confirmed",
    location_id: "2",
  },
]

// Mock dashboard stats - THIS WAS MISSING
export const mockStats = {
  todayAppointments: 8,
  weeklyRevenue: 12500,
  activeClients: 156,
  staffOnDuty: 12,
  monthlyGrowth: 15.3,
  popularTreatment: "Deep Tissue Massage",
  totalAppointments: 156,
  totalRevenue: 45230,
  monthlyRevenue: 12450,
  totalClients: 89,
  newClients: 7,
  averageRating: 4.8,
  completionRate: 94,
}

// Mock authentication functions
export const mockAuth = {
  signIn: async (email: string, password: string) => {
    console.log("🔐 Mock sign in attempt:", { email })

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    const user = mockUsers.find((u) => u.email === email && u.password === password)

    if (user) {
      const { password: _, ...userWithoutPassword } = user
      const session = {
        user: userWithoutPassword,
        access_token: `mock_token_${user.id}`,
        expires_at: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
      }

      // Store in localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem("mock_session", JSON.stringify(session))
      }

      console.log("✅ Mock sign in successful:", userWithoutPassword)
      return { success: true, user: userWithoutPassword, session }
    }

    console.log("❌ Mock sign in failed: Invalid credentials")
    return { success: false, error: "Invalid credentials" }
  },

  signOut: async () => {
    console.log("🔐 Mock sign out")

    if (typeof window !== "undefined") {
      localStorage.removeItem("mock_session")
    }

    return { success: true }
  },

  getSession: async () => {
    console.log("🔐 Mock get session")

    if (typeof window !== "undefined") {
      const sessionData = localStorage.getItem("mock_session")
      if (sessionData) {
        try {
          const session = JSON.parse(sessionData)

          // Check if session is expired
          if (session.expires_at && Date.now() > session.expires_at) {
            localStorage.removeItem("mock_session")
            console.log("❌ Mock session expired")
            return { success: false, error: "Session expired" }
          }

          console.log("✅ Mock session found:", session.user)
          return { success: true, user: session.user, session }
        } catch (error) {
          console.log("❌ Mock session parse error:", error)
          localStorage.removeItem("mock_session")
        }
      }
    }

    console.log("❌ Mock session not found")
    return { success: false, error: "No session found" }
  },
}

// Mock data generator
export const generateMockData = {
  locations: () => mockLocations,
  appointments: () => mockAppointments,
  users: () => mockUsers.map(({ password, ...user }) => user),
  stats: () => mockStats,
}
