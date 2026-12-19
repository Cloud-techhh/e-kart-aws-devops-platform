# ☁️ CloudCart — Production-Oriented AWS DevOps Platform

> A production-style cloud-native deployment of a full-stack e-commerce application using AWS, Terraform, Docker, Kubernetes, GitHub Actions, OIDC, Amazon EKS, Amazon ECR, Amazon RDS, Argo CD, GitOps, and private VPC networking.

---

## Overview

CloudCart is an advanced Cloud & DevOps portfolio project built around the open-source [e-kart](https://github.com/prabhu-sagar/e-kart) application.

The focus of this repository is not only application deployment, but the complete engineering platform around it:

- Infrastructure as Code
- private cloud networking
- managed Kubernetes
- containerized workloads
- managed database services
- CI automation
- keyless AWS authentication
- GitOps continuous delivery
- health checks
- resource management
- database migrations
- secure configuration handling
- reproducible infrastructure
- cost-aware AWS operations

The platform follows a layered architecture in which application code, CI, infrastructure, Kubernetes state, and database lifecycle are independently managed.

---

# Hosting architecture

The frontend is moving to AWS Amplify Hosting. GitHub Actions validates the frontend build. Amplify owns deployment once the GitHub App is connected.

- Frontend — GitHub main → Amplify Hosting → React 18 / Vite → default HTTPS domain `https://main.<app-id>.amplifyapp.com`.
- Backend — Internet → HTTP Application Load Balancer → Kubernetes Ingress → FastAPI on EKS → private RDS PostgreSQL.

Select the monorepo root `app/frontend` in Amplify. Set `AMPLIFY_MONOREPO_APP_ROOT` to the same path and enable automatic builds on main. The root `amplify.yml` runs `npm ci` and `npm run build` and publishes `dist`. Add this 200 rewrite in Amplify Hosting for BrowserRouter deep links, preserving static files.

```json
[
  {
    "source": "</^[^.]+$|\\.(?!(css|gif|ico|jpg|jpeg|js|png|txt|svg|woff|woff2|ttf|map|json|webp|avif|webmanifest)$)([^.]+$)/>",
    "target": "/index.html",
    "status": "200"
  }
]
```

Set the public build variable `VITE_API_URL` to the API base ending in `/api`. The current HTTP ALB URL is for build validation only. Browsers block HTTP API requests from HTTPS pages as mixed content. Before sign-in or checkout, provide an HTTPS API, allow the exact Amplify origin in backend CORS and rebuild. CORS alone cannot fix mixed content.

Kustomize manages only the backend. Frontend manifests, container configuration and ECR repository remain for rollback. Argo CD restoration is pending.

## Previous infrastructure design (historical reference)

```mermaid
flowchart TB

    %% =========================================================
    %% Developer / Source Control
    %% =========================================================

    DEV["Developer<br/>VS Code / Git"]

    REPO["GitHub Repository<br/><br/>Application Code<br/>Terraform IaC<br/>Kubernetes Manifests<br/>GitHub Actions"]

    DEV -->|"git push"| REPO


    %% =========================================================
    %% CI
    %% =========================================================

    subgraph CI["Continuous Integration"]
        direction LR

        CHECK["Application Validation"]
        BUILDX["Docker Buildx<br/>linux/amd64"]
        OIDC["GitHub OIDC<br/>AWS STS"]
        PUSH["Push Versioned Image"]

        CHECK --> BUILDX
        BUILDX --> OIDC
        OIDC --> PUSH
    end

    REPO --> CHECK


    %% =========================================================
    %% Registry
    %% =========================================================

    ECR["Amazon ECR<br/><br/>cloudcart-backend<br/>cloudcart-frontend"]

    PUSH --> ECR


    %% =========================================================
    %% GitOps
    %% =========================================================

    MANIFESTS["Kubernetes Desired State<br/>Git Repository"]

    ARGO["Argo CD<br/>GitOps Controller"]

    REPO --> MANIFESTS
    MANIFESTS -->|"Watch / Reconcile"| ARGO


    %% =========================================================
    %% Terraform
    %% =========================================================

    TF["Terraform<br/>Infrastructure as Code"]

    REPO --> TF


    %% =========================================================
    %% AWS
    %% =========================================================

    subgraph AWS["AWS Region — ap-south-1"]

        direction TB

        %% =====================================================
        %% VPC
        %% =====================================================

        subgraph VPC["CloudCart VPC — 10.0.0.0/16"]

            direction TB

            %% -------------------------------------------------
            %% Public Layer
            %% -------------------------------------------------

            subgraph PUBLIC["Public Network Layer"]

                direction LR

                IGW["Internet Gateway"]

                PUBA["Public Subnet<br/>10.0.1.0/24<br/>ap-south-1a"]

                PUBB["Public Subnet<br/>10.0.2.0/24<br/>ap-south-1b"]

                NAT["NAT Gateway<br/>Elastic IP"]

                IGW --> PUBA
                IGW --> PUBB

                PUBA --> NAT
            end


            %% -------------------------------------------------
            %% Private Layer
            %% -------------------------------------------------

            subgraph PRIVATE["Private Application & Data Layer"]

                direction TB

                PRA["Private Subnet<br/>10.0.11.0/24<br/>ap-south-1a"]

                PRB["Private Subnet<br/>10.0.12.0/24<br/>ap-south-1b"]


                %% =============================================
                %% EKS
                %% =============================================

                subgraph EKS["Amazon EKS — cloudcart-dev-eks"]

                    direction TB

                    NODE["Managed Node Group<br/>Private Worker Node"]

                    subgraph APP["Kubernetes Application Workloads"]

                        direction LR

                        FRONTEND["Frontend Deployment<br/><br/>React 18<br/>Nginx"]

                        FSVC["Frontend Service<br/>ClusterIP"]

                        BSVC["Backend Service<br/>ClusterIP"]

                        BACKEND["Backend Deployment<br/><br/>FastAPI<br/>Uvicorn"]

                    end

                    subgraph CONFIG["Application Configuration"]

                        direction LR

                        CM["ConfigMap<br/><br/>DB Host<br/>DB Port<br/>DB Name<br/>Application Settings"]

                        SEC["Kubernetes Secret<br/><br/>DB Username<br/>DB Password<br/>JWT Secret"]

                    end

                    subgraph OPS["Operational Kubernetes Jobs"]

                        direction LR

                        MIG["Alembic<br/>Migration Job"]

                        SEED["Database<br/>Seed Job"]

                    end

                    NODE --> FRONTEND
                    NODE --> BACKEND

                    FRONTEND --> FSVC
                    FSVC -->|"/api"| BSVC
                    BSVC --> BACKEND

                    CM --> BACKEND
                    SEC --> BACKEND
                end


                %% =============================================
                %% RDS
                %% =============================================

                RDS["Amazon RDS PostgreSQL 16<br/><br/>Private<br/>Encrypted Storage<br/>Security Group Restricted"]

                BACKEND -->|"TCP 5432"| RDS
                MIG -->|"Schema Migration"| RDS
                SEED -->|"Demo Data"| RDS

            end


            %% -------------------------------------------------
            %% AWS Private Service Connectivity
            %% -------------------------------------------------

            subgraph ENDPOINTS["AWS Private Service Connectivity"]

                direction LR

                ECRAPI["ECR API<br/>Interface Endpoint"]

                ECRDKR["ECR DKR<br/>Interface Endpoint"]

                EC2EP["EC2<br/>Interface Endpoint"]

                STSEP["STS<br/>Interface Endpoint"]

                S3EP["S3<br/>Gateway Endpoint"]

            end

            NODE --> ECRAPI
            NODE --> ECRDKR
            NODE --> EC2EP
            NODE --> STSEP
            NODE --> S3EP


            %% -------------------------------------------------
            %% Controlled outbound traffic
            %% -------------------------------------------------

            PRA -->|"Outbound Internet"| NAT
            PRB -->|"Outbound Internet"| NAT
        end
    end


    %% =========================================================
    %% External Relationships
    %% =========================================================

    INTERNET["Internet"]

    INTERNET --> IGW

    TF -->|"Provision / Modify / Destroy"| AWS

    ECR -->|"Pull Versioned Images"| NODE

    ARGO -->|"Reconcile Kubernetes State"| EKS
```

---

# Planned backend delivery flow

The platform separates continuous integration from continuous delivery.

```text
Developer
   │
   │ git push
   ▼
GitHub Repository
   │
   ▼
GitHub Actions
   │
   ├── Validate Application
   ├── Build Docker Image
   ├── Build linux/amd64 Artifact
   ├── Authenticate to AWS with OIDC
   └── Push Image to Amazon ECR
   │
   ▼
Amazon ECR
   │
   ▼
Kubernetes Manifest
   │
   ▼
Git Repository
   │
   ▼
Argo CD
   │
   ▼
Amazon EKS
   │
   └── Backend Deployment
          │
          ▼
     Amazon RDS
```

This provides clear responsibility boundaries:

| Layer | Responsibility |
|---|---|
| GitHub | Source of truth |
| GitHub Actions | CI |
| Amazon ECR | Container registry |
| Argo CD | CD / GitOps reconciliation |
| Amazon EKS | Runtime |
| Amazon RDS | Persistent database |
| Terraform | Infrastructure lifecycle |

---

# Technology Stack

## Application

| Technology | Usage |
|---|---|
| React 18 | Frontend |
| Vite | Frontend build tooling |
| Axios | HTTP client |
| Nginx | Static frontend serving and reverse proxy |
| FastAPI | Backend REST API |
| Uvicorn | ASGI runtime |
| SQLAlchemy | ORM |
| Alembic | Database migrations |
| PostgreSQL 16 | Relational database |
| JWT | Authentication |
| bcrypt | Password hashing |

## Cloud & DevOps

| Technology | Usage |
|---|---|
| AWS | Cloud infrastructure |
| Amazon EKS | Managed Kubernetes |
| Amazon ECR | Private container registry |
| Amazon RDS | Managed PostgreSQL |
| AWS VPC | Network isolation |
| AWS PrivateLink | Private AWS API connectivity |
| AWS IAM | Authorization |
| AWS STS | Temporary credentials |
| Terraform | Infrastructure as Code |
| Docker | Containerization |
| Docker Compose | Local development |
| Docker Buildx | Cross-platform builds |
| Kubernetes | Workload orchestration |
| GitHub Actions | CI |
| GitHub OIDC | Keyless AWS authentication |
| Argo CD | GitOps CD |
| Kustomize | Kubernetes manifest management |
| Git | Version control |

---

# Repository Structure

```text
Cloud-Project/
│
├── app/
│   ├── backend/
│   │   ├── app/
│   │   ├── alembic/
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   │
│   ├── frontend/
│   │   ├── src/
│   │   ├── Dockerfile
│   │   └── nginx.conf
│   │
│   ├── compose.yaml
│   └── .env
│
├── terraform/
│   ├── modules/
│   │   ├── vpc/
│   │   ├── vpc-endpoints/
│   │   ├── iam/
│   │   ├── ecr/
│   │   ├── eks/
│   │   ├── rds/
│   │   └── github-oidc/
│   │
│   └── environments/
│       └── dev/
│
├── kubernetes/
│   ├── backend/
│   ├── frontend/
│   ├── argocd/
│   └── kustomization.yaml
│
├── .github/
│   └── workflows/
│       ├── backend-ci.yml
│       └── frontend-ci.yml
│
├── docs/
├── .gitignore
└── README.md
```

---

# Local Development

The application can run completely locally without AWS.

Local orchestration uses:

```text
app/compose.yaml
```

The application source originated from:

```text
https://github.com/prabhu-sagar/e-kart
```

Initial upstream revision:

```text
fd0ef9b
```

---

## Local Services

| Service | Technology | Address |
|---|---|---|
| Frontend | React + Vite + Nginx | `http://127.0.0.1:5173` |
| Backend | FastAPI | `http://127.0.0.1:8000` |
| Swagger | OpenAPI | `http://127.0.0.1:8000/docs` |
| Health | FastAPI | `http://127.0.0.1:8000/health` |
| PostgreSQL | PostgreSQL 16 | `db:5432` |

---

# Start Locally

Start the local Docker runtime:

```bash
colima start
```

Move into the application directory:

```bash
cd app
```

Generate local development secrets if required:

```bash
if [ ! -f .env ]; then
  (
    umask 077

    printf 'DATABASE_PASSWORD=%s\nSECRET_KEY=%s\n' \
      "$(openssl rand -hex 24)" \
      "$(openssl rand -hex 32)" > .env
  )
fi
```

Start all services:

```bash
docker compose up --build -d --wait
```

Verify:

```bash
docker compose ps
```

---

# Database Initialization

Alembic is used for schema migrations.

On a fresh database:

```bash
docker compose exec backend python -m app.seed
```

This loads the demo product catalog.

---

# Local Configuration

Sensitive local values remain in:

```text
app/.env
```

Examples:

```text
DATABASE_PASSWORD
SECRET_KEY
```

The environment file is excluded from Git.

---

# Application Configuration

Local database configuration:

```text
DATABASE_HOSTNAME=db
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_NAME=ecommerce_db
```

Authentication:

```text
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Frontend:

```text
VITE_API_URL=/api
```

Nginx proxies:

```text
/api/*
```

to:

```text
backend:8000
```

---

# Health Checks

Backend endpoint:

```http
GET /health
```

Response:

```json
{
  "status": "ok"
}
```

This endpoint is suitable for container and Kubernetes health validation.

---

# Local Validation

The local environment was validated end-to-end.

| Check | Status |
|---|---|
| PostgreSQL startup | ✅ |
| Backend startup | ✅ |
| Frontend startup | ✅ |
| Alembic migration | ✅ |
| Health endpoint | ✅ |
| Registration | ✅ |
| Login | ✅ |
| JWT authentication | ✅ |
| Profile retrieval | ✅ |
| Product retrieval | ✅ |
| Nginx API proxy | ✅ |
| Browser rendering | ✅ |

The seeded database returned:

```text
14 products
```

---

# Containerization

The frontend and backend use independent container images.

```text
Frontend
   │
   ├── React Build
   └── Nginx Runtime

Backend
   │
   ├── FastAPI
   ├── Uvicorn
   └── SQLAlchemy
```

---

# Cross-Platform Build Strategy

Development is performed on Apple Silicon.

The EKS worker architecture is x86-64.

Deployment images are therefore built explicitly for:

```text
linux/amd64
```

Example:

```bash
docker buildx build \
  --platform linux/amd64 \
  -t cloudcart-backend:v1 \
  app/backend
```

This prevents ARM/x86 runtime compatibility issues.

---

# Amazon ECR

Private repositories:

```text
cloudcart-backend
cloudcart-frontend
```
