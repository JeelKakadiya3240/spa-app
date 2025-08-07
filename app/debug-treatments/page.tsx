"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { AlertCircle, CheckCircle, Database, Loader2 } from 'lucide-react'

export default function DebugTreatmentsPage() {
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const runDatabaseTest = async () => {
    setLoading(true)
    setError(null)
    setResults(null)

    try {
      console.log('🔍 Running database test...')
      
      const response = await fetch('/api/debug/treatments')
      const data = await response.json()
      
      console.log('📊 Test results:', data)
      setResults(data)
      
      if (!data.success) {
        setError(data.error || 'Test failed')
      }
    } catch (err) {
      console.error('❌ Test error:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const testTreatmentOperations = async () => {
    setLoading(true)
    setError(null)
    setResults(null)

    try {
      console.log('🔍 Testing treatment CRUD operations...')
      
      // Test CREATE
      console.log('1. Testing CREATE...')
      const createResponse = await fetch('/api/treatments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: `Test Treatment ${Date.now()}`,
          description: 'This is a test treatment',
          base_price: 99.99,
          duration: 60,
          treatment_categories: '1',
          consent_required: false,
          consent_text: ''
        }),
      })
      
      const createData = await createResponse.json()
      console.log('✅ CREATE result:', createData)
      
      if (!createData.success) {
        throw new Error(`CREATE failed: ${createData.error}`)
      }
      
      const treatmentId = createData.treatment.id
      
      // Test UPDATE
      console.log('2. Testing UPDATE...')
      const updateResponse = await fetch('/api/treatments', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: treatmentId,
          name: `Updated Test Treatment ${Date.now()}`,
          description: 'This is an updated test treatment',
          base_price: 149.99,
          duration: 90,
          treatment_categories: '2',
          consent_required: true,
          consent_text: 'Please agree to this test treatment'
        }),
      })
      
      const updateData = await updateResponse.json()
      console.log('✅ UPDATE result:', updateData)
      
      if (!updateData.success) {
        throw new Error(`UPDATE failed: ${updateData.error}`)
      }
      
      // Test READ
      console.log('3. Testing READ...')
      const readResponse = await fetch('/api/treatments')
      const readData = await readResponse.json()
      console.log('✅ READ result:', readData)
      
      if (!readData.success) {
        throw new Error(`READ failed: ${readData.error}`)
      }
      
      // Test DELETE (soft delete)
      console.log('4. Testing DELETE...')
      const deleteResponse = await fetch(`/api/treatments?id=${treatmentId}`, {
        method: 'DELETE',
      })
      
      const deleteData = await deleteResponse.json()
      console.log('✅ DELETE result:', deleteData)
      
      if (!deleteData.success) {
        throw new Error(`DELETE failed: ${deleteData.error}`)
      }
      
      setResults({
        success: true,
        operations: {
          create: createData,
          update: updateData,
          read: readData,
          delete: deleteData
        },
        summary: {
          createdId: treatmentId,
          updatedName: updateData.treatment?.name,
          totalTreatments: readData.treatments?.length
        }
      })
      
    } catch (err) {
      console.error('❌ CRUD test error:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Database Debug Tools</h1>
        <p className="text-muted-foreground">Test database connectivity and treatment operations</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Database Connection Test
            </CardTitle>
            <CardDescription>
              Test basic database connectivity and operations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={runDatabaseTest} 
              disabled={loading}
              className="w-full"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Run Database Test
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Treatment CRUD Test
            </CardTitle>
            <CardDescription>
              Test Create, Read, Update, Delete operations for treatments
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={testTreatmentOperations} 
              disabled={loading}
              className="w-full"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Run CRUD Test
            </Button>
          </CardContent>
        </Card>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {results && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {results.success ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-500" />
              )}
              Test Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant={results.success ? "default" : "destructive"}>
                {results.success ? "Success" : "Failed"}
              </Badge>
              {results.message && (
                <span className="text-sm text-muted-foreground">{results.message}</span>
              )}
            </div>

            <Separator />

            <div className="space-y-2">
              <h4 className="font-medium">Details:</h4>
              <pre className="bg-muted p-4 rounded-md text-sm overflow-auto max-h-96">
                {JSON.stringify(results, null, 2)}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Environment Check</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>NEXT_PUBLIC_SUPABASE_URL:</span>
              <Badge variant={process.env.NEXT_PUBLIC_SUPABASE_URL ? "default" : "destructive"}>
                {process.env.NEXT_PUBLIC_SUPABASE_URL ? "Present" : "Missing"}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span>NEXT_PUBLIC_SUPABASE_ANON_KEY:</span>
              <Badge variant={process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "default" : "destructive"}>
                {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Present" : "Missing"}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span>Environment:</span>
              <Badge variant="outline">
                {process.env.NODE_ENV || "unknown"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
