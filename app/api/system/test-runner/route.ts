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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const testType = searchParams.get("test")
  const runAll = searchParams.get("runAll") === "true"

  try {
    if (runAll) {
      const tests = await runAllTests()
      const summary = calculateSummary(tests)
      return NextResponse.json({ tests, summary })
    } else if (testType) {
      const test = await runSingleTest(testType)
      return NextResponse.json({ test })
    } else {
      return NextResponse.json({ error: "No test specified" }, { status: 400 })
    }
  } catch (error) {
    console.error("Test runner error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

async function runAllTests(): Promise<TestResult[]> {
  const tests = [
    await testUserProfilesRelationship(),
    await testFeatureFlagsSystem(),
    await testCoreTablesStructure(),
    await testSampleData(),
    await testAPIEndpoints(),
    await testDatabasePerformance(),
    await testEnvironmentConfiguration(),
  ]

  return tests
}

async function runSingleTest(testType: string): Promise<TestResult> {
  switch (testType) {
    case "user-profiles":
    case "user-profiles-relationship":
      return await testUserProfilesRelationship()
    case "feature-flags":
    case "feature-flags-system":
      return await testFeatureFlagsSystem()
    case "core-tables":
    case "core-tables-structure":
      return await testCoreTablesStructure()
    case "sample-data":
      return await testSampleData()
    case "api-endpoints":
      return await testAPIEndpoints()
    case "database-performance":
      return await testDatabasePerformance()
    case "environment":
    case "environment-configuration":
      return await testEnvironmentConfiguration()
    default:
      throw new Error(`Unknown test type: ${testType}`)
  }
}

async function testUserProfilesRelationship(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  try {
    // Test 1: Check if user_profiles table exists
    const { data: userProfilesTable, error: userProfilesError } = await supabase
      .from("user_profiles")
      .select("count", { count: "exact", head: true })

    if (userProfilesError) {
      details.push("❌ user_profiles table not accessible")
      recommendations.push("Create user_profiles table with proper structure")
    } else {
      details.push("✅ user_profiles table exists and accessible")
      score += 25
    }

    // Test 2: Check if locations table exists
    const { data: locationsTable, error: locationsError } = await supabase
      .from("locations")
      .select("count", { count: "exact", head: true })

    if (locationsError) {
      details.push("❌ locations table not accessible")
      recommendations.push("Create locations table with proper structure")
    } else {
      details.push("✅ locations table exists and accessible")
      score += 25
    }

    // Test 3: Check if user_location_assignments table exists
    const { data: assignmentsTable, error: assignmentsError } = await supabase
      .from("user_location_assignments")
      .select("count", { count: "exact", head: true })

    if (assignmentsError) {
      details.push("❌ user_location_assignments table not accessible")
      recommendations.push("Create user_location_assignments table with foreign key constraints")
    } else {
      details.push("✅ user_location_assignments table exists and accessible")
      score += 25
    }

    // Test 4: Check for foreign key constraints
    const { data: constraints } = await supabase.rpc("exec_sql", {
      sql: `
        SELECT COUNT(*) as constraint_count
        FROM information_schema.table_constraints 
        WHERE table_name = 'user_location_assignments' 
        AND constraint_type = 'FOREIGN KEY'
      `,
    })

    if (constraints && constraints[0]?.constraint_count >= 2) {
      details.push("✅ Foreign key constraints properly configured")
      score += 25
    } else {
      details.push("❌ Missing or incomplete foreign key constraints")
      recommendations.push("Add foreign key constraints between user_location_assignments and related tables")
    }

    const executionTime = Date.now() - startTime
    const status = score >= 90 ? "passed" : score >= 50 ? "partial" : "failed"

    return {
      name: "User Profiles Relationship",
      status,
      score,
      details,
      recommendations,
      executionTime,
    }
  } catch (error) {
    const executionTime = Date.now() - startTime
    return {
      name: "User Profiles Relationship",
      status: "failed",
      score: 0,
      details: [`❌ Error: ${error instanceof Error ? error.message : "Unknown error"}`],
      recommendations: ["Fix database connection and table structure"],
      executionTime,
    }
  }
}

async function testFeatureFlagsSystem(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  try {
    // Test 1: Check if feature_flags table exists
    const { data: flagsTable, error: flagsError } = await supabase
      .from("feature_flags")
      .select("count", { count: "exact", head: true })

    if (flagsError) {
      details.push("❌ feature_flags table not accessible")
      recommendations.push("Create feature_flags table using create-feature-flags-table.sql")
    } else {
      details.push("✅ feature_flags table exists")
      score += 30
    }

    // Test 2: Check for active feature flags
    const { data: activeFlags, error: activeFlagsError } = await supabase
      .from("feature_flags")
      .select("name, is_enabled")
      .eq("is_enabled", true)

    if (activeFlagsError) {
      details.push("❌ Cannot query active feature flags")
    } else if (activeFlags && activeFlags.length >= 3) {
      details.push(`✅ Active feature flags: ${activeFlags.length}`)
      score += 35
    } else {
      details.push(`⚠️ Only ${activeFlags?.length || 0} active feature flags`)
      recommendations.push("Add missing feature flags: advanced-booking, package-management, inventory-tracking")
    }

    // Test 3: Check for helper function
    try {
      const { data: helperTest } = await supabase.rpc("is_feature_enabled", {
        feature_name: "advanced-booking",
        user_role: "admin",
      })

      if (helperTest !== null) {
        details.push("✅ is_feature_enabled() helper function working")
        score += 35
      } else {
        details.push("❌ is_feature_enabled() helper function not working")
        recommendations.push("Create is_feature_enabled() database function")
      }
    } catch (error) {
      details.push("❌ is_feature_enabled() helper function missing")
      recommendations.push("Create is_feature_enabled() database function")
    }

    const executionTime = Date.now() - startTime
    const status = score >= 90 ? "passed" : score >= 50 ? "partial" : "failed"

    return {
      name: "Feature Flags System",
      status,
      score,
      details,
      recommendations,
      executionTime,
    }
  } catch (error) {
    const executionTime = Date.now() - startTime
    return {
      name: "Feature Flags System",
      status: "failed",
      score: 0,
      details: [`❌ Error: ${error instanceof Error ? error.message : "Unknown error"}`],
      recommendations: ["Create feature flags system using create-feature-flags-table.sql"],
      executionTime,
    }
  }
}

async function testCoreTablesStructure(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  const coreTables = [
    "user_profiles",
    "locations",
    "treatments",
    "rooms",
    "equipment",
    "room_bookings",
    "appointments",
    "products",
    "client_profiles",
  ]

  let accessibleTables = 0

  for (const tableName of coreTables) {
    try {
      const { error } = await supabase.from(tableName).select("count", { count: "exact", head: true })

      if (error) {
        details.push(`❌ ${tableName}`)
      } else {
        details.push(`✅ ${tableName}`)
        accessibleTables++
      }
    } catch (error) {
      details.push(`❌ ${tableName}`)
    }
  }

  score = Math.round((accessibleTables / coreTables.length) * 100)
  details.push(`Tables found: ${accessibleTables}/${coreTables.length}`)

  if (score < 70) {
    recommendations.push("Run database setup scripts to create missing tables")
    recommendations.push("Check database connection and permissions")
  }

  const executionTime = Date.now() - startTime
  const status = score >= 90 ? "passed" : score >= 50 ? "partial" : "failed"

  return {
    name: "Core Tables Structure",
    status,
    score,
    details,
    recommendations,
    executionTime,
  }
}

async function testSampleData(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  try {
    // Test user profiles
    const { data: users, error: usersError } = await supabase
      .from("user_profiles")
      .select("count", { count: "exact", head: true })

    if (!usersError && users && users.length > 0) {
      details.push(`✅ Users: ${users.length} records`)
      score += 25
    } else {
      details.push("❌ No user profiles found")
      recommendations.push("Populate sample data using populate-sample-data.sql")
    }

    // Test locations
    const { data: locations, error: locationsError } = await supabase
      .from("locations")
      .select("count", { count: "exact", head: true })

    if (!locationsError && locations && locations.length > 0) {
      details.push(`✅ Locations: ${locations.length} records`)
      score += 25
    } else {
      details.push("❌ No locations found")
    }

    // Test treatments
    const { data: treatments, error: treatmentsError } = await supabase
      .from("treatments")
      .select("count", { count: "exact", head: true })

    if (!treatmentsError && treatments && treatments.length > 0) {
      details.push(`✅ Treatments: ${treatments.length} records`)
      score += 25
    } else {
      details.push("❌ Treatments table not accessible")
    }

    // Test rooms
    const { data: rooms, error: roomsError } = await supabase
      .from("rooms")
      .select("count", { count: "exact", head: true })

    if (!roomsError && rooms && rooms.length > 0) {
      details.push(`✅ Rooms: ${rooms.length} records`)
      score += 25
    } else {
      details.push("❌ Rooms table not accessible")
    }

    const executionTime = Date.now() - startTime
    const status = score >= 70 ? "passed" : score >= 40 ? "partial" : "failed"

    return {
      name: "Sample Data",
      status,
      score,
      details,
      recommendations,
      executionTime,
    }
  } catch (error) {
    const executionTime = Date.now() - startTime
    return {
      name: "Sample Data",
      status: "failed",
      score: 0,
      details: [`❌ Error: ${error instanceof Error ? error.message : "Unknown error"}`],
      recommendations: ["Populate sample data using populate-sample-data.sql"],
      executionTime,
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
        details.push(`✅ ${endpoint}`)
        workingEndpoints++
      } else {
        details.push(`❌ ${endpoint} (${response.status})`)
      }
    } catch (error) {
      details.push(`❌ ${endpoint} (error)`)
    }
  }

  score = Math.round((workingEndpoints / endpoints.length) * 100)
  details.push(`Working endpoints: ${workingEndpoints}/${endpoints.length}`)

  if (score < 60) {
    recommendations.push("Implement /api/users endpoint")
    recommendations.push("Implement /api/locations endpoint")
    recommendations.push("Implement /api/treatments endpoint")
    recommendations.push("Implement /api/rooms endpoint")
    recommendations.push("Implement /api/system/health endpoint")
  }

  const executionTime = Date.now() - startTime
  const status = score >= 80 ? "passed" : score >= 50 ? "partial" : "failed"

  return {
    name: "API Endpoints",
    status,
    score,
    details,
    recommendations,
    executionTime,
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
    await supabase.from("user_profiles").select("count", { count: "exact", head: true })
    const queryTime = Date.now() - queryStart

    if (queryTime < 100) {
      details.push(`✅ Simple query time: ${queryTime}ms`)
    } else if (queryTime < 500) {
      details.push(`⚠️ Simple query time: ${queryTime}ms`)
      score -= 20
    } else {
      details.push(`❌ Simple query time: ${queryTime}ms`)
      score -= 40
      recommendations.push("Optimize database queries and add indexes")
    }

    // Test database connection
    const connectionStart = Date.now()
    const { error } = await supabase.from("user_profiles").select("id").limit(1)
    const connectionTime = Date.now() - connectionStart

    if (error) {
      details.push("❌ Database connection failed")
      score -= 50
      recommendations.push("Fix database connection issues")
    } else {
      details.push(`✅ Database connection: OK`)
    }

    const executionTime = Date.now() - startTime
    const status = score >= 90 ? "passed" : score >= 70 ? "partial" : "failed"

    return {
      name: "Database Performance",
      status,
      score,
      details,
      recommendations,
      executionTime,
    }
  } catch (error) {
    const executionTime = Date.now() - startTime
    return {
      name: "Database Performance",
      status: "failed",
      score: 0,
      details: [`❌ Error: ${error instanceof Error ? error.message : "Unknown error"}`],
      recommendations: ["Fix database connection and performance issues"],
      executionTime,
    }
  }
}

async function testEnvironmentConfiguration(): Promise<TestResult> {
  const startTime = Date.now()
  const details: string[] = []
  const recommendations: string[] = []
  let score = 0

  const requiredEnvVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]

  let configuredVars = 0

  for (const envVar of requiredEnvVars) {
    if (process.env[envVar]) {
      details.push(`✅ ${envVar}`)
      configuredVars++
    } else {
      details.push(`❌ ${envVar}`)
      recommendations.push(`Configure ${envVar} environment variable`)
    }
  }

  score = Math.round((configuredVars / requiredEnvVars.length) * 100)
  details.push(`Environment variables: ${configuredVars}/${requiredEnvVars.length}`)

  const executionTime = Date.now() - startTime
  const status = score >= 90 ? "passed" : score >= 70 ? "partial" : "failed"

  return {
    name: "Environment Configuration",
    status,
    score,
    details,
    recommendations,
    executionTime,
  }
}

function calculateSummary(tests: TestResult[]) {
  const totalScore = Math.round(tests.reduce((sum, test) => sum + test.score, 0) / tests.length)
  const passed = tests.filter((t) => t.status === "passed").length
  const partial = tests.filter((t) => t.status === "partial").length
  const failed = tests.filter((t) => t.status === "failed").length

  return {
    totalScore,
    grade: totalScore >= 90 ? "A" : totalScore >= 80 ? "B" : totalScore >= 70 ? "C" : totalScore >= 60 ? "D" : "F",
    passed,
    partial,
    failed,
    total: tests.length,
  }
}
