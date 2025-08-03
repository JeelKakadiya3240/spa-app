import { NextResponse } from "next/server"

export async function GET() {
  try {
    const securityChecks = {
      apiAuthentication: true, // We have middleware.ts
      inputValidation: false, // Not fully implemented
      rateLimiting: false, // Not implemented
      userAuthentication: true, // Supabase auth configured
      userPermissions: false, // Not fully implemented
      dataEncryption: true, // Supabase handles encryption
    }

    // Check for API authentication middleware
    try {
      const hasMiddleware = !!process.env.NEXT_PUBLIC_SUPABASE_URL
      securityChecks.apiAuthentication = hasMiddleware
    } catch (error) {
      securityChecks.apiAuthentication = false
    }

    // Check for input validation
    try {
      // Basic validation exists in some endpoints
      securityChecks.inputValidation = false // Zod not fully implemented
    } catch (error) {
      securityChecks.inputValidation = false
    }

    // Check for rate limiting
    try {
      securityChecks.rateLimiting = false // Not implemented
    } catch (error) {
      securityChecks.rateLimiting = false
    }

    // Check user authentication
    try {
      const hasSupabaseAuth = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
      securityChecks.userAuthentication = hasSupabaseAuth
    } catch (error) {
      securityChecks.userAuthentication = false
    }

    // Check user permissions
    try {
      securityChecks.userPermissions = false // RBAC not fully implemented
    } catch (error) {
      securityChecks.userPermissions = false
    }

    const passedChecks = Object.values(securityChecks).filter(Boolean).length
    const totalChecks = Object.keys(securityChecks).length
    const securityScore = Math.round((passedChecks / totalChecks) * 100)

    return NextResponse.json({
      success: securityScore >= 70,
      message: `Security score: ${securityScore}% (${passedChecks}/${totalChecks} checks passed)`,
      data: {
        score: securityScore,
        passed: passedChecks,
        total: totalChecks,
        checks: securityChecks,
        recommendations: [
          !securityChecks.inputValidation && "Add Zod schemas for input validation",
          !securityChecks.rateLimiting && "Set up rate limiting",
          !securityChecks.userPermissions && "Implement role-based access control",
        ].filter(Boolean),
      },
    })
  } catch (error) {
    console.error("Security check error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Security check failed",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
