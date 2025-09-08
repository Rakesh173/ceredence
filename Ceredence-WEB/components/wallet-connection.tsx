"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Wallet, ExternalLink, CheckCircle, AlertTriangle } from "lucide-react"

interface WalletConnectionProps {
  onConnect: (address: string) => void
}

export function WalletConnection({ onConnect }: WalletConnectionProps) {
  const [isConnecting, setIsConnecting] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [connectedAddress, setConnectedAddress] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLeatherInstalled, setIsLeatherInstalled] = useState(false)

  useEffect(() => {
    const checkLeatherWallet = () => {
      if (typeof window !== "undefined") {
        // Check for various Leather wallet global variables
        const walletGlobals = {
          LeatherProvider: !!(window as any).LeatherProvider,
          StacksProvider: !!(window as any).StacksProvider,
          leatherProvider: !!(window as any).leatherProvider,
          stacksProvider: !!(window as any).stacksProvider,
          leather: !!(window as any).leather,
          stacks: !!(window as any).stacks,
          // Check for other possible names
          Leather: !!(window as any).Leather,
          STACKS: !!(window as any).STACKS,
          Stacks: !!(window as any).Stacks
        }
        
        // More detailed logging
        console.log("[v0] Raw wallet globals check:")
        Object.entries(walletGlobals).forEach(([key, value]) => {
          console.log(`[v0]   ${key}:`, (window as any)[key], "->", value)
        })
        
        const hasLeather = Object.values(walletGlobals).some(Boolean)
        setIsLeatherInstalled(hasLeather)
        console.log("[v0] Leather wallet detected:", hasLeather)
        console.log("[v0] Available wallet globals:", walletGlobals)
        
        // Log all window properties that might be wallet-related
        const walletLikeProps = Object.keys(window).filter(key => 
          key.toLowerCase().includes('leather') || 
          key.toLowerCase().includes('stacks') ||
          key.toLowerCase().includes('wallet')
        )
        console.log("[v0] Wallet-like window properties:", walletLikeProps)
      }
    }

    checkLeatherWallet()
    // Check multiple times as extensions can load at different times
    const timer1 = setTimeout(checkLeatherWallet, 1000)
    const timer2 = setTimeout(checkLeatherWallet, 3000)
    const timer3 = setTimeout(checkLeatherWallet, 5000)
    
    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
    }
  }, [])

  const connectWallet = async () => {
    setIsConnecting(true)
    setError(null)

    try {
      console.log("[v0] 🚀 NEW CODE LOADED - Starting wallet connection process...")

      if (typeof window !== "undefined" && isLeatherInstalled) {
        // Double-check what's actually available right now
        console.log("[v0] === REAL-TIME WALLET CHECK ===")
        const realTimeCheck = {
          LeatherProvider: (window as any).LeatherProvider,
          StacksProvider: (window as any).StacksProvider,
          leatherProvider: (window as any).leatherProvider,
          stacksProvider: (window as any).stacksProvider,
          leather: (window as any).leather,
          stacks: (window as any).stacks,
          Leather: (window as any).Leather,
          STACKS: (window as any).STACKS,
          Stacks: (window as any).Stacks
        }
        console.log("[v0] Real-time wallet check:", realTimeCheck)
        
        // Try all possible provider names in order of preference
        const providerNames = [
          'LeatherProvider',  // Try new Leather API first (now that we know the correct method)
          'StacksProvider',   // Fallback to legacy
          'Leather', 
          'leatherProvider',
          'stacksProvider',
          'leather',
          'stacks',
          'STACKS',
          'Stacks',
          // Try other wallet providers
          'XverseProviders',
          'Xverse',
          'xverse'
        ]

        for (const providerName of providerNames) {
          const provider = (window as any)[providerName]
          console.log(`[v0] Checking provider: ${providerName} =`, provider)
          if (provider) {
            try {
              console.log(`[v0] ✅ Provider ${providerName} found, attempting connection`)
              console.log(`[v0] Provider object:`, provider)
              
              // For legacy StacksProvider, try different approaches
              if (providerName === 'StacksProvider') {
                try {
                  console.log(`[v0] Trying legacy StacksProvider - checking if already connected`)
                  
                  // First, try to get accounts without requesting (if already connected)
                  if (typeof provider.getAccounts === 'function') {
                    try {
                      const accounts = await provider.getAccounts()
                      console.log(`[v0] getAccounts result:`, accounts)
                      if (accounts && accounts.length > 0) {
                        const address = accounts[0]
                        console.log(`[v0] ✅ Wallet already connected with getAccounts:`, address)
                        setConnectedAddress(address)
                        setIsConnected(true)
                        onConnect(address)
                        return
                      }
                    } catch (getAccountsError) {
                      console.log(`[v0] getAccounts failed:`, getAccountsError)
                    }
                  }
                  
                  // If not connected, try the request method
                  console.log(`[v0] Trying legacy StacksProvider request method`)
                  const response = await provider.request({
                    method: "stx_requestAccounts"
                  })
                  console.log(`[v0] Legacy StacksProvider response:`, response)
                  
                  if (response && response.length > 0) {
                    const address = response[0]
                    console.log(`[v0] ✅ Wallet connected successfully with legacy StacksProvider:`, address)
                    setConnectedAddress(address)
                    setIsConnected(true)
                    onConnect(address)
                    return
                  }
                } catch (legacyError) {
                  console.log(`[v0] ❌ Legacy StacksProvider failed:`, legacyError)
                }
              }
              
              // For Xverse wallet
              if (providerName === 'XverseProviders' || providerName === 'Xverse' || providerName === 'xverse') {
                try {
                  console.log(`[v0] Trying Xverse wallet`)
                  let xverseProvider = provider
                  
                  // XverseProviders might have a nested structure
                  if (provider.StacksProvider) {
                    xverseProvider = provider.StacksProvider
                  }
                  
                  const response = await xverseProvider.request({
                    method: "stx_requestAccounts"
                  })
                  console.log(`[v0] Xverse response:`, response)
                  
                  if (response && response.length > 0) {
                    const address = response[0]
                    console.log(`[v0] ✅ Wallet connected successfully with Xverse:`, address)
                    setConnectedAddress(address)
                    setIsConnected(true)
                    onConnect(address)
                    return
                  }
                } catch (xverseError) {
                  console.log(`[v0] ❌ Xverse wallet failed:`, xverseError)
                }
              }
              
              // For new LeatherProvider, try different API formats
              if (providerName === 'LeatherProvider' || providerName === 'Leather') {
                console.log(`[v0] === ATTEMPTING ${providerName} CONNECTION ===`)
                console.log(`[v0] Provider object keys:`, Object.keys(provider))
                console.log(`[v0] Provider methods:`, Object.getOwnPropertyNames(provider))
                
                try {
                  // Try the new Leather API getAddresses method (RPC-style)
                  console.log(`[v0] Trying new Leather API getAddresses method`)
                  if (typeof provider.request === 'function') {
                    const response = await provider.request('getAddresses')
                    console.log(`[v0] getAddresses response:`, response)
                    
                    if (response && response.result && response.result.addresses && response.result.addresses.length > 0) {
                      // Find Stacks address from the addresses
                      const stacksAddress = response.result.addresses.find(addr => 
                        addr.type === 'stacks' || 
                        addr.type === 'stx' || 
                        addr.type === 'STX' ||
                        addr.chain === 'stacks'
                      )
                      if (stacksAddress) {
                        console.log(`[v0] ✅ Wallet connected successfully with new Leather API:`, stacksAddress.address)
                        setConnectedAddress(stacksAddress.address)
                        setIsConnected(true)
                        onConnect(stacksAddress.address)
                        return
                      } else {
                        // If no specific Stacks address found, use the first address
                        const firstAddress = response.result.addresses[0]
                        console.log(`[v0] ✅ Wallet connected with first available address:`, firstAddress.address)
                        setConnectedAddress(firstAddress.address)
                        setIsConnected(true)
                        onConnect(firstAddress.address)
                        return
                      }
                    }
                  } else {
                    console.log(`[v0] ❌ request method not found on ${providerName}`)
                  }
                } catch (getAddressesError) {
                  console.log(`[v0] ❌ getAddresses method failed:`, getAddressesError)
                }
                
                try {
                  // Try the authenticationRequest method (new Leather API)
                  console.log(`[v0] Trying authenticationRequest for ${providerName}`)
                  if (typeof provider.authenticationRequest === 'function') {
                    const response = await provider.authenticationRequest({
                      appDetails: {
                        name: 'Credence',
                        icon: window.location.origin + '/favicon.ico'
                      }
                    })
                    console.log(`[v0] Authentication request response:`, response)
                    
                    if (response && response.accounts && response.accounts.length > 0) {
                      const address = response.accounts[0]
                      console.log(`[v0] ✅ Wallet connected successfully with authenticationRequest:`, address)
                      setConnectedAddress(address)
                      setIsConnected(true)
                      onConnect(address)
                      return
                    }
                  } else {
                    console.log(`[v0] ❌ authenticationRequest method not found on ${providerName}`)
                  }
                } catch (authError) {
                  console.log(`[v0] ❌ Authentication request failed:`, authError)
                }
                
                try {
                  // Try the generic request method with different parameters
                  console.log(`[v0] Trying generic request method for ${providerName}`)
                  if (typeof provider.request === 'function') {
                    // Try different request formats
                    const requestFormats = [
                      { method: "stx_requestAccounts" },
                      { method: "requestAccounts" },
                      { method: "getAccounts" },
                      "stx_requestAccounts",
                      "requestAccounts",
                      "getAccounts"
                    ]
                    
                    for (const format of requestFormats) {
                      try {
                        console.log(`[v0] Trying request format:`, format)
                        const response = await provider.request(format)
                        console.log(`[v0] Request format response:`, response)
                        
                        if (response && (Array.isArray(response) ? response.length > 0 : response)) {
                          const address = Array.isArray(response) ? response[0] : response
                          console.log(`[v0] ✅ Wallet connected successfully with request format:`, address)
                          setConnectedAddress(address)
                          setIsConnected(true)
                          onConnect(address)
                          return
                        }
                      } catch (formatError) {
                        console.log(`[v0] Request format failed:`, formatError)
                      }
                    }
                  } else {
                    console.log(`[v0] ❌ request method not found on ${providerName}`)
                  }
                } catch (requestError) {
                  console.log(`[v0] ❌ Generic request failed:`, requestError)
                }
                
                console.log(`[v0] === ${providerName} CONNECTION FAILED ===`)
              }
              
              // Try the standard object method (legacy API)
              const response = await provider.request({
                method: "stx_requestAccounts"
              })
              
              console.log(`[v0] ${providerName} response:`, response)
              
              if (response && response.length > 0) {
                const address = response[0]
                console.log(`[v0] Wallet connected successfully with ${providerName}:`, address)
                setConnectedAddress(address)
                setIsConnected(true)
                onConnect(address)
                return
              }
            } catch (providerError) {
              console.log(`[v0] ${providerName} failed:`, providerError)
              
              // If the standard method fails, try alternative methods
              const alternativeMethods = [
                "requestAccounts",
                "getAccounts", 
                "connect",
                "enable"
              ]
              
              for (const method of alternativeMethods) {
                try {
                  console.log(`[v0] Trying ${providerName} method: ${method}`)
                  const altResponse = await provider.request({
                    method: method,
                  })
                  
                  console.log(`[v0] ${providerName} ${method} response:`, altResponse)
                  
                  if (altResponse && (Array.isArray(altResponse) ? altResponse.length > 0 : altResponse)) {
                    const address = Array.isArray(altResponse) ? altResponse[0] : altResponse
                    console.log(`[v0] Wallet connected successfully with ${providerName}.${method}:`, address)
                    setConnectedAddress(address)
                    setIsConnected(true)
                    onConnect(address)
                    return
                  }
                } catch (methodError) {
                  console.log(`[v0] ${providerName}.${method} failed:`, methodError)
                }
              }
            }
          }
        }
      }

      // If no wallet found, show error
      if (!isLeatherInstalled) {
        console.log("[v0] Leather wallet not installed")
        setError("Leather Wallet not detected. Please install a Stacks wallet extension.")
      } else {
        console.log("[v0] No wallet extensions found")
        setError("No Stacks wallet detected. Please install Leather, Hiro, or Xverse wallet extension.")
      }
    } catch (err) {
      console.log("[v0] Wallet connection error:", err)
      setError(err instanceof Error ? err.message : "Failed to connect wallet")
    } finally {
      setIsConnecting(false)
    }
  }

  const disconnectWallet = () => {
    setIsConnected(false)
    setConnectedAddress(null)
    setError(null)
    console.log("[v0] Wallet disconnected")
  }

  const installLeatherWallet = () => {
    window.open("https://leather.io/install-extension", "_blank")
  }

  if (isConnected && connectedAddress) {
    return (
      <div className="space-y-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <CheckCircle className="w-5 h-5 text-green-600 mr-3" />
              <div>
                <p className="text-sm font-medium text-green-800">
                  Wallet Connected
                </p>
                <p className="text-xs text-green-600 font-mono">
                  {connectedAddress.slice(0, 8)}...{connectedAddress.slice(-8)}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={disconnectWallet}
              className="text-green-700 border-green-300 hover:bg-green-100 bg-transparent"
            >
              Disconnect
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <div className="font-medium">{error}</div>
            <div className="text-xs mt-1">
              Install a Stacks wallet extension like Leather, Hiro, or Xverse to continue.
            </div>
          </AlertDescription>
        </Alert>
      )}

      <Button
        onClick={connectWallet}
        disabled={isConnecting}
        className="w-full bg-blue-600 hover:bg-blue-700"
        size="lg"
      >
        {isConnecting ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Connecting to Wallet...
          </>
        ) : (
          <>
            <Wallet className="w-4 h-4 mr-2" />
            Connect Stacks Wallet
          </>
        )}
      </Button>

      {!isLeatherInstalled && (
        <div className="text-center">
          <p className="text-sm text-gray-600 mb-2">Don't have a Stacks wallet?</p>
          <div className="space-y-2">
            <Button
              variant="outline"
              onClick={() => {
                console.log("=== COMPREHENSIVE WALLET DEBUG INFO ===")
                console.log("All window object keys:", Object.keys(window))
                
                // Check all possible wallet-related properties
                const walletProps = [
                  'LeatherProvider', 'Leather', 'StacksProvider', 'Stacks', 'STACKS',
                  'leatherProvider', 'stacksProvider', 'leather', 'stacks',
                  'XverseProviders', 'Xverse', 'xverse'
                ]
                
                const walletGlobals = {}
                walletProps.forEach(prop => {
                  walletGlobals[prop] = !!(window as any)[prop]
                  if ((window as any)[prop]) {
                    console.log(`Found ${prop}:`, (window as any)[prop])
                    console.log(`${prop} methods:`, Object.getOwnPropertyNames((window as any)[prop]))
                  }
                })
                
                console.log("Wallet globals summary:", walletGlobals)
                
                // Find all properties that contain 'leather', 'stacks', or 'wallet'
                const walletLikeProps = Object.keys(window).filter(key => 
                  key.toLowerCase().includes('leather') || 
                  key.toLowerCase().includes('stacks') ||
                  key.toLowerCase().includes('wallet') ||
                  key.toLowerCase().includes('xverse')
                )
                console.log("Wallet-like properties:", walletLikeProps)
                
                alert("Check browser console for comprehensive wallet debug info")
              }}
              className="text-orange-600 border-orange-200 hover:bg-orange-50 bg-transparent w-full"
            >
              🔍 Debug Wallet Detection
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                console.log("=== MANUAL CONNECTION TEST ===")
                try {
                  // Try new LeatherProvider first
                  if ((window as any).LeatherProvider) {
                    console.log("Testing new LeatherProvider...")
                    const leatherProvider = (window as any).LeatherProvider
                    console.log("LeatherProvider:", leatherProvider)
                    
                    const result = await leatherProvider.request({ method: "stx_requestAccounts" })
                    console.log("LeatherProvider result:", result)
                    alert(`LeatherProvider connection successful! Result: ${JSON.stringify(result)}`)
                    return
                  }
                  
                  // Fallback to legacy provider
                  if ((window as any).StacksProvider) {
                    console.log("Testing legacy StacksProvider...")
                    const provider = (window as any).StacksProvider
                    console.log("StacksProvider:", provider)
                    console.log("Provider methods:", Object.getOwnPropertyNames(provider))
                    
                    const result = await provider.request({ method: "stx_requestAccounts" })
                    console.log("StacksProvider result:", result)
                    alert(`StacksProvider connection successful! Result: ${JSON.stringify(result)}`)
                    return
                  }
                  
                  alert("No wallet providers found!")
                } catch (error) {
                  console.log("Manual connection error:", error)
                  alert(`Connection failed: ${error.message}`)
                }
              }}
              className="text-green-600 border-green-200 hover:bg-green-50 bg-transparent w-full"
            >
              🔧 Manual Connection Test
            </Button>
            <Button
              variant="outline"
              onClick={installLeatherWallet}
              className="text-blue-600 border-blue-200 hover:bg-blue-50 bg-transparent w-full"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Install Leather Wallet
            </Button>
            <Button
              variant="outline"
              onClick={() => window.open("https://www.hiro.so/wallet/install-web", "_blank")}
              className="text-blue-600 border-blue-200 hover:bg-blue-50 bg-transparent w-full"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Install Hiro Wallet
            </Button>
            <Button
              variant="outline"
              onClick={() => window.open("https://www.xverse.app/download", "_blank")}
              className="text-blue-600 border-blue-200 hover:bg-blue-50 bg-transparent w-full"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Install Xverse Wallet
            </Button>
          </div>
        </div>
      )}

      <div className="bg-blue-50 p-3 rounded-lg">
        <p className="text-xs text-blue-700">
          <strong>Secure Connection:</strong> Your wallet connection is encrypted and secure. Credence never stores your
          private keys or has access to your funds.
          {!isLeatherInstalled && (
            <span className="block mt-1">
              <em>Currently running in demo mode. Install Leather Wallet for full functionality.</em>
            </span>
          )}
        </p>
      </div>
    </div>
  )
}
