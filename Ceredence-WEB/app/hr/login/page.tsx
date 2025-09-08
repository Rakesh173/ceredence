"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Shield, Users, BarChart3 } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { WalletConnection } from "@/components/wallet-connection"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { apiRequest, setAuth } from "@/lib/api"
import { API } from "@/lib/routes"

export default function HRLoginPage() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [hrCode, setHrCode] = useState("")
  const [hrName, setHrName] = useState("")
  const [company, setCompany] = useState("")
  const [isVerifying, setIsVerifying] = useState(false)
  const [companies, setCompanies] = useState<Array<{id: string, name: string}>>([])
  const router = useRouter()

  useEffect(() => {
    // Set static companies for HR login
    setCompanies([
      { id: "tech-corp", name: "TechCorp Inc." },
      { id: "innovate-solutions", name: "Innovate Solutions" },
      { id: "digital-dynamics", name: "Digital Dynamics" },
      { id: "future-systems", name: "Future Systems Ltd." },
      { id: "nexus-enterprises", name: "Nexus Enterprises" },
      { id: "quantum-labs", name: "Quantum Labs" },
    ])

    // Check if HR user is already logged in
    const checkExistingAuth = async () => {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("credence_token") : null
        console.log("🔍 Checking existing auth, token exists:", !!token)
        
        if (token) {
          // Try to validate the existing token
          console.log("🔍 Validating existing token...")
          const userRes = await apiRequest<{ success: boolean; data: { user: any } }>(API.auth.me)
          console.log("🔍 User response:", userRes?.data?.user)
          
          if (userRes?.data?.user?.isHR) {
            console.log("✅ User is HR, redirecting to dashboard")
            // User is already logged in as HR, redirect to HR dashboard
            router.push("/hr")
            return
          } else {
            console.log("❌ User is not HR, clearing token")
            clearAuth()
          }
        } else {
          console.log("❌ No token found")
        }
      } catch (error) {
        console.log("❌ Auth check failed:", error)
        // Token is invalid or expired, clear it and show login form
        if (typeof window !== "undefined") {
          localStorage.removeItem("credence_token")
        }
      }
    }

    checkExistingAuth()
  }, [router])

  const handleWalletConnect = (address: string) => {
    setWalletAddress(address)
  }

  const handleHRAccess = async () => {
    if (!walletAddress || !hrCode || !hrName || !company) return

    setIsVerifying(true)
    console.log("🔍 Starting HR login process...")

    try {
      const requestBody = { 
        email: `${hrName.replace(/\s+/g, '.').toLowerCase()}@${company.replace(/\s+/g, '').toLowerCase()}.com`, 
        hrAccessCode: hrCode, 
        name: hrName, 
        company,
        walletAddress: walletAddress
      }
      
      console.log("🔍 HR login request body:", requestBody)
      
      const res = await apiRequest<{ success: boolean; data: { token?: string } }>(API.auth.hrLogin, {
        method: "POST",
        auth: false,
        body: requestBody,
      })
      
      console.log("🔍 HR login response:", res)
      
      if (res?.data?.token) {
        console.log("✅ Token received, setting auth and redirecting")
        setAuth(res.data.token)
        router.push("/hr")
      } else {
        console.log("❌ No token in response")
        alert("Login failed: No token received")
      }
    } catch (e) {
      console.log("❌ HR login error:", e)
      alert("Invalid HR access. Please check your details and try again.")
    } finally {
      setIsVerifying(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Back to Home */}
        <Link href="/" className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-8">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Link>

        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="relative">
                <Image
                  src="/images/credence-logo.png"
                  alt="Credence Logo"
                  width={80}
                  height={80}
                  className="rounded-xl"
                />
                <div className="absolute -bottom-2 -right-2 bg-blue-600 rounded-full p-1">
                  <Shield className="w-4 h-4 text-white" />
                </div>
              </div>
            </div>
            <CardTitle className="text-2xl">HR Dashboard Access</CardTitle>
            <CardDescription>Connect your wallet and provide your details to access the HR dashboard</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Wallet Connection */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Step 1: Connect Wallet</Label>
              <WalletConnection onConnect={handleWalletConnect} />
            </div>

            {/* HR Details Form */}
            {walletAddress && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="hrName" className="text-sm font-medium">
                    Step 2: Your Full Name
                  </Label>
                  <Input
                    id="hrName"
                    type="text"
                    placeholder="Enter your full name"
                    value={hrName}
                    onChange={(e) => setHrName(e.target.value)}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Step 3: Select Company</Label>
                  <Select value={company} onValueChange={setCompany}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select your company" />
                    </SelectTrigger>
                    <SelectContent>
                      {companies.map((company) => (
                        <SelectItem key={company.id} value={company.name}>
                          {company.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hrCode" className="text-sm font-medium">
                    Step 4: Enter HR Access Code
                  </Label>
                  <Input
                    id="hrCode"
                    type="password"
                    placeholder="Enter your HR access code"
                    value={hrCode}
                    onChange={(e) => setHrCode(e.target.value)}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground">
                    Contact your administrator if you don't have an access code
                  </p>
                </div>

                <Button
                  onClick={handleHRAccess}
                  disabled={!hrCode || !hrName || !company || isVerifying}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {isVerifying ? "Verifying Access..." : "Access HR Dashboard"}
                </Button>
              </div>
            )}

            {/* HR Features Preview */}
            <div className="border-t pt-4">
              <p className="text-sm font-medium mb-3">HR Dashboard Features:</p>
              <div className="grid grid-cols-1 gap-2">
                <div className="flex items-center text-sm text-muted-foreground">
                  <Users className="w-4 h-4 mr-2 text-blue-600" />
                  View all employee profiles and promise history
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                  <BarChart3 className="w-4 h-4 mr-2 text-blue-600" />
                  Access team analytics and performance metrics
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                  <Shield className="w-4 h-4 mr-2 text-blue-600" />
                  Export employee data for verification
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <p className="text-xs text-muted-foreground text-center">
                HR access requires additional authentication for security. All actions are logged and auditable.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
