import { NextResponse } from "next/server"

export async function GET() {
  try {
    const requiredEnvVars = [
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
      "POSTGRES_URL",
      "POSTGRES_PRISMA_URL",
      "POSTGRES_URL_NON_POOLING",
      "POSTGRES_USER",
      "POSTGRES_PASSWORD",
      "POSTGRES_DATABASE",
      "POSTGRES_HOST",
    ]

    const missingVars: string[] = []
    const presentVars: string[] = []

    requiredEnvVars.forEach((varName) => {
      if (process.env[varName]) {
        presentVars.push(varName)
      } else {
        missingVars.push(varName)
      }
    })

    const allPresent = missingVars.length === 0
    const score = Math.round((presentVars.length / requiredEnvVars.length) * 100)

    return NextResponse.json({
      success: allPresent,
      message: allPresent
        ? "All required environment variables are set"
        : `Missing ${missingVars.length} required environment variables`,
      data: {
        score,
        total: requiredEnvVars.length,
        present: presentVars.length,
        missing: missingVars.length,
        missingVars: allPresent ? [] : missingVars,
        presentVars,
      },
    })
  } catch (error) {
    console.error("Environment check error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Environment check failed",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
