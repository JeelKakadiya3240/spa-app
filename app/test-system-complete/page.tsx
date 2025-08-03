"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, XCircle, AlertCircle, RefreshCw, Clock, Zap } from "lucide-react"

interface TestResult {
  name: string
  status: "passed" | "failed" | "partial"
  score: number
  details: string[]
  recommendations: string[]
  executionTime: number
}

interface TestSummary {
  totalScore: number
  grade: string
  passed: number
  partial: number
  failed: number
  total: number
}

export default function TestSystemComplete() {
  const [results, setResults] = useState<TestResult[]>([])
  const [summary, setSummary] = useState<TestSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [runningTest, setRunningTest] = useState<string | null>(null)

  const runAllTests = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/system/test-runner?runAll=true")
      const data = await response.json()

      if (data.tests && data.summary) {
        setResults(data.tests)
        setSummary(data.summary)
      }
    } catch (error) {
      console.error("Failed to run tests:", error)
    } finally {
      setLoading(false)
    }
  }

  const runSingleTest = async (testType: string) => {
    setRunningTest(testType)
    try {
      const response = await fetch(`/api/system/test-runner?test=${testType}`)
      const data = await response.json()

      if (data.test) {
        setResults((prev) => prev.map((result) => (result.name === data.test.name ? data.test : result)))

        // Recalculate summary
        const updatedResults = results.map((result) => (result.name === data.test.name ? data.test : result))
        const totalScore = Math.round(
          updatedResults.reduce((sum, result) => sum + result.score, 0) / updatedResults.length,
        )
        const passed = updatedResults.filter((r) => r.status === "passed").length
        const partial = updatedResults.filter((r) => r.status === "partial").length
        const failed = updatedResults.filter((r) => r.status === "failed").length

        setSummary({
          totalScore,
          grade:
            totalScore >= 90 ? "A" : totalScore >= 80 ? "B" : totalScore >= 70 ? "C" : totalScore >= 60 ? "D" : "F",
          passed,
          partial,
          failed,
          total: updatedResults.length,
        })
      }
    } catch (error) {
      console.error("Failed to run single test:", error)
    } finally {
      setRunningTest(null)
    }
  }

  useEffect(() => {
    runAllTests()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "passed":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "failed":
        return <XCircle className="h-5 w-5 text-red-500" />
      case "partial":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      default:
        return <Clock className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "passed":
        return "bg-green-100 text-green-800"
      case "failed":
        return "bg-red-100 text-red-800"
      case "partial":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-600"
    if (score >= 70) return "text-yellow-600"
    return "text-red-600"
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Running System Tests</h2>
            <p className="text-gray-600">Testing all system components...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Complete System Test Dashboard</h1>
        <p className="text-gray-600">Comprehensive testing of all system components and functionality</p>
      </div>

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Overall Score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-2">
                <span className={getScoreColor(summary.totalScore)}>{summary.totalScore}%</span>
                <Badge variant="outline" className="ml-2">
                  Grade {summary.grade}
                </Badge>
              </div>
              <Progress value={summary.totalScore} className="h-2" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Passed Tests</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{summary.passed}</div>
              <p className="text-xs text-gray-600">
                {Math.round((summary.passed / summary.total) * 100)}% success rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Partial/Failed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{summary.partial + summary.failed}</div>
              <p className="text-xs text-gray-600">
                {summary.partial} partial, {summary.failed} failed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <Button onClick={runAllTests} disabled={loading} className="w-full" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Re-run All Tests
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="results" className="space-y-4">
        <TabsList>
          <TabsTrigger value="results">Test Results</TabsTrigger>
          <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
          <TabsTrigger value="technical">Technical Details</TabsTrigger>
        </TabsList>

        <TabsContent value="results" className="space-y-4">
          <div className="grid gap-4">
            {results.map((result, index) => (
              <Card key={index}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(result.status)}
                      <div>
                        <CardTitle className="text-lg">{result.name}</CardTitle>
                        <CardDescription>
                          Score: <span className={getScoreColor(result.score)}>{result.score}%</span>
                          {" • "}
                          Execution time: {result.executionTime}ms
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className={getStatusColor(result.status)}>{result.status.toUpperCase()}</Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => runSingleTest(result.name.toLowerCase().replace(/\s+/g, "-"))}
                        disabled={runningTest === result.name.toLowerCase().replace(/\s+/g, "-")}
                      >
                        {runningTest === result.name.toLowerCase().replace(/\s+/g, "-") ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <Zap className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Details:</h4>
                    <ul className="text-sm space-y-1">
                      {result.details.map((detail, i) => (
                        <li key={i} className="text-gray-600">
                          • {detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-4">
          <div className="space-y-4">
            {results
              .filter((result) => result.recommendations.length > 0)
              .map((result, index) => (
                <Alert key={index}>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="font-medium mb-2">{result.name}</div>
                    <ul className="space-y-1">
                      {result.recommendations.map((rec, i) => (
                        <li key={i} className="text-sm">
                          • {rec}
                        </li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              ))}

            {results.every((result) => result.recommendations.length === 0) && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <div className="font-medium">All tests passed!</div>
                  <p className="text-sm mt-1">No recommendations needed. Your system is running optimally.</p>
                </AlertDescription>
              </Alert>
            )}
          </div>
        </TabsContent>

        <TabsContent value="technical" className="space-y-4">
          <div className="grid gap-4">
            {results.map((result, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="text-lg">{result.name}</CardTitle>
                  <CardDescription>Technical implementation details</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium text-sm mb-2">Performance Metrics:</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-600">Execution Time:</span>
                          <span className="ml-2 font-mono">{result.executionTime}ms</span>
                        </div>
                        <div>
                          <span className="text-gray-600">Score:</span>
                          <span className={`ml-2 font-mono ${getScoreColor(result.score)}`}>{result.score}%</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-sm mb-2">Test Details:</h4>
                      <div className="bg-gray-50 p-3 rounded text-sm font-mono">
                        {result.details.map((detail, i) => (
                          <div key={i}>{detail}</div>
                        ))}
                      </div>
                    </div>

                    {result.recommendations.length > 0 && (
                      <div>
                        <h4 className="font-medium text-sm mb-2">Implementation Notes:</h4>
                        <div className="bg-yellow-50 p-3 rounded text-sm">
                          {result.recommendations.map((rec, i) => (
                            <div key={i}>• {rec}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
