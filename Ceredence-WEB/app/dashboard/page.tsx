"use client"

import { Button } from "@/components/ui/button"
import { Plus, User, LogOut, Bell, Settings } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { PromiseScoreChart } from "@/components/promise-score-chart"
import { DashboardStats } from "@/components/dashboard-stats"
import { RecentActivity } from "@/components/recent-activity"
import { useEffect, useState } from "react"
import { apiRequest, clearAuth } from "@/lib/api"
import { API } from "@/lib/routes"

export default function DashboardPage() {
  const [userData, setUserData] = useState<any | null>(null)
  const [promises, setPromises] = useState<any[]>([])

  useEffect(() => {
    const load = async () => {
      try {
        const me = await apiRequest<{ success: boolean; data: { user: any } }>(API.auth.me)
        const stats = await apiRequest<{ success: boolean; data: { stats: any } }>(API.users.stats)
        const list = await apiRequest<{ success: boolean; data: { promises: any[] } }>(`${API.users.promises}?page=1&limit=10`)

        setUserData({
          address: me.data.user.walletAddress ?? me.data.user.email,
          name: me.data.user.name,
          promiseScore: stats.data.stats.promiseScore,
          scoreTrend: "up",
          scoreTrendValue: 0,
          activePromises: stats.data.stats.activePromises,
          fulfilledPromises: stats.data.stats.fulfilledPromises,
          brokenPromises: stats.data.stats.brokenPromises,
          totalStaked: stats.data.stats.totalStaked,
          promBalance: stats.data.stats.promBalance,
          avgCompletionTime: stats.data.stats.avgCompletionTime,
        })
        setPromises(list.data.promises || [])
      } catch (e) {
        // token invalid -> clear auth and redirect to login
        clearAuth()
        if (typeof window !== "undefined") window.location.href = "/login"
      }
    }
    load()
  }, [])

  // Refresh data when page becomes visible (e.g., returning from promise action)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Reload dashboard data when page becomes visible
        window.location.reload()
      }
    }

    const handleFocus = () => {
      // Reload dashboard data when window gains focus
      window.location.reload()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', handleFocus)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleFocus)
    }
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card shadow-sm border-b border-border sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Image
                src="/images/credence-logo.png"
                alt="Credence Logo"
                width={40}
                height={40}
                className="rounded-lg"
              />
              <div>
                <h1 className="text-xl font-bold text-foreground">Credence</h1>
                <p className="text-sm text-muted-foreground">Welcome back, {userData?.name || 'User'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                <Bell className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                <Settings className="w-4 h-4" />
              </Button>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground bg-muted px-3 py-2 rounded-lg">
                <User className="w-4 h-4" />
                <span className="font-mono">{userData?.address?.slice(0, 8)}...</span>
              </div>
              <Button variant="outline" size="sm">
                <LogOut className="w-4 h-4 mr-2" />
                Disconnect
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 space-y-8">
        {/* Promise Score Section */}
        {userData && (
          <PromiseScoreChart
            score={userData.promiseScore}
            trend={userData.scoreTrend}
            trendValue={userData.scoreTrendValue}
            activePromises={userData.activePromises}
            fulfilledPromises={userData.fulfilledPromises}
            brokenPromises={userData.brokenPromises}
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/create-promise" className="group">
            <Button className="w-full h-16 text-base font-medium bg-primary hover:bg-primary/90 shadow-sm hover:shadow-md transition-all group-hover:scale-[1.02]">
              <Plus className="w-5 h-5 mr-2" />
              Create New Promise
            </Button>
          </Link>
          <Link href="/history" className="group">
            <Button
              variant="outline"
              className="w-full h-16 text-base font-medium border-border hover:bg-accent hover:text-accent-foreground transition-all group-hover:scale-[1.02] bg-transparent"
            >
              View Promise History
            </Button>
          </Link>
          <Link href="/profile" className="group">
            <Button
              variant="outline"
              className="w-full h-16 text-base font-medium border-border hover:bg-accent hover:text-accent-foreground transition-all group-hover:scale-[1.02] bg-transparent"
            >
              Export Profile
            </Button>
          </Link>
        </div>

        {/* Dashboard Stats */}
        {userData && (
          <DashboardStats
            activePromises={userData.activePromises}
            fulfilledPromises={userData.fulfilledPromises}
            brokenPromises={userData.brokenPromises}
            totalStaked={userData.totalStaked}
            promBalance={userData.promBalance}
            avgCompletionTime={userData.avgCompletionTime}
          />
        )}

        {/* Recent Activity */}
        <RecentActivity promises={promises} />
      </main>
    </div>
  )
}
