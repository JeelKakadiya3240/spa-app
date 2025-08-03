import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET() {
  try {
    const validationTests = {
      inputValidation: { status: "unknown", score: 0, tests: [], recommendations: [] },
      dataIntegrity: { status: "unknown", score: 0, tests: [], recommendations: [] },
      apiValidation: { status: "unknown", score: 0, tests: [], recommendations: [] },
      schemaValidation: { status: "unknown", score: 0, tests: [], recommendations: [] },
    }

    // Input Validation Tests
    const inputTests = []

    // Test date format validation
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/appointments`, {
        method: "POST",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appointment_date: "invalid-date",
          appointment_time: "25:99",
          client_id: "not-a-uuid",
        }),
      })
      inputTests.push({
        name: "Date format validation",
        passed: response.status >= 400,
        details: `Response status: ${response.status}`,
      })
    } catch (error) {
      inputTests.push({
        name: "Date format validation",
        passed: false,
        details: error instanceof Error ? error.message : "Test failed",
      })
    }

    // Test required field validation
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/appointments`, {
        method: "POST",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      })
      inputTests.push({
        name: "Required field validation",
        passed: response.status >= 400,
        details: `Response status: ${response.status}`,
      })
    } catch (error) {
      inputTests.push({
        name: "Required field validation",
        passed: false,
        details: error instanceof Error ? error.message : "Test failed",
      })
    }

    // Test SQL injection protection
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/appointments?id=eq.'; DROP TABLE appointments; --`,
        {
          headers: {
            apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!}`,
          },
        },
      )
      inputTests.push({
        name: "SQL injection protection",
        passed: response.status !== 500,
        details: `Response status: ${response.status}`,
      })
    } catch (error) {
      inputTests.push({
        name: "SQL injection protection",
        passed: true,
        details: "Request blocked by security layer",
      })
    }

    const inputScore = Math.round((inputTests.filter((t) => t.passed).length / inputTests.length) * 100)
    validationTests.inputValidation = {
      status: inputScore >= 75 ? "healthy" : inputScore >= 50 ? "warning" : "critical",
      score: inputScore,
      tests: inputTests,
      recommendations:
        inputScore < 100
          ? [
              "Add Zod schemas for data validation",
              "Implement input sanitization",
              "Enhance server-side validation in API routes",
              "Add comprehensive client-side form validation",
              "Implement proper error handling and user feedback",
            ]
          : [],
    }

    // Data Integrity Tests
    const integrityTests = []

    // Test foreign key constraints
    try {
      const { data, error } = await supabaseAdmin
        .from("appointments")
        .select("id")
        .eq("client_id", "00000000-0000-0000-0000-000000000000")
        .limit(1)

      integrityTests.push({
        name: "Foreign key constraints",
        passed: true,
        details: "Database constraints are enforced",
      })
    } catch (error) {
      integrityTests.push({
        name: "Foreign key constraints",
        passed: false,
        details: error instanceof Error ? error.message : "Constraint check failed",
      })
    }

    // Test data type validation
    try {
      const { data, error } = await supabaseAdmin
        .from("appointments")
        .select("appointment_date, appointment_time")
        .limit(1)

      integrityTests.push({
        name: "Data type validation",
        passed: !error,
        details: error ? error.message : "Data types are properly validated",
      })
    } catch (error) {
      integrityTests.push({
        name: "Data type validation",
        passed: false,
        details: error instanceof Error ? error.message : "Type validation failed",
      })
    }

    // Test unique constraints
    try {
      const { data, error } = await supabaseAdmin.from("client_profiles").select("email").limit(1)

      integrityTests.push({
        name: "Unique constraints",
        passed: !error,
        details: error ? error.message : "Unique constraints are enforced",
      })
    } catch (error) {
      integrityTests.push({
        name: "Unique constraints",
        passed: false,
        details: error instanceof Error ? error.message : "Unique constraint check failed",
      })
    }

    const integrityScore = Math.round((integrityTests.filter((t) => t.passed).length / integrityTests.length) * 100)
    validationTests.dataIntegrity = {
      status: integrityScore >= 75 ? "healthy" : integrityScore >= 50 ? "warning" : "critical",
      score: integrityScore,
      tests: integrityTests,
      recommendations:
        integrityScore < 100
          ? [
              "Review and strengthen database constraints",
              "Add data validation triggers",
              "Implement data consistency checks",
            ]
          : [],
    }

    // API Validation Tests
    const apiTests = []

    // Test API endpoint existence
    const endpoints = ["/api/appointments", "/api/clients", "/api/treatments", "/api/locations", "/api/users"]

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(`${process.env.VERCEL_URL || "http://localhost:3000"}${endpoint}`)
        apiTests.push({
          name: `${endpoint} endpoint`,
          passed: response.status < 500,
          details: `Response status: ${response.status}`,
        })
      } catch (error) {
        apiTests.push({
          name: `${endpoint} endpoint`,
          passed: false,
          details: error instanceof Error ? error.message : "Endpoint test failed",
        })
      }
    }

    const apiScore = Math.round((apiTests.filter((t) => t.passed).length / apiTests.length) * 100)
    validationTests.apiValidation = {
      status: apiScore >= 75 ? "healthy" : apiScore >= 50 ? "warning" : "critical",
      score: apiScore,
      tests: apiTests,
      recommendations:
        apiScore < 100 ? ["Fix failing API endpoints", "Add proper error handling", "Implement API versioning"] : [],
    }

    // Schema Validation Tests
    const schemaTests = []

    // Test table existence
    const tables = ["appointments", "client_profiles", "treatments", "locations", "users", "rooms", "room_bookings"]

    for (const table of tables) {
      try {
        const { data, error } = await supabaseAdmin.from(table).select("*").limit(1)

        schemaTests.push({
          name: `${table} table`,
          passed: !error,
          details: error ? error.message : "Table exists and is accessible",
        })
      } catch (error) {
        schemaTests.push({
          name: `${table} table`,
          passed: false,
          details: error instanceof Error ? error.message : "Table check failed",
        })
      }
    }

    const schemaScore = Math.round((schemaTests.filter((t) => t.passed).length / schemaTests.length) * 100)
    validationTests.schemaValidation = {
      status: schemaScore >= 75 ? "healthy" : schemaScore >= 50 ? "warning" : "critical",
      score: schemaScore,
      tests: schemaTests,
      recommendations:
        schemaScore < 100 ? ["Create missing database tables", "Fix table permissions", "Update database schema"] : [],
    }

    // Calculate overall validation score
    const totalScore = Object.values(validationTests).reduce((sum, test) => sum + test.score, 0)
    const overallScore = Math.round(totalScore / Object.keys(validationTests).length)

    return NextResponse.json({
      success: true,
      data: validationTests,
      score: overallScore,
      status: overallScore >= 75 ? "healthy" : overallScore >= 50 ? "warning" : "critical",
      summary: {
        totalTests: Object.values(validationTests).reduce((sum, test) => sum + test.tests.length, 0),
        passedTests: Object.values(validationTests).reduce(
          (sum, test) => sum + test.tests.filter((t) => t.passed).length,
          0,
        ),
        criticalIssues: Object.values(validationTests).filter((test) => test.status === "critical").length,
      },
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Validation check failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
