// Development mode detection and configuration
export const isDevelopmentMode = () => {
  // Detect if we're running in v0 environment
  if (typeof window !== 'undefined') {
    return window.location.hostname.includes('v0.dev') || 
           window.location.hostname.includes('localhost') ||
           process.env.NODE_ENV === 'development'
  }
  
  // Server-side detection
  return process.env.NODE_ENV === 'development' ||
         process.env.VERCEL_ENV === 'preview' ||
         !process.env.VERCEL_ENV
}

export const isV0Environment = () => {
  if (typeof window !== 'undefined') {
    return window.location.hostname.includes('v0.dev')
  }
  return false
}

// Mock user data for development
export const mockUsers = [
  {
    id: 'mock-admin-1',
    email: 'admin@jsospa.com',
    password: 'password123',
    full_name: 'Admin User',
    role: 'admin',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-manager-1',
    email: 'manager@jsospa.com',
    password: 'password123',
    full_name: 'Manager User',
    role: 'manager',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-staff-1',
    email: 'staff@jsospa.com',
    password: 'password123',
    full_name: 'Staff User',
    role: 'staff',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'mock-client-1',
    email: 'client@jsospa.com',
    password: 'password123',
    full_name: 'Client User',
    role: 'client',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

// Mock session storage for development
const MOCK_SESSION_KEY = 'mock-spa-session'

export const mockAuth = {
  // Sign in with mock credentials
  signIn: async (email: string, password: string) => {
    const user = mockUsers.find(u => 
      u.email.toLowerCase() === email.toLowerCase() && u.password === password
    )
    
    if (!user) {
      return { success: false, error: 'Invalid email or password' }
    }

    // Store mock session
    if (typeof window !== 'undefined') {
      const session = {
        user: { ...user },
        expires: Date.now() + (24 * 60 * 60 * 1000), // 24 hours
        created: Date.now()
      }
      localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(session))
    }

    return { success: true, user }
  },

  // Sign out
  signOut: async () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(MOCK_SESSION_KEY)
    }
  },

  // Get current session
  getCurrentUser: async () => {
    if (typeof window === 'undefined') {
      return { success: false, error: 'No session available server-side in mock mode' }
    }

    const sessionData = localStorage.getItem(MOCK_SESSION_KEY)
    if (!sessionData) {
      return { success: false, error: 'No active session' }
    }

    try {
      const session = JSON.parse(sessionData)
      
      // Check if session is expired
      if (Date.now() > session.expires) {
        localStorage.removeItem(MOCK_SESSION_KEY)
        return { success: false, error: 'Session expired' }
      }

      return { success: true, user: session.user }
    } catch (error) {
      localStorage.removeItem(MOCK_SESSION_KEY)
      return { success: false, error: 'Invalid session data' }
    }
  }
}

// Mock data generators
export const generateMockData = {
  locations: () => [
    {
      id: 'mock-loc-1',
      name: 'Downtown Spa',
      slug: 'downtown-spa',
      address: '123 Main St, City, State 12345',
      phone: '(555) 123-4567',
      is_active: true
    },
    {
      id: 'mock-loc-2',
      name: 'Uptown Wellness',
      slug: 'uptown-wellness',
      address: '456 Oak Ave, City, State 12345',
      phone: '(555) 987-6543',
      is_active: true
    }
  ],

  treatments: () => [
    {
      id: 'mock-treat-1',
      name: 'Swedish Massage',
      description: 'Relaxing full-body massage',
      duration: 60,
      price: 120.00,
      category: 'Massage',
      is_active: true
    },
    {
      id: 'mock-treat-2',
      name: 'Deep Tissue Massage',
      description: 'Therapeutic deep tissue work',
      duration: 90,
      price: 150.00,
      category: 'Massage',
      is_active: true
    },
    {
      id: 'mock-treat-3',
      name: 'Facial Treatment',
      description: 'Rejuvenating facial therapy',
      duration: 75,
      price: 100.00,
      category: 'Skincare',
      is_active: true
    }
  ],

  clients: () => [
    {
      id: 'mock-client-1',
      first_name: 'John',
      last_name: 'Doe',
      email: 'john.doe@email.com',
      phone: '(555) 111-2222',
      membership_type: 'premium',
      is_active: true
    },
    {
      id: 'mock-client-2',
      first_name: 'Jane',
      last_name: 'Smith',
      email: 'jane.smith@email.com',
      phone: '(555) 333-4444',
      membership_type: 'basic',
      is_active: true
    }
  ],

  appointments: () => [
    {
      id: 'mock-appt-1',
      client_name: 'John Doe',
      treatment_name: 'Swedish Massage',
      appointment_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      start_time: '10:00',
      duration: 60,
      status: 'confirmed',
      location_name: 'Downtown Spa'
    },
    {
      id: 'mock-appt-2',
      client_name: 'Jane Smith',
      treatment_name: 'Facial Treatment',
      appointment_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      start_time: '14:00',
      duration: 75,
      status: 'pending',
      location_name: 'Uptown Wellness'
    }
  ]
}
