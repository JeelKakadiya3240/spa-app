import { NextResponse } from "next/server"

export async function GET() {
  try {
    const environment = {
      supabase: {
        url: process.env.NEXT_PUBLIC_SUPABASE_URL ? "✅ Set" : "❌ Missing",
        anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "✅ Set" : "❌ Missing",
        serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ? "✅ Set" : "❌ Missing",
      },
      postgres: {
        url: process.env.POSTGRES_URL ? "✅ Set" : "❌ Missing",
        prismaUrl: process.env.POSTGRES_PRISMA_URL ? "✅ Set" : "❌ Missing",
        host: process.env.POSTGRES_HOST ? "✅ Set" : "❌ Missing",
        user: process.env.POSTGRES_USER ? "✅ Set" : "❌ Missing",
        password: process.env.POSTGRES_PASSWORD ? "✅ Set" : "❌ Missing",
        database: process.env.POSTGRES_DATABASE ? "✅ Set" : "❌ Missing",
      },
      nextjs: {
        nodeEnv: process.env.NODE_ENV || "development",
        vercelEnv: process.env.VERCEL_ENV || "development",
      },
    }

    const missingVars = []

    // Check critical environment variables
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) missingVars.push("NEXT_PUBLIC_SUPABASE_URL")
    if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) missingVars.push("NEXT_PUBLIC_SUPABASE_ANON_KEY")
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) missingVars.push("SUPABASE_SERVICE_ROLE_KEY")

    const score = missingVars.length === 0 ? 100 : Math.max(0, 100 - missingVars.length * 25)

    return NextResponse.json({
      success: true,
      data: environment,
      score,
      status: score >= 75 ? "healthy" : score >= 50 ? "warning" : "critical",
      missingVariables: missingVars,
      recommendations:
        missingVars.length > 0
          ? [
              "Add missing environment variables to .env.local",
              "Verify Supabase project configuration",
              "Check environment variable names for typos",
            ]
          : ["Environment configuration is complete"],
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to check environment",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
