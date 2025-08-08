import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET() {
  try {
    const supabase = createClient()
    
    const tests = []
    
    // Test 1: Check Supabase client initialization
    tests.push({
      test: 'Supabase client initialization',
      success: !!supabase,
      details: 'Client created successfully'
    })

    // Test 2: Check environment variables
    tests.push({
      test: 'Environment variables',
      success: !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      details: {
        hasUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        urlPreview: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 30) + '...'
      }
    })

    // Test 3: Test auth service
    try {
      const { data: { user }, error } = await supabase.auth.getUser()
      tests.push({
        test: 'Auth service connection',
        success: !error,
        error: error?.message,
        hasUser: !!user
      })
    } catch (err) {
      tests.push({
        test: 'Auth service connection',
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      })
    }

    // Test 4: Test sample login
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: 'admin@jsospa.com',
        password: 'password123'
      })
      
      if (!authError && authData.user) {
        // Sign out immediately after test
        await supabase.auth.signOut()
      }
      
      tests.push({
        test: 'Sample login test',
        success: !authError,
        error: authError?.message,
        details: 'Tested admin@jsospa.com login'
      })
    } catch (err) {
      tests.push({
        test: 'Sample login test',
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      })
    }

    return NextResponse.json({
      success: true,
      tests
    })

  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Auth debug failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
