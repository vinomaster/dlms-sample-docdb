# dlms-sample-docdb

**Team Outing Planner — DLMS DocumentDB Sample Application**

A working tutorial application that demonstrates how to build a Document Lifecycle Management application on top of [`dlms-server-docdb`](https://github.com/vinomaster/dlms-server-docdb). This is the DocumentDB equivalent of [`dlms-sample-pg`](https://github.com/vinomaster/dlms-sample-pg).

---

## What It Demonstrates

- Defining a DLMS document type (`teamOutings`) with a multi-state lifecycle
- Role-based access control (Employee → submits, Manager → approves/rejects)
- Full-text search via OpenSearch (`/api/docs/teamOutings/search`)
- File attachments stored in S3
- React front-end consuming the DLMS REST API

## State Machine

```
                  ┌─────────┐
      (create) ──▶│  draft  │──────────────────────────────┐
                  └────┬────┘                              │
                       │ submit                            │
                       ▼                                   │
                  ┌─────────────┐                          │
                  │  submitted  │◀──── return to draft ────┤
                  └──┬──────┬───┘                          │
              approve│      │reject                        │ cancel
                     │      │                              │
                     ▼      ▼                              ▼
              ┌──────────┐ ┌──────────┐           ┌────────────┐
              │ approved │ │ rejected │           │ cancelled  │
              └────┬─────┘ └────┬─────┘           └────────────┘
          complete │             │ return to draft
                   ▼             ▼
             ┌───────────┐  ┌─────────┐
             │ completed │  │  draft  │
             └───────────┘  └─────────┘
```

## Prerequisites

- Node.js 20+
- Docker + Docker Compose
- `dlms-server-docdb` built and packed (see setup script)

## Quick Start

```bash
# 1. Run the one-time setup script (from the dlms-docdb-repos package)
./create-repos.sh

# 2. Start infrastructure
cd dlms-sample-docdb
docker compose up -d          # starts MongoDB, OpenSearch, LocalStack

# 3. Configure
cp .env.example .env          # defaults work for local docker compose

# 4. Install and run
cd code
npm install
npm run server                # API on http://localhost:3000
# In a second terminal:
npm run client                # React UI on http://localhost:3001
```

Open `http://localhost:3001` to use the Team Outing Planner.

Log in with any sample user:

| Username | Password | Role |
|---|---|---|
| `alice` | `alice123` | Admin + Manager |
| `bob` | `bob123` | Manager |
| `carol` | `carol123` | Employee |
| `dave` | `dave123` | Employee |

## Project Structure

```
dlms-sample-docdb/
├── code/
│   ├── src/
│   │   ├── server/
│   │   │   ├── appMgr.ts           ← Document type + state machine definition
│   │   │   ├── server.ts           ← Entry point
│   │   │   └── userProfileService.ts ← Sample user store (replace for prod)
│   │   └── client/                 ← React front-end
│   │       ├── src/App.tsx
│   │       └── public/index.html
│   ├── package.json
│   └── tsconfig.server.json
├── docker-compose.yml
├── .env.example
└── docs/
    └── GettingStarted.md
```

## Key Files

**`code/src/server/appMgr.ts`** — the heart of the tutorial. This file shows how to:
- Define a `DocType` with named states
- Write ACL callbacks (`StateCallbackContext`) to control who can read, write, and transition
- Register the type with `DocMgr` and configure the DocumentDB connection

**`code/src/server/userProfileService.ts`** — shows how to implement `UserProfileService` to connect DLMS auth to your identity store (LDAP, Okta, Cognito, etc.).

## Relation to Other DLMS Sample Repos

| Repo | Server | Notes |
|---|---|---|
| [`dlms-sample`](https://github.com/discoverfinancial/dlms-sample) | `dlms-server` (MongoDB) | Original |
| [`dlms-sample-pg`](https://github.com/vinomaster/dlms-sample-pg) | `dlms-server-pg` (PostgreSQL) | PG edition |
| **`dlms-sample-docdb`** *(this repo)* | `dlms-server-docdb` (DocumentDB) | DocumentDB edition |

All three implement the same Team Outing Planner with the same UX. Only the server dependency and environment variables differ.

---

## License

MIT — Copyright (c) 2025 Discover Financial Services
