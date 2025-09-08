"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import {
  ArrowLeft,
  User,
  Mail,
  Building,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  Download,
  QrCode,
  Share,
  AlertTriangle,
  Loader2,
  BarChart3,
  PieChart,
  Target,
  Award,
  Zap,
} from "lucide-react"
import Image from "next/image"
import { apiRequest } from "@/lib/api"
import { API } from "@/lib/routes"
import Link from "next/link"

interface Employee {
  address: string
  name: string
  email: string
  department: string
  role: "Technical" | "Non-Technical"
  bio?: string
  promiseScore: number
  scoreTrend: "up" | "down" | "stable"
  scoreTrendValue: number
  activePromises: number
  fulfilledPromises: number
  brokenPromises: number
  totalStaked: number
  promBalance: number
  avgCompletionTime: number
  joinedAt: string
  lastActive: string
}

interface Promise {
  id: number
  title: string
  category: "Technical" | "Non-Technical"
  deadline: string
  stake: number
  status: "active" | "fulfilled" | "broken" | "overdue"
  createdAt: string
  completedAt?: string
  scoreImpact?: number
}

export default function EmployeeProfilePage({ params }: { params: { address: string } }) {
  const [activeTab, setActiveTab] = useState("overview")
  const [mockEmployee, setMockEmployee] = useState<Employee | null>(null)
  const [mockPromises, setMockPromises] = useState<Promise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        setError(null)
        
        const userRes = await apiRequest<{ success: boolean; data: { user: any } }>(`/users/${params.address}`)
        const pRes = await apiRequest<{ success: boolean; data: { promises: any[] } }>(`/users/${params.address}/promises?page=1&limit=100`)
        
        const u = userRes.data.user
        setMockEmployee({
          address: u.walletAddress || u._id,
          name: u.name,
          email: u.email,
          department: u.department || "",
          role: u.role,
          promiseScore: u.promiseScore,
          scoreTrend: "stable",
          scoreTrendValue: 0,
          activePromises: u.activePromises,
          fulfilledPromises: u.fulfilledPromises,
          brokenPromises: u.brokenPromises,
          totalStaked: u.totalStaked,
          promBalance: u.promBalance,
          avgCompletionTime: u.avgCompletionTime,
          joinedAt: u.createdAt,
          lastActive: u.lastActive,
        })
        setMockPromises(
          (pRes.data.promises || []).map((p: any) => ({
            id: p._id,
            title: p.title,
            category: p.category,
            deadline: p.deadline,
            stake: p.stake,
            status: p.status,
            createdAt: p.createdAt,
            completedAt: p.completedAt,
            scoreImpact: p.scoreImpact,
          }))
        )
      } catch (err) {
        setError("Failed to load employee data. Please try again.")
        console.error("Error loading employee data:", err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [params.address])

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600"
    if (score >= 60) return "text-yellow-600"
    return "text-red-600"
  }

  const getScoreLabel = (score: number) => {
    if (score >= 90) return "Excellent"
    if (score >= 80) return "Very Good"
    if (score >= 70) return "Good"
    if (score >= 60) return "Fair"
    return "Needs Improvement"
  }

  const getTrendIcon = () => {
    switch (mockEmployee.scoreTrend) {
      case "up":
        return <TrendingUp className="w-4 h-4 text-green-600" />
      case "down":
        return <TrendingUp className="w-4 h-4 text-red-600 rotate-180" />
      default:
        return <div className="w-4 h-4 bg-gray-400 rounded-full" />
    }
  }

  const handleExportProfile = async () => {
    try {
      // Generate a comprehensive employee profile report
      const reportData = {
        employee: mockEmployee,
        promises: mockPromises,
        generatedAt: new Date().toISOString(),
        reportType: 'Employee Profile Report'
      }
      
      // Create a downloadable JSON file (in a real app, this would be a PDF)
      const dataStr = JSON.stringify(reportData, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const url = URL.createObjectURL(dataBlob)
      
      const link = document.createElement('a')
      link.href = url
      link.download = `${mockEmployee?.name.replace(/\s+/g, '_')}_Profile_Report.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      
      console.log("Employee profile exported successfully")
    } catch (error) {
      console.error("Error exporting profile:", error)
    }
  }

  const handleGenerateQR = () => {
    // Generate QR code data for blockchain verification
    const qrData = {
      type: 'employee_verification',
      employeeId: mockEmployee?.address,
      name: mockEmployee?.name,
      company: mockEmployee?.company,
      verifiedAt: new Date().toISOString(),
      blockchainHash: `0x${Math.random().toString(16).substr(2, 8)}` // Mock hash
    }
    
    // In a real implementation, this would generate an actual QR code
    const qrString = JSON.stringify(qrData)
    console.log("QR Code Data:", qrString)
    
    // For now, we'll show the data in an alert (in production, this would open a QR code modal)
    alert(`QR Code Generated!\n\nVerification Data:\n${JSON.stringify(qrData, null, 2)}`)
  }

  const successRate = Math.round(
    (mockEmployee.fulfilledPromises / (mockEmployee.fulfilledPromises + mockEmployee.brokenPromises || 1)) * 100,
  )

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading employee profile...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !mockEmployee) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-red-500" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Profile</h2>
          <p className="text-gray-600 mb-4">{error || "Employee not found"}</p>
          <Link href="/hr">
            <Button>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to HR Dashboard
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Link href="/hr">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to HR Dashboard
                </Button>
              </Link>
              <Image
                src="/images/credence-logo.png"
                alt="Credence Logo"
                width={32}
                height={32}
                className="rounded-lg"
              />
              <span className="text-lg font-semibold text-gray-900">Employee Profile</span>
            </div>
            <div className="flex items-center space-x-2">
              <Button onClick={handleGenerateQR} variant="outline" size="sm">
                <QrCode className="w-4 h-4 mr-2" />
                Generate QR
              </Button>
              <Button onClick={handleExportProfile} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export Profile
              </Button>
              <Button variant="outline" size="sm">
                <Share className="w-4 h-4 mr-2" />
                Share
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Employee Header */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex items-start space-x-6">
              <Avatar className="h-20 w-20">
                <AvatarFallback className="bg-blue-100 text-blue-600 font-bold text-xl">
                  {mockEmployee.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center space-x-4 mb-2">
                  <h1 className="text-2xl font-bold text-gray-900">{mockEmployee.name}</h1>
                  <Badge className="bg-blue-100 text-blue-800 border-blue-200">{mockEmployee.role}</Badge>
                  <div className="flex items-center space-x-1">
                    {getTrendIcon()}
                    <span className="text-sm text-gray-600">
                      {mockEmployee.scoreTrend === "stable" ? "Stable" : `${mockEmployee.scoreTrendValue} points`}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4" />
                    <span>{mockEmployee.email}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Building className="w-4 h-4" />
                    <span>{mockEmployee.department}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4" />
                    <span>Joined {new Date(mockEmployee.joinedAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <User className="w-4 h-4" />
                    <span className="font-mono text-xs">{mockEmployee.address.slice(0, 12)}...</span>
                  </div>
                </div>
                {mockEmployee.bio && <p className="mt-3 text-gray-700 text-sm leading-relaxed">{mockEmployee.bio}</p>}
              </div>
              <div className="text-center">
                <div className={`text-3xl font-bold ${getScoreColor(mockEmployee.promiseScore)}`}>
                  {mockEmployee.promiseScore}
                </div>
                <div className="text-sm text-gray-600">{getScoreLabel(mockEmployee.promiseScore)}</div>
                <div className="text-xs text-gray-500 mt-1">Promise Score</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="promises">Promise History</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-orange-600">{mockEmployee.activePromises}</div>
                  <div className="text-sm text-gray-600">Active Promises</div>
                  <div className="text-xs text-gray-500 mt-1">{mockEmployee.totalStaked} $PROM staked</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-green-600">{mockEmployee.fulfilledPromises}</div>
                  <div className="text-sm text-gray-600">Fulfilled</div>
                  <div className="text-xs text-gray-500 mt-1">Great track record</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-red-600">{mockEmployee.brokenPromises}</div>
                  <div className="text-sm text-gray-600">Broken</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {mockEmployee.brokenPromises === 0 ? "Perfect!" : "Room for improvement"}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold text-purple-600">{successRate}%</div>
                  <div className="text-sm text-gray-600">Success Rate</div>
                  <div className="text-xs text-gray-500 mt-1">Promise fulfillment</div>
                </CardContent>
              </Card>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Performance Metrics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Promise Score</span>
                      <span className={getScoreColor(mockEmployee.promiseScore)}>{mockEmployee.promiseScore}/100</span>
                    </div>
                    <Progress value={mockEmployee.promiseScore} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Success Rate</span>
                      <span>{successRate}%</span>
                    </div>
                    <Progress value={successRate} className="h-2" />
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <div className="text-sm text-gray-600">Avg. Completion</div>
                      <div className="font-semibold">{mockEmployee.avgCompletionTime} days</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-600">$PROM Balance</div>
                      <div className="font-semibold">{mockEmployee.promBalance}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>Latest promise updates</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {mockPromises.slice(0, 4).map((promise) => (
                      <div key={promise.id} className="flex items-center space-x-3 text-sm">
                        <div className="flex-shrink-0">
                          {promise.status === "active" && <Clock className="w-4 h-4 text-orange-500" />}
                          {promise.status === "fulfilled" && <CheckCircle className="w-4 h-4 text-green-500" />}
                          {promise.status === "broken" && <XCircle className="w-4 h-4 text-red-500" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="truncate font-medium">{promise.title}</div>
                          <div className="text-gray-500 text-xs">
                            {promise.completedAt
                              ? `Completed ${new Date(promise.completedAt).toLocaleDateString()}`
                              : `Due ${new Date(promise.deadline).toLocaleDateString()}`}
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {promise.stake} $PROM
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Promise History Tab */}
          <TabsContent value="promises">
            <Card>
              <CardHeader>
                <CardTitle>Complete Promise History</CardTitle>
                <CardDescription>All promises created by this employee</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockPromises.map((promise) => (
                    <div
                      key={promise.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex items-start space-x-3 flex-1">
                        <div className="mt-1">
                          {promise.status === "active" && <Clock className="w-4 h-4 text-orange-500" />}
                          {promise.status === "fulfilled" && <CheckCircle className="w-4 h-4 text-green-500" />}
                          {promise.status === "broken" && <XCircle className="w-4 h-4 text-red-500" />}
                          {promise.status === "overdue" && <AlertTriangle className="w-4 h-4 text-red-600" />}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{promise.title}</h3>
                          <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                            <Badge variant="outline" className="text-xs">
                              {promise.category}
                            </Badge>
                            <span>Created: {new Date(promise.createdAt).toLocaleDateString()}</span>
                            <span>Due: {new Date(promise.deadline).toLocaleDateString()}</span>
                            <span>{promise.stake} $PROM</span>
                            {promise.scoreImpact && (
                              <span
                                className={`font-medium ${promise.scoreImpact > 0 ? "text-green-600" : "text-red-600"}`}
                              >
                                {promise.scoreImpact > 0 ? "+" : ""}
                                {promise.scoreImpact} score
                              </span>
                            )}
                          </div>
                          {promise.completedAt && (
                            <div className="text-xs text-gray-400 mt-1">
                              Completed: {new Date(promise.completedAt).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge
                          className={
                            promise.status === "active"
                              ? "bg-orange-100 text-orange-800"
                              : promise.status === "fulfilled"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                          }
                        >
                          {promise.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <BarChart3 className="w-5 h-5" />
                    <span>Performance Trends</span>
                  </CardTitle>
                  <CardDescription>Score and completion trends over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">{mockEmployee.promiseScore}</div>
                        <div className="text-sm text-gray-600">Current Score</div>
                      </div>
                      <div className="p-3 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">{successRate}%</div>
                        <div className="text-sm text-gray-600">Success Rate</div>
                      </div>
                      <div className="p-3 bg-purple-50 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600">{mockEmployee.avgCompletionTime}</div>
                        <div className="text-sm text-gray-600">Avg. Days</div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Performance Level</span>
                        <Badge className={getScoreColor(mockEmployee.promiseScore)}>
                          {getScoreLabel(mockEmployee.promiseScore)}
                        </Badge>
                      </div>
                      <Progress value={mockEmployee.promiseScore} className="h-3" />
                    </div>

                    <div className="pt-4 border-t">
                      <h4 className="font-medium mb-3">Performance Insights</h4>
                      <div className="space-y-2 text-sm">
                        {mockEmployee.promiseScore >= 90 && (
                          <div className="flex items-center space-x-2 text-green-600">
                            <Award className="w-4 h-4" />
                            <span>Exceptional performer - Top 10% of employees</span>
                          </div>
                        )}
                        {mockEmployee.promiseScore >= 80 && mockEmployee.promiseScore < 90 && (
                          <div className="flex items-center space-x-2 text-blue-600">
                            <TrendingUp className="w-4 h-4" />
                            <span>Strong performer - Above average results</span>
                          </div>
                        )}
                        {mockEmployee.promiseScore >= 60 && mockEmployee.promiseScore < 80 && (
                          <div className="flex items-center space-x-2 text-yellow-600">
                            <Target className="w-4 h-4" />
                            <span>Good performer - Room for improvement</span>
                          </div>
                        )}
                        {mockEmployee.promiseScore < 60 && (
                          <div className="flex items-center space-x-2 text-red-600">
                            <AlertTriangle className="w-4 h-4" />
                            <span>Needs support - Consider performance plan</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <PieChart className="w-5 h-5" />
                    <span>Category Breakdown</span>
                  </CardTitle>
                  <CardDescription>Promise distribution by category</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockPromises.length > 0 ? (
                      <>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span>Technical Promises</span>
                            <span>
                              {mockPromises.filter((p) => p.category === "Technical").length} / {mockPromises.length}
                            </span>
                          </div>
                          <Progress
                            value={
                              (mockPromises.filter((p) => p.category === "Technical").length / mockPromises.length) * 100
                            }
                            className="h-2"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span>Non-Technical Promises</span>
                            <span>
                              {mockPromises.filter((p) => p.category === "Non-Technical").length} / {mockPromises.length}
                            </span>
                          </div>
                          <Progress
                            value={
                              (mockPromises.filter((p) => p.category === "Non-Technical").length / mockPromises.length) *
                              100
                            }
                            className="h-2"
                          />
                        </div>
                        
                        <div className="pt-4 border-t">
                          <h4 className="font-medium mb-3">Category Performance</h4>
                          <div className="space-y-2 text-sm">
                            {mockPromises.filter((p) => p.category === "Technical").length > 0 && (
                              <div className="flex items-center justify-between">
                                <span>Technical Success Rate</span>
                                <span className="font-medium">
                                  {Math.round(
                                    (mockPromises.filter((p) => p.category === "Technical" && p.status === "fulfilled").length /
                                    mockPromises.filter((p) => p.category === "Technical").length) * 100
                                  )}%
                                </span>
                              </div>
                            )}
                            {mockPromises.filter((p) => p.category === "Non-Technical").length > 0 && (
                              <div className="flex items-center justify-between">
                                <span>Non-Technical Success Rate</span>
                                <span className="font-medium">
                                  {Math.round(
                                    (mockPromises.filter((p) => p.category === "Non-Technical" && p.status === "fulfilled").length /
                                    mockPromises.filter((p) => p.category === "Non-Technical").length) * 100
                                  )}%
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Target className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <p>No promises found</p>
                        <p className="text-sm">This employee hasn't created any promises yet</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Additional Analytics Cards */}
            <div className="grid md:grid-cols-3 gap-6 mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Zap className="w-5 h-5" />
                    <span>Quick Stats</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Total Staked</span>
                      <span className="font-medium">{mockEmployee.totalStaked} $PROM</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Current Balance</span>
                      <span className="font-medium">{mockEmployee.promBalance} $PROM</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Member Since</span>
                      <span className="font-medium">
                        {Math.floor((new Date().getTime() - new Date(mockEmployee.joinedAt).getTime()) / (1000 * 60 * 60 * 24))} days
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Promise Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        <span className="text-sm">Active</span>
                      </div>
                      <span className="font-medium">{mockEmployee.activePromises}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <span className="text-sm">Fulfilled</span>
                      </div>
                      <span className="font-medium">{mockEmployee.fulfilledPromises}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                        <span className="text-sm">Broken</span>
                      </div>
                      <span className="font-medium">{mockEmployee.brokenPromises}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    {mockEmployee.promiseScore >= 80 ? (
                      <div className="p-2 bg-green-50 rounded text-green-700">
                        <strong>Excellent!</strong> Consider mentoring other employees.
                      </div>
                    ) : mockEmployee.promiseScore >= 60 ? (
                      <div className="p-2 bg-blue-50 rounded text-blue-700">
                        <strong>Good progress!</strong> Focus on consistency to improve further.
                      </div>
                    ) : (
                      <div className="p-2 bg-yellow-50 rounded text-yellow-700">
                        <strong>Support needed.</strong> Consider setting smaller, achievable goals.
                      </div>
                    )}
                    
                    {mockEmployee.brokenPromises > 0 && (
                      <div className="p-2 bg-red-50 rounded text-red-700">
                        <strong>Attention:</strong> {mockEmployee.brokenPromises} broken promise(s) need review.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
