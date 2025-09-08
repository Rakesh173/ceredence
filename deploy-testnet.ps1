# Credence Smart Contract Testnet Deployment Script
# This script deploys the Credence contract to Stacks testnet using Stacks CLI

Write-Host "🚀 Credence Smart Contract Testnet Deployment" -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Green

# Check if Stacks CLI is installed
try {
    $stxVersion = & stx --version 2>$null
    Write-Host "✅ Stacks CLI is installed" -ForegroundColor Green
} catch {
    Write-Host "❌ Stacks CLI is not installed. Please install it first:" -ForegroundColor Red
    Write-Host "   npm install -g @stacks/cli" -ForegroundColor Yellow
    exit 1
}

# Check if contract file exists
if (-not (Test-Path "contracts/credence.clar")) {
    Write-Host "❌ Contract file not found: contracts/credence.clar" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Contract file found" -ForegroundColor Green

# Check if we want to deploy to testnet
$deploy = Read-Host "Do you want to deploy to Stacks testnet? (y/N)"
if ($deploy -ne "y" -and $deploy -ne "Y") {
    Write-Host "Deployment cancelled." -ForegroundColor Yellow
    exit 0
}

# Get deployment parameters
Write-Host "`n📋 Deployment Parameters:" -ForegroundColor Cyan
Write-Host "You'll need the following information:" -ForegroundColor Yellow
Write-Host "1. A Stacks wallet with testnet STX tokens" -ForegroundColor Yellow
Write-Host "2. Your wallet's private key" -ForegroundColor Yellow
Write-Host "3. Testnet STX can be obtained from: https://explorer.stacks.co/sandbox/faucet" -ForegroundColor Yellow

$privateKey = Read-Host "`nEnter your wallet private key (or press Enter to skip)"
if (-not $privateKey) {
    Write-Host "Deployment skipped. You can deploy manually using:" -ForegroundColor Yellow
    Write-Host "stx deploy_contract ./contracts/credence.clar credence 1000 0 YOUR_PRIVATE_KEY --testnet" -ForegroundColor Cyan
    exit 0
}

# Deploy to testnet
Write-Host "`n🚀 Deploying to Stacks testnet..." -ForegroundColor Green
try {
    $result = & stx deploy_contract ./contracts/credence.clar credence 1000 0 $privateKey --testnet
    Write-Host "✅ Contract deployed successfully!" -ForegroundColor Green
    Write-Host "`n📋 Deployment Details:" -ForegroundColor Cyan
    Write-Host $result -ForegroundColor White
    
    Write-Host "`n🔗 Next Steps:" -ForegroundColor Cyan
    Write-Host "1. Check your contract on Stacks Explorer: https://explorer.stacks.co/?chain=testnet" -ForegroundColor Yellow
    Write-Host "2. Update your backend with the new contract address" -ForegroundColor Yellow
    Write-Host "3. Test the deployed contract functions" -ForegroundColor Yellow
    
} catch {
    Write-Host "❌ Deployment failed: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Please check your private key and try again." -ForegroundColor Yellow
    exit 1
}