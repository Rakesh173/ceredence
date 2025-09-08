# Credence Project - Complete Workflow

## 🏗️ **Project Architecture Overview**

```
┌─────────────────────────────────────────────────────────────────┐
│                        CREDENCE ECOSYSTEM                      │
├─────────────────────────────────────────────────────────────────┤
│  Frontend (Next.js)  │  Backend (Node.js)  │  Blockchain (Stacks) │
│  ┌─────────────────┐ │ ┌─────────────────┐ │ ┌─────────────────┐ │
│  │ React Components│ │ │ Express API     │ │ │ Clarity Contract│ │
│  │ Wallet Connect  │ │ │ MongoDB         │ │ │ Soulbound NFTs  │ │
│  │ State Management│ │ │ JWT Auth        │ │ │ PROM Points     │ │
│  └─────────────────┘ │ └─────────────────┘ │ └─────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## 🔄 **Complete User Workflow**

### 1. **User Authentication & Wallet Connection**
```
User Opens App → Wallet Connection → Backend Authentication → JWT Token
```

**Frontend Flow:**
- User visits `/login`
- `WalletConnection` component detects wallet (Leather/Hiro/Xverse)
- Calls `connectWallet()` function
- Gets wallet address from blockchain
- Sends address to backend

**Backend Flow:**
- Receives wallet address at `POST /api/auth/login`
- Checks if user exists in MongoDB
- If new user → redirects to onboarding
- If existing user → generates JWT token
- Returns token to frontend

**Database:**
- User document stored with wallet address, email, company info

### 2. **New User Onboarding**
```
Onboarding Flow → User Registration → Backend Storage → JWT Token
```

**Frontend Flow:**
- `OnboardingFlow` component collects user details
- Form validation and submission
- Calls `POST /api/auth/register`

**Backend Flow:**
- Validates user data
- Creates new user in MongoDB
- Generates JWT token
- Returns success response

### 3. **Promise Creation Workflow**
```
Create Promise → Backend Storage → Blockchain NFT → Frontend Update
```

**Frontend Flow:**
- User visits `/create-promise`
- Fills promise form (title, category, deadline)
- Submits form via `POST /api/promises`

**Backend Flow:**
- Validates promise data
- Stores promise in MongoDB
- **NEW: Calls smart contract** `create-promise` function
- Mints soulbound NFT on blockchain
- Returns promise ID and NFT details

**Blockchain Flow:**
- Smart contract receives promise data
- Mints new soulbound NFT with metadata
- Stores promise details on-chain
- Returns NFT ID

### 4. **Promise Management Workflow**
```
Promise Actions → Backend Update → Blockchain Update → PROM Points
```

**Fulfill Promise:**
- User clicks "Fulfill" on promise
- Frontend calls `POST /api/promises/:id/fulfill`
- Backend updates MongoDB status
- **NEW: Calls smart contract** `fulfill-promise` function
- Blockchain updates NFT status to "fulfilled"
- **+10 PROM points** added to user's on-chain score

**Break Promise:**
- User clicks "Break" on promise
- Frontend calls `POST /api/promises/:id/break`
- Backend updates MongoDB status
- **NEW: Calls smart contract** `break-promise` function
- Blockchain updates NFT status to "broken"
- **-5 PROM points** deducted from user's on-chain score

### 5. **Dashboard & Analytics Workflow**
```
Data Aggregation → Backend Processing → Frontend Display
```

**User Dashboard:**
- Fetches user data from `GET /api/auth/me`
- Gets promise statistics from `GET /api/users/stats`
- Displays recent promises from `GET /api/users/promises`
- **NEW: Shows on-chain PROM points** from blockchain

**HR Dashboard:**
- HR login with company code
- Views all company employees
- Analytics from `GET /api/analytics/*` endpoints
- **NEW: On-chain promise verification**

## 🔗 **API Endpoints Workflow**

### **Authentication Endpoints:**
```
POST /api/auth/login          → Wallet-based login
POST /api/auth/register       → New user registration
POST /api/auth/hr-login       → HR login with company code
GET  /api/auth/me             → Get current user data
POST /api/auth/refresh        → Refresh JWT token
```

### **Promise Management Endpoints:**
```
GET    /api/promises          → List user's promises
POST   /api/promises          → Create new promise
GET    /api/promises/:id      → Get promise details
PUT    /api/promises/:id      → Update promise
DELETE /api/promises/:id      → Delete promise
POST   /api/promises/:id/fulfill → Fulfill promise
POST   /api/promises/:id/break   → Break promise
```

### **NEW: Blockchain Integration Endpoints:**
```
POST /api/blockchain/create-promise    → Create promise on blockchain
POST /api/blockchain/fulfill-promise   → Fulfill promise on blockchain
POST /api/blockchain/break-promise     → Break promise on blockchain
GET  /api/blockchain/prom-points/:addr → Get PROM points from blockchain
GET  /api/blockchain/promise/:id       → Get promise from blockchain
GET  /api/blockchain/contract-info     → Get contract information
```

### **HR Management Endpoints:**
```
GET  /api/hr/employees        → List company employees
GET  /api/hr/analytics        → Company analytics
GET  /api/hr/employee/:id     → Employee details
```

## 🗄️ **Database Schema Workflow**

### **MongoDB Collections:**

**Users Collection:**
```javascript
{
  _id: ObjectId,
  email: String (unique),
  walletAddress: String (unique),
  name: String,
  company: String,
  department: String,
  role: String,
  promPoints: Number, // Synced with blockchain
  createdAt: Date,
  updatedAt: Date
}
```

**Promises Collection:**
```javascript
{
  _id: ObjectId,
  title: String,
  description: String,
  category: String,
  deadline: Date,
  status: String, // active, fulfilled, broken
  creator: ObjectId (ref: User),
  company: String,
  blockchainId: String, // NFT ID from smart contract
  blockchainTxId: String, // Transaction ID
  createdAt: Date,
  updatedAt: Date
}
```

**Companies Collection:**
```javascript
{
  _id: ObjectId,
  name: String (unique),
  hrAccessCode: String (unique),
  employees: [ObjectId], // Array of user IDs
  createdAt: Date
}
```

## ⛓️ **Blockchain Integration Workflow**

### **Smart Contract Functions:**

**Contract: `credence.clar`**

```clarity
;; NFT Minting
create-promise(title, category, deadline) → promise-id

;; Promise Management
fulfill-promise(promise-id) → success (+10 PROM points)
break-promise(promise-id) → success (-5 PROM points)

;; Data Retrieval
get-prom-points(employee-address) → points
get-promise(promise-id) → promise-data
```

### **Blockchain Data Flow:**
```
Frontend Action → Backend API → Smart Contract → Blockchain Storage
```

1. **Promise Creation:**
   - Frontend submits promise form
   - Backend stores in MongoDB
   - Backend calls smart contract `create-promise`
   - Blockchain mints soulbound NFT
   - NFT metadata stored on-chain

2. **Promise Fulfillment:**
   - User marks promise as fulfilled
   - Backend updates MongoDB
   - Backend calls smart contract `fulfill-promise`
   - Blockchain updates NFT status
   - PROM points increased by 10

3. **Promise Breaking:**
   - User marks promise as broken
   - Backend updates MongoDB
   - Backend calls smart contract `break-promise`
   - Blockchain updates NFT status
   - PROM points decreased by 5

## 🔐 **Security & Authentication Workflow**

### **JWT Authentication:**
```
Login → JWT Generation → Token Storage → API Authorization
```

1. **Token Generation:**
   - User authenticates with wallet
   - Backend generates JWT with user data
   - Token includes: user ID, email, wallet address, role

2. **Token Validation:**
   - All protected routes check JWT
   - Middleware validates token signature
   - Extracts user data for request processing

3. **Authorization:**
   - Users can only access their own data
   - HR users can access company data
   - Blockchain operations require wallet ownership

### **Blockchain Security:**
- **Soulbound NFTs:** Cannot be transferred
- **Creator Authorization:** Only promise creators can fulfill/break
- **Immutable Data:** Promise metadata cannot be modified
- **Points Protection:** PROM points cannot go negative

## 📊 **Data Synchronization Workflow**

### **MongoDB ↔ Blockchain Sync:**
```
Database Update → Blockchain Call → Verification → Sync Status
```

1. **Promise Creation Sync:**
   - MongoDB stores promise data
   - Blockchain mints NFT
   - Backend stores blockchain ID in MongoDB
   - Sync status: ✅ Complete

2. **Promise Status Sync:**
   - User action triggers both updates
   - MongoDB status updated
   - Blockchain status updated
   - PROM points synced
   - Sync status: ✅ Complete

3. **Data Verification:**
   - Backend can verify on-chain data
   - Cross-reference MongoDB and blockchain
   - Handle sync discrepancies

## 🚀 **Deployment Workflow**

### **Development Environment:**
```
Local Development → Testing → Staging → Production
```

1. **Local Development:**
   - Frontend: `npm run dev` (localhost:3000)
   - Backend: `npm start` (localhost:5000)
   - Blockchain: Local Clarinet testing

2. **Testing:**
   - Unit tests for smart contract
   - Integration tests for API
   - End-to-end tests for frontend

3. **Deployment:**
   - Smart contract deployed to testnet
   - Backend deployed to cloud
   - Frontend deployed to Vercel/Netlify

### **Production Environment:**
- **Frontend:** Vercel/Netlify hosting
- **Backend:** AWS/Google Cloud/DigitalOcean
- **Database:** MongoDB Atlas
- **Blockchain:** Stacks mainnet

## 🔄 **Real-time Updates Workflow**

### **Frontend State Management:**
```
User Action → API Call → State Update → UI Refresh
```

1. **Promise Creation:**
   - Form submission
   - API call to backend
   - Backend calls blockchain
   - Frontend updates promise list
   - UI shows new promise

2. **Promise Status Change:**
   - User clicks fulfill/break
   - API call to backend
   - Backend updates both DB and blockchain
   - Frontend updates promise status
   - PROM points updated in UI

3. **Dashboard Updates:**
   - Real-time promise statistics
   - Live PROM points display
   - Recent activity updates

## 📱 **Mobile & Responsive Workflow**

### **Cross-Platform Compatibility:**
- **Desktop:** Full feature set
- **Tablet:** Optimized layout
- **Mobile:** Touch-friendly interface
- **Wallet Integration:** Works with mobile wallets

## 🎯 **Key Benefits of This Workflow**

1. **Decentralized:** Promise data stored on blockchain
2. **Transparent:** All promise actions are verifiable
3. **Immutable:** Promise history cannot be tampered with
4. **Incentivized:** PROM points system encourages completion
5. **Secure:** JWT + blockchain authentication
6. **Scalable:** Microservices architecture
7. **User-Friendly:** Intuitive frontend interface

This workflow ensures a complete, secure, and user-friendly employee promise tracking system with blockchain integration for transparency and immutability.
