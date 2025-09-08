# Credence Smart Contract Deployment Guide

## Overview
The Credence smart contract implements a soulbound NFT system for employee promises with a PROM points tracking system on the Stacks blockchain.

## Contract Features

### NFT Minting
- Every new promise creates a soulbound NFT
- NFTs are non-transferable (soulbound)
- Metadata includes: promiseId, title, category, deadline, creator, status

### PROM Points System
- Create promise: No immediate change in points
- Fulfill promise: +10 PROM points
- Break promise: -5 PROM points (minimum 0)

### Functions
- `create-promise(title, category, deadline)` - Mints new promise NFT
- `fulfill-promise(promise-id)` - Updates status to fulfilled, +10 points
- `break-promise(promise-id)` - Updates status to broken, -5 points
- `get-prom-points(employee)` - Returns employee's PROM points
- `get-promise(promise-id)` - Returns promise NFT details

## Local Testing with Clarinet

### Prerequisites
```bash
# Install Clarinet
curl -L https://github.com/hirosystems/clarinet/releases/latest/download/clarinet-installer.sh | bash

# Or using npm
npm install -g @hirosystems/clarinet
```

### Setup
```bash
# Initialize Clarinet project (if not already done)
clarinet new credence-contract
cd credence-contract

# Copy the contract file to contracts/credence.clar
# Copy the test file to tests/credence_test.ts
# Copy Clarinet.toml to project root
```

### Running Tests
```bash
# Run all tests
clarinet test

# Run specific test
clarinet test --filter "Create Promise"

# Run with verbose output
clarinet test --verbose
```

### Testing Individual Functions

#### 1. Create Promise
```bash
# In Clarinet console
clarinet console

# Create a promise
(contract-call? .credence create-promise "Complete React tutorial" "Technical" u1640995200)

# Check the promise
(contract-call? .credence get-promise u1)
```

#### 2. Fulfill Promise
```bash
# Fulfill the promise (gives +10 PROM points)
(contract-call? .credence fulfill-promise u1)

# Check PROM points
(contract-call? .credence get-prom-points tx-sender)
```

#### 3. Break Promise
```bash
# Create another promise first
(contract-call? .credence create-promise "Learn TypeScript" "Technical" u1640995200)

# Break the promise (gives -5 PROM points)
(contract-call? .credence break-promise u2)

# Check PROM points
(contract-call? .credence get-prom-points tx-sender)
```

## Deployment to Stacks Testnet

### Prerequisites
1. Install Stacks CLI: `npm install -g @stacks/cli`
2. Get testnet STX from faucet: https://explorer.stacks.co/sandbox/faucet
3. Create a wallet: `stx make_keychain`

### Deploy Contract
```bash
# Deploy to testnet
stx deploy_contract ./contracts/credence.clar credence 0x[your-private-key] --testnet

# Or using Clarinet
clarinet deploy --testnet
```

### Verify Deployment
```bash
# Check contract on explorer
# https://explorer.stacks.co/?chain=testnet

# Interact with deployed contract
stx call_contract_func [contract-address] credence create-promise "Test Promise" "Technical" 1640995200 0x[your-private-key] --testnet
```

## Contract Addresses

### Testnet
- Contract: `[TO_BE_DEPLOYED]`
- Explorer: https://explorer.stacks.co/?chain=testnet

### Mainnet
- Contract: `[TO_BE_DEPLOYED]`
- Explorer: https://explorer.stacks.co/?chain=mainnet

## Integration with Frontend

### API Endpoints to Add
The backend should be updated to interact with the smart contract:

```javascript
// In backend/routes/blockchain.js
const createPromiseOnChain = async (promiseData) => {
  // Call create-promise function
  const result = await stacksApi.callContractFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: 'credence',
    functionName: 'create-promise',
    functionArgs: [
      promiseData.title,
      promiseData.category,
      promiseData.deadline
    ],
    senderKey: promiseData.creatorPrivateKey
  });
  return result;
};

const fulfillPromiseOnChain = async (promiseId, creatorPrivateKey) => {
  // Call fulfill-promise function
  const result = await stacksApi.callContractFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: 'credence',
    functionName: 'fulfill-promise',
    functionArgs: [promiseId],
    senderKey: creatorPrivateKey
  });
  return result;
};
```

### Frontend Integration
Update the frontend to show on-chain data:

```typescript
// In components/promise-card.tsx
const getOnChainStatus = async (promiseId: string) => {
  const response = await fetch(`/api/blockchain/promise/${promiseId}`);
  return response.json();
};

const getPROMPoints = async (walletAddress: string) => {
  const response = await fetch(`/api/blockchain/prom-points/${walletAddress}`);
  return response.json();
};
```

## Security Considerations

1. **Soulbound NFTs**: NFTs cannot be transferred, ensuring they stay with the creator
2. **Authorization**: Only promise creators can fulfill or break their promises
3. **Immutable Metadata**: Promise data cannot be modified after creation
4. **PROM Points Protection**: Points cannot go below 0

## Error Codes

- `100`: Not authorized
- `101`: Not found
- `102`: Invalid status
- `103`: Not creator
- `104`: Already fulfilled
- `105`: Already broken

## Gas Costs (Estimated)

- Create Promise: ~50,000 microSTX
- Fulfill Promise: ~30,000 microSTX
- Break Promise: ~30,000 microSTX
- Read Operations: Free

## Support

For issues or questions:
1. Check the test cases in `tests/credence_test.ts`
2. Review the contract code in `contracts/credence.clar`
3. Test locally with Clarinet before deploying
4. Verify on Stacks Explorer after deployment
