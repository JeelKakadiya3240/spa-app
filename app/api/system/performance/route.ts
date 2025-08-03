import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

interface PerformanceTest {
  name: string
  endpoint: string
  method: string
  expectedStatus: number
  timeout: number
}

interface PerformanceResult {
  name: string
  endpoint: string
  responseTime: number
  status: number
  success: boolean
  error?: string
  category: "excellent" | "good" | "acceptable" | "slow" | "very-slow" | "error"
}

const API_TESTS: PerformanceTest[] = [
  {
    name: "User Profiles",
    endpoint: "/api/users/profiles",
    method: "GET",
    expectedStatus: 200,
    timeout: 5000,
  },
  {
    name: "Locations",
    endpoint: "/api/locations",
    method: "GET",
    expectedStatus: 200,
    timeout: 5000,
  },
  {
    name: "Treatments",
    endpoint: "/api/treatments",
    method: "GET",
    expectedStatus: 200,
    timeout: 5000,
  },
  {
    name: "Feature Flags",
    endpoint: "/api/system/feature-flags",
    method: "GET",
    expectedStatus: 200,
    timeout: 5000,
  },
  {
    name: "System Health",
    endpoint: "/api/system/health",
    method: "GET",
    expectedStatus: 200,
    timeout: 5000,
  },
  {
    name: "Room Bookings",
    endpoint: "/api/room-bookings",
    method: "GET",
    expectedStatus: 200,
    timeout: 5000,
  },
]

function categorizeResponseTime(responseTime: number): PerformanceResult["category"] {
  if (responseTime < 200) return "excellent"
  if (responseTime < 500) return "good"
  if (responseTime < 1000) return "acceptable"
  if (responseTime < 2000) return "slow"
  return "very-slow"
}

function calculateScore(results: PerformanceResult[]): number {
  if (results.length === 0) return 0

  const totalScore = results.reduce((sum, result) => {
    if (!result.success) return sum + 0

    switch (result.category) {
      case "excellent":
        return sum + 100
      case "good":
        return sum + 85
      case "acceptable":
        return sum + 70
      case "slow":
        return sum + 50
      case "very-slow":
        return sum + 25
      default:
        return sum + 0
    }
  }, 0)

  return Math.round(totalScore / results.length)
}

function getRecommendations(results: PerformanceResult[]): string[] {
  const recommendations: string[] = []
  const slowEndpoints = results.filter((r) => r.category === "slow" || r.category === "very-slow")
  const errorEndpoints = results.filter((r) => !r.success)
  const averageResponseTime = results.reduce((sum, r) => sum + r.responseTime, 0) / results.length

  if (errorEndpoints.length > 0) {
    recommendations.push(
      `Fix ${errorEndpoints.length} failing endpoint(s): ${errorEndpoints.map((e) => e.name).join(", ")}`,
    )
  }

  if (slowEndpoints.length > 0) {
    recommendations.push(
      `Optimize ${slowEndpoints.length} slow endpoint(s): ${slowEndpoints.map((e) => e.name).join(", ")}`,
    )
  }

  if (averageResponseTime > 1000) {
    recommendations.push("Consider implementing caching for frequently accessed data")
    recommendations.push("Review database queries for optimization opportunities")
  }

  if (averageResponseTime > 500) {
    recommendations.push("Add database indexes for commonly queried fields")
    recommendations.push("Consider implementing response compression")
  }

  if (recommendations.length === 0) {
    recommendations.push("Performance is good! Consider monitoring response times over time")
    recommendations.push("Set up alerting for response time degradation")
  }

  return recommendations
}

async function testEndpoint(test: PerformanceTest, baseUrl: string): Promise<PerformanceResult> {
  const startTime = Date.now()

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), test.timeout)

    const response = await fetch(`${baseUrl}${test.endpoint}`, {
      method: test.method,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
      },
    })

    clearTimeout(timeoutId)
    const endTime = Date.now()
    const responseTime = endTime - startTime

    return {
      name: test.name,
      endpoint: test.endpoint,
      responseTime,
      status: response.status,
      success: response.status === test.expectedStatus,
      category: response.status === test.expectedStatus ? categorizeResponseTime(responseTime) : "error",
    }
  } catch (error) {
    const endTime = Date.now()
    const responseTime = endTime - startTime

    return {
      name: test.name,
      endpoint: test.endpoint,
      responseTime,
      status: 0,
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      category: "error",
    }
  }
}

async function testDatabasePerformance(): Promise<PerformanceResult> {
  const startTime = Date.now()

  try {
    // Test a simple database query
    const { data, error } = await supabaseAdmin.from("user_profiles").select("id, email, role").limit(10)

    const endTime = Date.now()
    const responseTime = endTime - startTime

    if (error) {
      return {
        name: "Database Query",
        endpoint: "supabase://user_profiles",
        responseTime,
        status: 0,
        success: false,
        error: error.message,
        category: "error",
      }
    }

    return {
      name: "Database Query",
      endpoint: "supabase://user_profiles",
      responseTime,
      status: 200,
      success: true,
      category: categorizeResponseTime(responseTime),
    }
  } catch (error) {
    const endTime = Date.now()
    const responseTime = endTime - startTime

    return {
      name: "Database Query",
      endpoint: "supabase://user_profiles",
      responseTime,
      status: 0,
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      category: "error",
    }
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const testEndpoints = searchParams.get("testEndpoints") === "true"
    const includeDatabase = searchParams.get("includeDatabase") === "true"
    const customEndpoint = searchParams.get("endpoint")

    console.log("🚀 Performance monitoring API called:", { testEndpoints, includeDatabase, customEndpoint })

    if (!testEndpoints && !customEndpoint) {
      // Return performance monitoring status
      return NextResponse.json({
        success: true,
        data: {
          monitoring_enabled: true,
          available_tests: API_TESTS.map((t) => ({
            name: t.name,
            endpoint: t.endpoint,
            method: t.method,
          })),
          database_testing_available: true,
          custom_endpoint_testing: true,
        },
        message: "Performance monitoring is implemented and available",
      })
    }

    const results: PerformanceResult[] = []
    const baseUrl = `${request.nextUrl.protocol}//${request.nextUrl.host}`

    if (customEndpoint) {
      // Test custom endpoint
      const customTest: PerformanceTest = {
        name: "Custom Endpoint",
        endpoint: customEndpoint,
        method: "GET",
        expectedStatus: 200,
        timeout: 5000,
      }

      const result = await testEndpoint(customTest, baseUrl)
      results.push(result)
    } else if (testEndpoints) {
      // Test all predefined endpoints
      console.log("🧪 Testing", API_TESTS.length, "API endpoints...")

      const testPromises = API_TESTS.map((test) => testEndpoint(test, baseUrl))
      const endpointResults = await Promise.all(testPromises)
      results.push(...endpointResults)

      // Test database if requested
      if (includeDatabase) {
        console.log("🗄️ Testing database performance...")
        const dbResult = await testDatabasePerformance()
        results.push(dbResult)
      }
    }

    const score = calculateScore(results)
    const recommendations = getRecommendations(results)
    const averageResponseTime =
      results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.responseTime, 0) / results.length) : 0

    const summary = {
      total_tests: results.length,
      successful_tests: results.filter((r) => r.success).length,
      failed_tests: results.filter((r) => !r.success).length,
      average_response_time: averageResponseTime,
      performance_score: score,
      performance_grade: score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F",
    }

    return NextResponse.json({
      success: true,
      data: {
        summary,
        results,
        recommendations,
        tested_at: new Date().toISOString(),
      },
      message: `Performance test completed: ${summary.successful_tests}/${summary.total_tests} endpoints passed`,
    })
  } catch (error) {
    console.error("Performance monitoring error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Performance monitoring failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { endpoints = [], includeDatabase = false } = body

    if (!Array.isArray(endpoints) || endpoints.length === 0) {
      return NextResponse.json({ error: "Please provide an array of endpoints to test" }, { status: 400 })
    }

    const results: PerformanceResult[] = []
    const baseUrl = `${request.nextUrl.protocol}//${request.nextUrl.host}`

    console.log("🧪 Testing", endpoints.length, "custom endpoints...")

    // Test custom endpoints
    for (const endpoint of endpoints) {
      const customTest: PerformanceTest = {
        name: endpoint.name || endpoint.endpoint || "Custom Endpoint",
        endpoint: endpoint.endpoint,
        method: endpoint.method || "GET",
        expectedStatus: endpoint.expectedStatus || 200,
        timeout: endpoint.timeout || 5000,
      }

      const result = await testEndpoint(customTest, baseUrl)
      results.push(result)
    }

    // Test database if requested
    if (includeDatabase) {
      console.log("🗄️ Testing database performance...")
      const dbResult = await testDatabasePerformance()
      results.push(dbResult)
    }

    const score = calculateScore(results)
    const recommendations = getRecommendations(results)
    const averageResponseTime =
      results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.responseTime, 0) / results.length) : 0

    const summary = {
      total_tests: results.length,
      successful_tests: results.filter((r) => r.success).length,
      failed_tests: results.filter((r) => !r.success).length,
      average_response_time: averageResponseTime,
      performance_score: score,
      performance_grade: score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F",
    }

    return NextResponse.json({
      success: true,
      data: {
        summary,
        results,
        recommendations,
        tested_at: new Date().toISOString(),
      },
      message: `Custom performance test completed: ${summary.successful_tests}/${summary.total_tests} endpoints passed`,
    })
  } catch (error) {
    console.error("Custom performance test error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Custom performance test failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
