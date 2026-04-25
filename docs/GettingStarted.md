# Getting Started — DLMS DocumentDB Sample

## Overview

This guide walks through setting up the Team Outing Planner sample application backed by Amazon DocumentDB + OpenSearch. For local development, Docker Compose provides MongoDB (DocumentDB wire-compatible), OpenSearch, and LocalStack (S3).

## Step 1: Infrastructure (Local)

```bash
docker compose up -d
```

Services started:
| Service | Port | Purpose |
|---|---|---|
| MongoDB 7 | 27017 | DocumentDB local substitute |
| OpenSearch 2.13 | 9200 | Search layer |
| OpenSearch Dashboards | 5601 | Search UI (optional) |
| LocalStack | 4566 | S3 local substitute |

Wait until all containers are healthy:
```bash
docker compose ps
```

## Step 2: Environment

```bash
cp .env.example .env
```

The defaults in `.env.example` are pre-configured for the local Docker Compose stack. For AWS, replace `DOCDB_URI` with your DocumentDB cluster endpoint URI.

## Step 3: Build and Run

```bash
cd code
npm install
npm run server          # starts on http://localhost:3000
```

In a second terminal:
```bash
cd code
npm run client          # starts on http://localhost:3001
```

## Step 4: Use the App

1. Open `http://localhost:3001`
2. Log in (Basic Auth prompt or `/login` page): `alice` / `alice123`
3. Click **+ New Outing** to create a proposal
4. Log in as `carol` to submit it; log in as `bob` to approve

## Step 5: Try Full-Text Search

The search bar at the top calls `/api/docs/teamOutings/search?q=<term>`. This requires OpenSearch to be running (it is, via Docker Compose).

```bash
curl -u alice:alice123 \
  "http://localhost:3000/api/docs/teamOutings/search?q=beach&fuzzy=true"
```

## Step 6: AWS Deployment

1. Build the server Docker image and push to ECR
2. Run `terraform apply` in `../dlms-server-docdb/infra/terraform/`
3. Store secrets in AWS Secrets Manager under `/dlms/`
4. Update `DOCDB_URI` in ECS task environment to point to DocumentDB cluster

See `dlms-server-docdb/infra/terraform/main.tf` for the full infrastructure definition.

## DocumentDB TLS Setup

In production, DocumentDB requires TLS. The server image must include the AWS global CA bundle:

```dockerfile
FROM node:20-alpine
# Download DocumentDB global CA bundle
RUN apk add --no-cache curl && \
    curl -o /app/certs/global-bundle.pem \
    https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
```

Set in ECS task environment:
```
DOCDB_TLS_ENABLED=true
DOCDB_TLS_CA_FILE=/app/certs/global-bundle.pem
```

## Backup and Restore

From `dlms-server-docdb/backup/`:

```bash
# Export DocumentDB → S3
npm run backup -- --label before-upgrade

# List available backups
npm run list

# Restore from S3 + reindex OpenSearch
npm run restore -- dlms-backups/manual/before-upgrade/2026-04-24T...json.gz
```
