"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { WalletConnection } from "@/components/wallet-connection"
import { OnboardingFlow } from "@/components/onboarding-flow"
import { apiRequest, setAuth } from "@/lib/api"
import { API } from "@/lib/routes"

export default function LoginPage() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const router = useRouter()

  const handleWalletConnect = (address: string) => {
    console.log("[v0] Employee wallet connected:", address)
    setWalletAddress(address)

    // Check backend for existing user by wallet or token
    ;(async () => {
      try {
        // Try to fetch current user if token exists
        const token = typeof window !== "undefined" ? localStorage.getItem("credence_token") : null
        if (token) {
          await apiRequest(API.auth.me)
          router.push("/dashboard")
          return
        }
      } catch {}

      try {
        const res = await apiRequest<{ success: boolean; data: any; message?: string }>(API.auth.login, {
          method: "POST",
          body: { walletAddress: address },
          auth: false,
        })
        if (res?.data?.token) {
          setAuth(res.data.token)
          router.push("/dashboard")
        } else {
          setShowOnboarding(true)
        }
      } catch (e) {
        setShowOnboarding(true)
      }
    })()
  }

  const handleOnboardingComplete = () => {
    console.log("[v0] Onboarding completed for:", walletAddress)
    router.push("/dashboard")
  }

  if (showOnboarding && walletAddress) {
    return <OnboardingFlow walletAddress={walletAddress} onComplete={handleOnboardingComplete} />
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
              <Image
                src="/images/credence-logo.png"
                alt="Credence Logo"
                width={80}
                height={80}
                className="rounded-xl"
              />
            </div>
            <CardTitle className="text-2xl">Welcome to Credence</CardTitle>
            <CardDescription>Connect your Leather Wallet to access your promise management dashboard</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <WalletConnection onConnect={handleWalletConnect} />

            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">HR Personnel?</p>
              <Link href="/hr/login" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                Access HR Dashboard →
              </Link>
            </div>

            <div className="border-t pt-4">
              <p className="text-xs text-gray-400 text-center">
                By connecting your wallet, you agree to our terms of service and privacy policy. Your wallet address
                will be used to identify your promises on the blockchain.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
