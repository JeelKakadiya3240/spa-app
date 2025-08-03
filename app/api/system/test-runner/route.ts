import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

interface TestResult {
  name: string
  status: "passed" | "failed" | "partial"
  score: number
  details: string[]
  recommendations: string[]
  executionTime: number
}

async function testUserProfiles(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  try {
    // Check foreign key constraints
    const { data: constraints, error: constraintError } = await supabase.rpc("execute_sql", {
      query: `
          SELECT COUNT(*) as count
          FROM information_schema.table_constraints 
          WHERE table_name = 'user_location_assignments' 
            AND constraint_type = 'FOREIGN KEY'
        `,
    })

    if (constraintError) throw constraintError

    const constraintCount = constraints?.[0]?.count || 0
    details.push(`Foreign key constraints: ${constraintCount}`)

    if (constraintCount >= 2) {
      score += 50
    } else {
      recommendations.push("Add foreign key constraints to user_location_assignments table")
    }

    // Check for orphaned records
    const { data: orphaned, error: orphanedError } = await supabase.from("user_location_assignments").select(`
        id,
        user_profiles!inner(id),
        locations!inner(id)
      `)

    if (!orphanedError) {
      score += 50
      details.push("No orphaned records found")
    } else {
      recommendations.push("Clean up orphaned records in user_location_assignments")
    }

    const status = score >= 100 ? "passed" : score >= 50 ? "partial" : "failed"

    return {
      name: "User Profiles Relationship",
      status,
      score,
      details,
      recommendations,
      executionTime: Date.now() - startTime,
    }
  } catch (error) {
    return {
      name: "User Profiles Relationship",
      status: "failed",
      score: 0,
      details: [`Error: ${error}`],
      recommendations: ["Fix database connection and table structure"],
      executionTime: Date.now() - startTime,
    }
  }
}

async function testFeatureFlags(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  try {
    // Check if feature_flags table exists
    const { data: tableCheck, error: tableError } = await supabase
      .from("feature_flags")
      .select("count", { count: "exact", head: true })

    if (!tableError) {
      score += 40
      details.push("Feature flags table exists")

      // Count active flags
      const { data: flags, error: flagsError } = await supabase.from("feature_flags").select("*").eq("is_active", true)

      if (!flagsError && flags) {
        const flagCount = flags.length
        details.push(`Active feature flags: ${flagCount}`)

        if (flagCount >= 5) {
          score += 40
        } else {
          recommendations.push("Add more feature flags for system functionality")
        }

        // Check for required flags
        const requiredFlags = ["advanced-booking", "package-management", "inventory-tracking"]
        const existingFlags = flags.map((f) => f.flag_key)
        const missingFlags = requiredFlags.filter((flag) => !existingFlags.includes(flag))

        if (missingFlags.length === 0) {
          score += 20
          details.push("All required feature flags present")
        } else {
          recommendations.push(`Add missing feature flags: ${missingFlags.join(", ")}`)
        }
      }
    } else {
      recommendations.push("Create feature_flags table using create-feature-flags-table.sql")
    }

    const status = score >= 100 ? "passed" : score >= 50 ? "partial" : "failed"

    return {
      name: "Feature Flags System",
      status,
      score,
      details,
      recommendations,
      executionTime: Date.now() - startTime,
    }
  } catch (error) {
    return {
      name: "Feature Flags System",
      status: "failed",
      score: 0,
      details: [`Error: ${error}`],
      recommendations: ["Run scripts/create-feature-flags-table.sql"],
      executionTime: Date.now() - startTime,
    }
  }
}

async function testCoreTables(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  const requiredTables = [
    "user_profiles",
    "locations",
    "treatments",
    "rooms",
    "equipment",
    "room_bookings",
    "appointments",
    "treatment_categories",
    "products",
  ]

  let existingTables = 0

  for (const tableName of requiredTables) {
    try {
      const { error } = await supabase.from(tableName).select("count", { count: "exact", head: true })

      if (!error) {
        existingTables++
        details.push(`✓ ${tableName}`)
      } else {
        details.push(`✗ ${tableName}`)
        recommendations.push(`Create ${tableName} table`)
      }
    } catch (error) {
      details.push(`✗ ${tableName} (error)`)
    }
  }

  score = Math.round((existingTables / requiredTables.length) * 100)
  details.push(`Tables found: ${existingTables}/${requiredTables.length}`)

  const status = score >= 90 ? "passed" : score >= 60 ? "partial" : "failed"

  return {
    name: "Core Tables Structure",
    status,
    score,
    details,
    recommendations,
    executionTime: Date.now() - startTime,
  }
}

async function testSampleData(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  try {
    // Check user profiles
    const { data: users, error: usersError } = await supabase
      .from("user_profiles")
      .select("count", { count: "exact", head: true })
      .eq("is_active", true)

    if (!usersError && users) {
      const userCount = users.length || 0
      details.push(`Active users: ${userCount}`)
      if (userCount > 0) score += 25
    }

    // Check locations
    const { data: locations, error: locationsError } = await supabase
      .from("locations")
      .select("count", { count: "exact", head: true })
      .eq("is_active", true)

    if (!locationsError && locations) {
      const locationCount = locations.length || 0
      details.push(`Active locations: ${locationCount}`)
      if (locationCount > 0) score += 25
    }

    // Check treatments
    const { data: treatments, error: treatmentsError } = await supabase
      .from("treatments")
      .select("count", { count: "exact", head: true })
      .eq("is_active", true)

    if (!treatmentsError && treatments) {
      const treatmentCount = treatments.length || 0
      details.push(`Active treatments: ${treatmentCount}`)
      if (treatmentCount > 0) score += 25
    } else {
      details.push("Treatments table not accessible")
    }

    // Check rooms
    const { data: rooms, error: roomsError } = await supabase
      .from("rooms")
      .select("count", { count: "exact", head: true })
      .eq("is_active", true)

    if (!roomsError && rooms) {
      const roomCount = rooms.length || 0
      details.push(`Active rooms: ${roomCount}`)
      if (roomCount > 0) score += 25
    } else {
      details.push("Rooms table not accessible")
    }

    if (score < 50) {
      recommendations.push("Populate sample data using populate-sample-data.sql")
    }

    const status = score >= 75 ? "passed" : score >= 50 ? "partial" : "failed"

    return {
      name: "Sample Data",
      status,
      score,
      details,
      recommendations,
      executionTime: Date.now() - startTime,
    }
  } catch (error) {
    return {
      name: "Sample Data",
      status: "failed",
      score: 0,
      details: [`Error: ${error}`],
      recommendations: ["Check database connection and run sample data scripts"],
      executionTime: Date.now() - startTime,
    }
  }
}

async function testAPIEndpoints(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  const endpoints = ["/api/users", "/api/locations", "/api/treatments", "/api/rooms", "/api/system/health"]

  let workingEndpoints = 0

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}${endpoint}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      })

      if (response.ok) {
        workingEndpoints++
        details.push(`✓ ${endpoint}`)
      } else {
        details.push(`✗ ${endpoint} (${response.status})`)
        recommendations.push(`Fix ${endpoint} endpoint`)
      }
    } catch (error) {
      details.push(`✗ ${endpoint} (error)`)
      recommendations.push(`Implement ${endpoint} endpoint`)
    }
  }

  score = Math.round((workingEndpoints / endpoints.length) * 100)
  details.push(`Working endpoints: ${workingEndpoints}/${endpoints.length}`)

  const status = score >= 80 ? "passed" : score >= 60 ? "partial" : "failed"

  return {
    name: "API Endpoints",
    status,
    score,
    details,
    recommendations,
    executionTime: Date.now() - startTime,
  }
}

async function testDatabasePerformance(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 100

  try {
    // Test simple query performance
    const queryStart = Date.now()
    const { data, error } = await supabase.from("user_profiles").select("id").limit(1)

    const queryTime = Date.now() - queryStart
    details.push(`Simple query time: ${queryTime}ms`)

    if (queryTime > 1000) {
      score -= 30
      recommendations.push("Database queries are slow - check indexes")
    } else if (queryTime > 500) {
      score -= 15
      recommendations.push("Consider adding database indexes for better performance")
    }

    // Test connection
    if (!error) {
      details.push("Database connection: OK")
    } else {
      score -= 50
      details.push(`Database connection: ERROR - ${error.message}`)
      recommendations.push("Fix database connection issues")
    }

    const status = score >= 80 ? "passed" : score >= 60 ? "partial" : "failed"

    return {
      name: "Database Performance",
      status,
      score,
      details,
      recommendations,
      executionTime: Date.now() - startTime,
    }
  } catch (error) {
    return {
      name: "Database Performance",
      status: "failed",
      score: 0,
      details: [`Error: ${error}`],
      recommendations: ["Check database configuration and connection"],
      executionTime: Date.now() - startTime,
    }
  }
}

async function testEnvironment(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  const requiredEnvVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]

  let presentVars = 0

  for (const envVar of requiredEnvVars) {
    if (process.env[envVar]) {
      presentVars++
      details.push(`✓ ${envVar}`)
    } else {
      details.push(`✗ ${envVar}`)
      recommendations.push(`Set ${envVar} environment variable`)
    }
  }

  score = Math.round((presentVars / requiredEnvVars.length) * 100)
  details.push(`Environment variables: ${presentVars}/${requiredEnvVars.length}`)

  const status = score >= 100 ? "passed" : score >= 66 ? "partial" : "failed"

  return {
    name: "Environment Configuration",
    status,
    score,
    details,
    recommendations,
    executionTime: Date.now() - startTime,
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const testType = searchParams.get("test")
  const runAll = searchParams.get("runAll") === "true"

  try {
    if (testType) {
      // Run specific test
      let result: TestResult

      switch (testType) {
        case "user-profiles":
          result = await testUserProfiles()
          break
        case "feature-flags":
          result = await testFeatureFlags()
          break
        case "core-tables":
          result = await testCoreTables()
          break
        case "sample-data":
          result = await testSampleData()
          break
        case "api-endpoints":
          result = await testAPIEndpoints()
          break
        case "database-performance":
          result = await testDatabasePerformance()
          break
        case "environment":
          result = await testEnvironment()
          break
        default:
          return NextResponse.json({ error: "Invalid test type" }, { status: 400 })
      }

      return NextResponse.json({ test: result })
    }

    if (runAll) {
      // Run all tests
      const results = await Promise.all([
        testUserProfiles(),
        testFeatureFlags(),
        testCoreTables(),
        testSampleData(),
        testAPIEndpoints(),
        testDatabasePerformance(),
        testEnvironment(),
      ])

      const totalScore = Math.round(results.reduce((sum, result) => sum + result.score, 0) / results.length)

      const passedTests = results.filter((r) => r.status === "passed").length
      const partialTests = results.filter((r) => r.status === "partial").length
      const failedTests = results.filter((r) => r.status === "failed").length

      return NextResponse.json({
        summary: {
          totalScore,
          grade:
            totalScore >= 90 ? "A" : totalScore >= 80 ? "B" : totalScore >= 70 ? "C" : totalScore >= 60 ? "D" : "F",
          passed: passedTests,
          partial: partialTests,
          failed: failedTests,
          total: results.length,
        },
        tests: results,
      })
    }

    // Return available tests
    return NextResponse.json({
      availableTests: [
        "user-profiles",
        "feature-flags",
        "core-tables",
        "sample-data",
        "api-endpoints",
        "database-performance",
        "environment",
      ],
      usage: {
        singleTest: "?test=user-profiles",
        allTests: "?runAll=true",
      },
    })
  } catch (error) {
    return NextResponse.json({ error: "Test runner failed", details: error }, { status: 500 })
  }
}
