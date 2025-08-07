import { NextRequest, NextResponse } from 'next/server'
import { validateEnvironment, testDatabaseConnection } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [DEBUG] Environment check endpoint called')
    
    // Check environment variables
    const envValidation = validateEnvironment()
    
    const checks = [
      {
        key: 'NEXT_PUBLIC_SUPABASE_URL',
        present: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        valid: isValidSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
        value: process.env.NEXT_PUBLIC_SUPABASE_URL,
        error: !process.env.NEXT_PUBLIC_SUPABASE_URL 
          ? 'Environment variable not set'
          : !isValidSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
          ? 'Invalid Supabase URL format'
          : undefined
      },
      {
        key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
        present: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        valid: isValidSupabaseKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
        value: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        error: !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
          ? 'Environment variable not set'
          : !isValidSupabaseKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
          ? 'Invalid key format (too short)'
          : undefined
      },
      {
        key: 'SUPABASE_SERVICE_ROLE_KEY',
        present: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
        valid: !process.env.SUPABASE_SERVICE_ROLE_KEY || isValidSupabaseKey(process.env.SUPABASE_SERVICE_ROLE_KEY),
        value: process.env.SUPABASE_SERVICE_ROLE_KEY,
        error: process.env.SUPABASE_SERVICE_ROLE_KEY && !isValidSupabaseKey(process.env.SUPABASE_SERVICE_ROLE_KEY)
          ? 'Invalid key format (too short)'
          : undefined
      }
    ]
    
    // Test database connection if environment is valid
    let testResults = null
    if (envValidation.isValid) {
      try {
        const connectionTest = await testDatabaseConnection()
        testResults = {
          success: connectionTest.success,
          error: connectionTest.error,
          details: connectionTest.details
        }
      } catch (error) {
        testResults = {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          details: { type: 'CONNECTION_ERROR' }
        }
      }
    }
    
    return NextResponse.json({
      success: true,
      checks,
      envValidation,
      testResults,
      recommendations: generateEnvironmentRecommendations(checks, testResults)
    })
    
  } catch (error) {
    console.error('❌ [DEBUG] Error in environment check:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      checks: [],
      envValidation: { isValid: false, missing: [], present: [] }
    }, { status: 500 })
  }
}

function isValidSupabaseUrl(url?: string): boolean {
  if (!url) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && parsed.hostname.includes('supabase.co')
  } catch {
    return false
  }
}

function isValidSupabaseKey(key?: string): boolean {
  return !!(key && key.length > 20 && key.includes('.'))
}

function generateEnvironmentRecommendations(checks: any[], testResults: any): string[] {
  const recommendations: string[] = []
  
  const urlCheck = checks.find(c => c.key === 'NEXT_PUBLIC_SUPABASE_URL')
  const anonKeyCheck = checks.find(c => c.key === 'NEXT_PUBLIC_SUPABASE_ANON_KEY')
  const serviceKeyCheck = checks.find(c => c.key === 'SUPABASE_SERVICE_ROLE_KEY')
  
  if (!urlCheck?.present) {
    recommendations.push('Add NEXT_PUBLIC_SUPABASE_URL to your .env.local file')
  } else if (!urlCheck?.valid) {
    recommendations.push('Fix NEXT_PUBLIC_SUPABASE_URL format - should be https://your-project.supabase.co')
  }
  
  if (!anonKeyCheck?.present) {
    recommendations.push('Add NEXT_PUBLIC_SUPABASE_ANON_KEY to your .env.local file')
  } else if (!anonKeyCheck?.valid) {
    recommendations.push('Check NEXT_PUBLIC_SUPABASE_ANON_KEY - it appears to be invalid')
  }
  
  if (!serviceKeyCheck?.present) {
    recommendations.push('Consider adding SUPABASE_SERVICE_ROLE_KEY for full functionality')
  } else if (!serviceKeyCheck?.valid) {
    recommendations.push('Check SUPABASE_SERVICE_ROLE_KEY - it appears to be invalid')
  }
  
  if (testResults && !testResults.success) {
    if (testResults.error?.includes('JSON')) {
      recommendations.push('JSON parsing error suggests invalid credentials or network issues')
      recommendations.push('Verify your Supabase project is active and credentials are correct')
    }
    if (testResults.error?.includes('relation') || testResults.error?.includes('does not exist')) {
      recommendations.push('Database tables not found - run the setup scripts to create required tables')
    }
  }
  
  if (recommendations.length === 0) {
    recommendations.push('Environment looks good! If you\'re still having issues, check your Supabase project status.')
  }
  
  return recommendations
}
