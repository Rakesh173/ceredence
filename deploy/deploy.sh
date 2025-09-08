#!/bin/bash

# Credence Smart Contract Deployment Script
# This script deploys the Credence contract to Stacks testnet

set -e

echo "🚀 Credence Smart Contract Deployment Script"
echo "============================================="

# Check if Clarinet is installed
if ! command -v clarinet &> /dev/null; then
    echo "❌ Clarinet is not installed. Please install it first:"
    echo "   curl -L https://github.com/hirosystems/clarinet/releases/latest/download/clarinet-installer.sh | bash"
    exit 1
fi

# Check if contract file exists
if [ ! -f "contracts/credence.clar" ]; then
    echo "❌ Contract file not found: contracts/credence.clar"
    exit 1
fi

# Check if Clarinet.toml exists
if [ ! -f "Clarinet.toml" ]; then
    echo "❌ Clarinet.toml not found"
    exit 1
fi

echo "✅ Prerequisites check passed"

# Run tests first
echo "🧪 Running tests..."
if ! clarinet test; then
    echo "❌ Tests failed. Please fix the issues before deploying."
    exit 1
fi

echo "✅ All tests passed"

# Check if we want to deploy to testnet
read -p "Do you want to deploy to Stacks testnet? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Deployment cancelled."
    exit 0
fi

# Deploy to testnet
echo "🚀 Deploying to Stacks testnet..."
if clarinet deploy --testnet; then
    echo "✅ Contract deployed successfully to testnet!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Check your contract on Stacks Explorer: https://explorer.stacks.co/?chain=testnet"
    echo "2. Update your backend with the new contract address"
    echo "3. Test the deployed contract functions"
    echo ""
    echo "🔗 Useful links:"
    echo "- Testnet Explorer: https://explorer.stacks.co/?chain=testnet"
    echo "- Testnet Faucet: https://explorer.stacks.co/sandbox/faucet"
    echo "- Documentation: deploy/README.md"
else
    echo "❌ Deployment failed. Please check the error messages above."
    exit 1
fi
