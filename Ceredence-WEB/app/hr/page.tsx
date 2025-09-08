"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Search,
  Users,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  XCircle,
  Download,
  Eye,
  Filter,
  BarChart3,
  Loader2,
  AlertTriangle,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { apiRequest, getAuthToken, clearAuth } from "@/lib/api"
import { API } from "@/lib/routes"

interface Employee {
  address: string
  name: string
  email: string
  department: string
  role: "Technical" | "Non-Technical"
  promiseScore: number
  activePromises: number
  fulfilledPromises: number
  brokenPromises: number
  totalStaked: number
  joinedAt: string
  lastActive: string
}

export default function HRDashboardPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [departmentFilter, setDepartmentFilter] = useState<string>("all")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("score")
  const [mockEmployees, setMockEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const checkAuthAndLoad = async () => {
      try {
        setLoading(true)
        setError(null)

        // Check if user has a token
        const token = getAuthToken()
        console.log("🔍 HR Dashboard: Checking token, exists:", !!token)
        
        if (!token) {
          console.log("❌ No token found, redirecting to HR login")
          router.push("/hr/login")
          return
        }

        // Verify the token and check if user is HR
        try {
          console.log("🔍 HR Dashboard: Validating token...")
          const userRes = await apiRequest<{ success: boolean; data: { user: any } }>(API.auth.me)
          console.log("🔍 HR Dashboard: User response:", userRes?.data?.user)
          
          if (!userRes?.data?.user?.isHR) {
            console.log("❌ User is not HR, redirecting to regular login")
            // User is not HR, redirect to regular login
            clearAuth()
            router.push("/login")
            return
          }
          console.log("✅ User is HR, setting authenticated")
          setIsAuthenticated(true)
        } catch (authError) {
          console.log("❌ Token validation failed:", authError)
          // Token is invalid, clear it and redirect to HR login
          clearAuth()
          router.push("/hr/login")
          return
        }

        // Load employee data
        const res = await apiRequest<{ success: boolean; data: { users?: any[]; employees?: any[] } }>(
          "/users/company/all?page=1&limit=100"
        )
        const arr = (res.data.employees || res.data.users || []).map((u: any) => ({
          address: u.walletAddress || u._id,
          name: u.name,
          email: u.email,
          department: u.department || "",
          role: u.role,
          promiseScore: u.promiseScore,
          activePromises: u.activePromises,
          fulfilledPromises: u.fulfilledPromises,
          brokenPromises: u.brokenPromises,
          totalStaked: u.totalStaked,
          joinedAt: u.createdAt,
          lastActive: u.lastActive,
        })) as Employee[]
        setMockEmployees(arr)
      } catch (err) {
        setError("Failed to load employee data. Please try again.")
        console.error("Error loading HR dashboard:", err)
      } finally {
        setLoading(false)
      }
    }

    checkAuthAndLoad()
  }, [router])

  // Filter and sort employees
  const filteredEmployees = mockEmployees
    .filter((employee) => {
      const matchesSearch =
        employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        employee.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        employee.address.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesDepartment = departmentFilter === "all" || employee.department === departmentFilter
      const matchesRole = roleFilter === "all" || employee.role === roleFilter
      return matchesSearch && matchesDepartment && matchesRole
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "score":
          return b.promiseScore - a.promiseScore
        case "name":
          return a.name.localeCompare(b.name)
        case "department":
          return a.department.localeCompare(b.department)
        case "active":
          return b.activePromises - a.activePromises
        case "joined":
          return new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime()
        default:
          return 0
      }
    })

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600"
    if (score >= 60) return "text-yellow-600"
    return "text-red-600"
  }

  const getScoreBadgeColor = (score: number) => {
    if (score >= 80) return "bg-green-100 text-green-800 border-green-200"
    if (score >= 60) return "bg-yellow-100 text-yellow-800 border-yellow-200"
    return "bg-red-100 text-red-800 border-red-200"
  }

  // Calculate team statistics
  const teamStats = {
    totalEmployees: mockEmployees.length,
    avgScore: Math.round(mockEmployees.reduce((sum, emp) => sum + emp.promiseScore, 0) / mockEmployees.length),
    totalActivePromises: mockEmployees.reduce((sum, emp) => sum + emp.activePromises, 0),
    totalFulfilledPromises: mockEmployees.reduce((sum, emp) => sum + emp.fulfilledPromises, 0),
    totalBrokenPromises: mockEmployees.reduce((sum, emp) => sum + emp.brokenPromises, 0),
    highPerformers: mockEmployees.filter((emp) => emp.promiseScore >= 80).length,
  }

  const departments = [...new Set(mockEmployees.map((emp) => emp.department).filter(dept => dept && dept.trim() !== ''))]

  const handleExportTeamData = () => {
    // TODO: BACKEND - Generate and download team performance report
    console.log("TODO: Export team data as PDF/CSV")
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading HR dashboard...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-red-500" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Dashboard</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  // Not authenticated state (should redirect, but show loading while redirecting)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Redirecting to login...</p>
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
              <Image
                src="/images/credence-logo.png"
                alt="Credence Logo"
                width={40}
                height={40}
                className="rounded-lg"
              />
              <div>
                <span className="text-xl font-bold text-gray-900">Credence HR Dashboard</span>
                <div className="text-sm text-gray-500">Employee Promise Management</div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button onClick={handleExportTeamData} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Export Team Data
              </Button>
              <Link href="/hr/analytics">
                <Button variant="outline">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Analytics
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Team Statistics */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{teamStats.totalEmployees}</div>
              <div className="text-sm text-gray-600">Total Employees</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className={`text-2xl font-bold ${getScoreColor(teamStats.avgScore)}`}>{teamStats.avgScore}</div>
              <div className="text-sm text-gray-600">Avg Score</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">{teamStats.totalActivePromises}</div>
              <div className="text-sm text-gray-600">Active Promises</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{teamStats.totalFulfilledPromises}</div>
              <div className="text-sm text-gray-600">Fulfilled</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-600">{teamStats.totalBrokenPromises}</div>
              <div className="text-sm text-gray-600">Broken</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">{teamStats.highPerformers}</div>
              <div className="text-sm text-gray-600">High Performers</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <Filter className="w-5 h-5 mr-2" />
              Employee Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search employees..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map((dept) => (
                    dept && dept.trim() !== '' && (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    )
                  ))}
                </SelectContent>
              </Select>

              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="Technical">Technical</SelectItem>
                  <SelectItem value="Non-Technical">Non-Technical</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="score">Promise Score</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="department">Department</SelectItem>
                  <SelectItem value="active">Active Promises</SelectItem>
                  <SelectItem value="joined">Join Date</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Employee List */}
        <Card>
          <CardHeader>
            <CardTitle>Team Members ({filteredEmployees.length})</CardTitle>
            <CardDescription>Overview of all employees and their promise performance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredEmployees.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No employees found</p>
                  <p className="text-sm">Try adjusting your filters or search terms</p>
                </div>
              ) : (
                filteredEmployees.map((employee) => (
                  <div
                    key={employee.address}
                    className="flex items-center justify-between p-4 border rounded-lg hover:shadow-md transition-all"
                  >
                    <div className="flex items-center space-x-4 flex-1">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-blue-100 text-blue-600 font-semibold">
                          {employee.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-3 mb-1">
                          <h3 className="font-semibold text-gray-900">{employee.name}</h3>
                          <Badge className={getScoreBadgeColor(employee.promiseScore)}>
                            Score: {employee.promiseScore}
                          </Badge>
                          <Badge variant="outline">{employee.role}</Badge>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                          <span>{employee.email}</span>
                          <span>{employee.department}</span>
                          <span className="font-mono text-xs">{employee.address.slice(0, 12)}...</span>
                        </div>
                        <div className="flex items-center space-x-6 mt-2 text-sm">
                          <div className="flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-orange-500" />
                            <span>{employee.activePromises} active</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <CheckCircle className="w-3 h-3 text-green-500" />
                            <span>{employee.fulfilledPromises} fulfilled</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <XCircle className="w-3 h-3 text-red-500" />
                            <span>{employee.brokenPromises} broken</span>
                          </div>
                          <span className="text-gray-400">
                            Last active: {new Date(employee.lastActive).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {employee.promiseScore >= 80 && (
                        <TrendingUp className="w-4 h-4 text-green-500" title="High Performer" />
                      )}
                      {employee.promiseScore < 60 && (
                        <TrendingDown className="w-4 h-4 text-red-500" title="Needs Attention" />
                      )}
                      <Link href={`/hr/employee/${employee.address}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="w-4 h-4 mr-1" />
                          View Profile
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
