import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET() {
  try {
    const supabase = createClient()
    
    console.log("🔄 Testing database connection...")
    
    // Test basic connection by trying to query a system table
    const { data: tables, error: tablesError } = await supabase
      .rpc('get_schema_tables')
      .select()
    
    if (tablesError) {
      console.log("❌ RPC call failed, trying direct table queries...")
      
      // Try to query some known tables
      const tests = [
        { name: 'locations', query: supabase.from('locations').select('id').limit(1) },
        { name: 'products', query: supabase.from('products').select('id').limit(1) },
        { name: 'user_profiles', query: supabase.from('user_profiles').select('id').limit(1) },
        { name: 'treatments', query: supabase.from('treatments').select('id').limit(1) },
      ]
      
      const results = []
      
      for (const test of tests) {
        try {
          const { data, error } = await test.query
          results.push({
            table: test.name,
            exists: !error,
            error: error?.message || null,
            count: data?.length || 0
          })
        } catch (err) {
          results.push({
            table: test.name,
            exists: false,
            error: err instanceof Error ? err.message : 'Unknown error',
            count: 0
          })
        }
      }
      
      return NextResponse.json({
        success: true,
        message: "Database connection test completed",
        tables: results,
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
        hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      })
    }
    
    return NextResponse.json({
      success: true,
      message: "Database connection successful",
      tables: tables,
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    })
    
  } catch (error) {
    console.error("💥 Database test error:", error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    }, { status: 500 })
  }
}
