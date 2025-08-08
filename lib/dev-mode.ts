// Environment detection utilities for development mode
export function isDevelopmentMode(): boolean {
  // Check if we're in v0 environment
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname
    if (hostname.includes('v0.dev') || hostname.includes('localhost') || hostname === '127.0.0.1') {
      return true
    }
  }
  
  // Check Node.js environment
  if (typeof process !== 'undefined') {
    return process.env.NODE_ENV === 'development' || 
           process.env.VERCEL_ENV === 'preview' ||
           !process.env.NODE_ENV
  }
  
  return false
}

export function isV0Environment(): boolean {
  if (typeof window !== 'undefined') {
    return window.location.hostname.includes('v0.dev')
  }
  return false
}

// Mock data generators for development
export const generateMockData = {
  locations: () => [
    {
      id: 'loc-1',
      name: 'Downtown Spa',
      slug: 'downtown-spa',
      address: '123 Main Street',
      city: 'Downtown',
      state: 'CA',
      zip_code: '90210',
      phone: '(555) 123-4567',
      email: 'downtown@jsospa.com',
      is_active: true,
      created_at: '2025-08-07T10:00:00Z',
      updated_at: '2025-08-07T10:00:00Z'
    },
    {
      id: 'loc-2',
      name: 'Suburban Serenity',
      slug: 'suburban-serenity',
      address: '789 Pine Road',
      city: 'Suburbs',
      state: 'CA',
      zip_code: '90211',
      phone: '(555) 345-6789',
      email: 'suburban@jsospa.com',
      is_active: true,
      created_at: '2025-08-07T11:00:00Z',
      updated_at: '2025-08-07T11:00:00Z'
    },
    {
      id: 'loc-3',
      name: 'Westside Wellness',
      slug: 'westside-wellness',
      address: '456 Oak Avenue',
      city: 'Westside',
      state: 'CA',
      zip_code: '90212',
      phone: '(555) 234-5678',
      email: 'westside@jsospa.com',
      is_active: true,
      created_at: '2025-08-07T12:00:00Z',
      updated_at: '2025-08-07T12:00:00Z'
    }
  ],

  treatments: () => [
    {
      id: 'treat-1',
      name: 'Swedish Massage',
      description: 'Relaxing full-body massage',
      duration: 60,
      price: 120,
      category: 'Massage',
      is_active: true
    },
    {
      id: 'treat-2',
      name: 'Deep Tissue Massage',
      description: 'Therapeutic deep muscle massage',
      duration: 90,
      price: 150,
      category: 'Massage',
      is_active: true
    },
    {
      id: 'treat-3',
      name: 'Facial Treatment',
      description: 'Rejuvenating facial therapy',
      duration: 75,
      price: 100,
      category: 'Facial',
      is_active: true
    }
  ],

  clients: () => [
    {
      id: 'client-1',
      name: 'Sarah Johnson',
      email: 'sarah@example.com',
      phone: '(555) 111-2222',
      created_at: '2025-08-01T10:00:00Z'
    },
    {
      id: 'client-2',
      name: 'Mike Chen',
      email: 'mike@example.com',
      phone: '(555) 333-4444',
      created_at: '2025-08-02T14:00:00Z'
    },
    {
      id: 'client-3',
      name: 'Emma Davis',
      email: 'emma@example.com',
      phone: '(555) 555-6666',
      created_at: '2025-08-03T09:00:00Z'
    }
  ],

  appointments: () => [
    {
      id: 'appt-1',
      client_name: 'Sarah Johnson',
      treatment_name: 'Swedish Massage',
      appointment_date: '2025-08-08',
      start_time: '10:00 AM',
      duration: 60,
      status: 'confirmed',
      location: 'Downtown Spa'
    },
    {
      id: 'appt-2',
      client_name: 'Mike Chen',
      treatment_name: 'Deep Tissue Massage',
      appointment_date: '2025-08-08',
      start_time: '2:00 PM',
      duration: 90,
      status: 'confirmed',
      location: 'Suburban Serenity'
    },
    {
      id: 'appt-3',
      client_name: 'Emma Davis',
      treatment_name: 'Facial Treatment',
      appointment_date: '2025-08-08',
      start_time: '4:00 PM',
      duration: 75,
      status: 'pending',
      location: 'Westside Wellness'
    }
  ]
}

// Mock user profiles for authentication
export const mockUsers = [
  {
    id: 'user-1',
    email: 'admin@jsospa.com',
    password: 'password123',
    full_name: 'Admin User',
    role: 'admin',
    is_active: true,
    created_at: '2025-08-01T00:00:00Z'
  },
  {
    id: 'user-2',
    email: 'manager@jsospa.com',
    password: 'password123',
    full_name: 'Manager User',
    role: 'manager',
    is_active: true,
    created_at: '2025-08-01T00:00:00Z'
  },
  {
    id: 'user-3',
    email: 'staff@jsospa.com',
    password: 'password123',
    full_name: 'Staff User',
    role: 'staff',
    is_active: true,
    created_at: '2025-08-01T00:00:00Z'
  },
  {
    id: 'user-4',
    email: 'client@jsospa.com',
    password: 'password123',
    full_name: 'Client User',
    role: 'client',
    is_active: true,
    created_at: '2025-08-01T00:00:00Z'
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
