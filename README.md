# Ceredence Monorepo

This repository contains the complete Ceredence project, including smart contracts, backend services, and the Next.js web application.

## Repository Structure

- `Ceredence-WEB/` — Next.js app (frontend)
- `backend/` — Node.js/Express API (backend)
- `contracts/` — Clarity smart contracts
- `deploy/` — Deployment scripts and docs
- `settings/` — Network/environment settings
- `tests/` — Contract/app tests
- `readme/` — Central documentation folder for project-wide docs

Other helpful docs at the root:

- `SMART_CONTRACT_SUMMARY.md` — Overview of smart contracts
- `PROJECT_WORKFLOW.md` — Project workflows and processes
- `WORKFLOW_DIAGRAM.txt` — High-level workflow diagram

## Getting Started

### Prerequisites

- Node.js LTS and a package manager (npm, pnpm, or yarn)
- Docker (optional, if you containerize services)
- Clarinet (for Clarity contracts)

### Install and Run

Frontend (Next.js):

```bash
cd Ceredence-WEB
npm install
npm run dev
```

Backend (Express):

```bash
cd backend
npm install
npm run dev
```

Contracts (Clarinet):

```bash
clarinet check
clarinet test
```

## Documentation

- Frontend app readme: `Ceredence-WEB/README.md`
- Backend readme: `backend/README.md`
- Deployment notes: `deploy/README.md`
- Central docs live in `readme/`.

If a readme is missing in a package, see `readme/` for the relevant guide or open an issue.

## Tech Stack

- Frontend: Next.js, React, Tailwind CSS
- Backend: Node.js, Express, MongoDB (Mongoose), JWT
- Smart Contracts: Clarity (Stacks), managed via Clarinet
- Tooling: Jest, Supertest, Nodemon, PostCSS, TypeScript (frontend)

## Environment Setup

Backend environment variables (create `backend/.env`):

```bash
cp backend/env.example backend/.env
# then edit backend/.env as needed
```

Key variables in `backend/.env`:

- `PORT` (default 5000)
- `MONGODB_URI`, `MONGODB_TEST_URI`
- `JWT_SECRET`, `JWT_REFRESH_SECRET`
- `STACKS_NETWORK`, `STACKS_API_URL`, `STACKS_CONTRACT_ADDRESS`, `STACKS_CONTRACT_NAME`
- `CORS_ORIGIN`

Frontend environment variables (if needed):

Create `Ceredence-WEB/.env.local` and add any required public URLs to call the backend, e.g.:

```bash
NEXT_PUBLIC_API_BASE=http://localhost:5000
```

Clarinet/Contracts:

- Ensure Clarinet is installed and available on PATH.
- Network settings are under `settings/` and contract(s) under `contracts/`.

## Running Services Concurrently

Use two terminals:

- Terminal 1 (backend):

```bash
cd backend
npm run dev
```

- Terminal 2 (frontend):

```bash
cd Ceredence-WEB
npm run dev
```

Contracts can be checked/tested independently:

```bash
npm run check
npm test
```

(from the repository root where Clarinet is configured)

## Testing

- Contracts: `npm test` (Clarinet) at repo root; `npm run test:verbose` for verbose output
- Backend: `cd backend && npm test` (Jest + Supertest)
- Frontend: add tests as needed; run `npm run lint` and `npm run build` to verify

## Formatting & Linting

- Contracts: `npm run format` and `npm run lint`
- Frontend: `cd Ceredence-WEB && npm run lint`
- Keep code readable: descriptive names, early returns, minimal nesting

## Contributing

1. Create a feature branch from `main`.
2. Commit with clear messages.
3. Open a pull request and request review.

## License

Specify the project license here (e.g., MIT). If not yet licensed, add a `LICENSE` file at the repo root.
