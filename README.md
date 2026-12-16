# ☁️ CloudCart — Production-Oriented AWS DevOps Platform

> End-to-end cloud-native e-commerce deployment demonstrating Infrastructure as Code, containerization, Kubernetes, CI/CD, GitOps, private networking, managed databases, keyless AWS authentication, security controls, reproducible infrastructure, and production-oriented deployment practices.

---

## 📌 Project Overview

**CloudCart** is an advanced Cloud & DevOps engineering portfolio project built around the open-source [e-kart] application.

The original application provides the frontend and backend business logic.

The primary objective of this repository is to design and implement the **platform around the application** using modern DevOps and cloud engineering practices.

The project demonstrates the complete lifecycle:

```text
Developer
   │
   ▼
GitHub
   │
   ▼
Continuous Integration
   │
   ▼
Docker Images
   │
   ▼
Amazon ECR
   │
   ▼
GitOps Repository State
   │
   ▼
Argo CD
   │
   ▼
Amazon EKS
   │
   ▼
FastAPI + React
   │
   ▼
Amazon RDS PostgreSQL
```

The platform is designed around principles commonly used in production environments:

- Infrastructure as Code
- immutable container builds
- Kubernetes orchestration
- GitOps-based delivery
- keyless CI authentication
- private cloud networking
- least-privilege access
- managed database services
- health checks
- resource management
- automated database migrations
- environment reproducibility
- version-controlled infrastructure
- controlled application rollouts
- cost-aware cloud architecture

---

# 🏗️ High-Level Architecture

```text
                                  ┌──────────────────────┐
                                  │      Developer       │
                                  │   VS Code / Git CLI  │
                                  └──────────┬───────────┘
                                             │
                                             │ git push
                                             ▼
                                  ┌──────────────────────┐
                                  │        GitHub        │
                                  │ Source + IaC + K8s   │
                                  └──────────┬───────────┘
                                             │
                                             ▼
                               ┌────────────────────────────┐
                               │      GitHub Actions        │
                               │                            │
                               │  • CI validation           │
                               │  • Docker Buildx           │
                               │  • linux/amd64 builds      │
                               │  • AWS OIDC authentication │
                               │  • ECR image publishing    │
                               └─────────────┬──────────────┘
                                             │
                                             ▼
                                  ┌──────────────────────┐
                                  │      Amazon ECR      │
                                  │ Private Registries   │
                                  └──────────┬───────────┘
                                             │
                                  versioned container image
                                             │
                                             ▼
                                  ┌──────────────────────┐
                                  │   Git Kubernetes     │
                                  │      Manifests       │
                                  └──────────┬───────────┘
                                             │
                                             ▼
                                  ┌──────────────────────┐
                                  │       Argo CD        │
                                  │      GitOps CD       │
                                  └──────────┬───────────┘
                                             │
                                             ▼

┌──────────────────────────────────── AWS ─────────────────────────────────────┐
│                                                                             │
│                          ┌────────────────────┐                              │
│                          │        VPC         │                              │
│                          │    10.0.0.0/16     │                              │
│                          └─────────┬──────────┘                              │
│                                    │                                         │
│              ┌─────────────────────┴─────────────────────┐                   │
│              │                                           │                   │
│              ▼                                           ▼                   │
│     ┌─────────────────┐                        ┌─────────────────┐            │
│     │ Public Subnets  │                        │ Private Subnets │            │
│     │   Multi-AZ      │                        │    Multi-AZ     │            │
│     └────────┬────────┘                        └────────┬────────┘            │
│              │                                          │                    │
│        ┌─────┴──────┐                                   │                    │
│        │ NAT Gateway│                                   ▼                    │
│        │     +      │                       ┌────────────────────────┐        │
│        │    IGW     │                       │       Amazon EKS       │        │
│        └────────────┘                       │                        │        │
│                                             │ ┌──────────────────┐   │        │
│                                             │ │ React + Nginx    │   │        │
│                                             │ │ Frontend Pods    │   │        │
│                                             │ └────────┬─────────┘   │        │
│                                             │          │             │        │
│                                             │          ▼             │        │
│                                             │ ┌──────────────────┐   │        │
│                                             │ │ FastAPI Backend  │   │        │
│                                             │ │      Pods        │   │        │
│                                             │ └────────┬─────────┘   │        │
│                                             └──────────┼─────────────┘        │
│                                                        │                      │
│                                                        │ TCP 5432             │
│                                                        ▼                      │
│                                             ┌──────────────────────┐          │
│                                             │    Amazon RDS        │          │
│                                             │ PostgreSQL 16        │          │
│                                             │ Private + Encrypted  │          │
│                                             └──────────────────────┘          │
│                                                                             │
│     AWS Private Connectivity                                                │
│                                                                             │
│     ┌──────────────┐ ┌──────────────┐ ┌────────────┐ ┌─────────────┐        │
│     │ ECR API VPCE │ │ ECR DKR VPCE │ │ EC2 VPCE   │ │ STS VPCE    │        │
│     └──────────────┘ └──────────────┘ └────────────┘ └─────────────┘        │
│                                                                             │
│                         ┌───────────────────┐                                 │
│                         │ S3 Gateway VPCE   │                                 │
│                         └───────────────────┘                                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

# 🧰 Technology Stack

## Application Layer

| Technology | Purpose |
|---|---|
| React 18 | Frontend application |
| Vite | Frontend build tooling |
| Axios | API communication |
| Nginx | Production frontend server and reverse proxy |
| FastAPI | Backend REST API |
| Uvicorn | ASGI server |
| SQLAlchemy | ORM |
| Alembic | Database migrations |
| PostgreSQL 16 | Relational database |
| JWT | Authentication |
| bcrypt | Password hashing |

---

## Cloud & DevOps

| Technology | Purpose |
|---|---|
| AWS | Cloud platform |
| Amazon EKS | Managed Kubernetes |
| Amazon ECR | Private container registry |
| Amazon RDS | Managed PostgreSQL |
| AWS VPC | Network isolation |
| AWS PrivateLink | Private AWS service communication |
| IAM | AWS access control |
| AWS STS | Temporary credentials |
| Terraform | Infrastructure as Code |
| Docker | Containerization |
| Docker Compose | Local environment |
| Kubernetes | Container orchestration |
| Kustomize | Kubernetes manifest management |
| GitHub Actions | Continuous Integration |
| GitHub OIDC | Keyless AWS authentication |
| Argo CD | GitOps Continuous Delivery |
| Nginx | Reverse proxy |
| Git | Version control |

---

# 📁 Repository Structure

```text
Cloud-Project/
│
├── app/
│   │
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
│   │
│   ├── modules/
│   │   ├── vpc/
│   │   ├── vpc-endpoints/
│   │   ├── ecr/
│   │   ├── iam/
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
│
├── .gitignore
└── README.md
```

---

# 🖥️ Local Development Environment

The application can be developed and tested locally without provisioning AWS infrastructure.

The local stack is managed through:

```text
app/compose.yaml
```

The upstream application source is based on:

```text
https://github.com/prabhu-sagar/e-kart
```

Initial upstream revision:

```text
fd0ef9b
```

---

## Local Services

| Service | Stack | Access |
|---|---|---|
| Frontend | React + Vite + Nginx | `http://127.0.0.1:5173` |
| Backend | FastAPI + Uvicorn | `http://127.0.0.1:8000` |
| Swagger | FastAPI OpenAPI | `http://127.0.0.1:8000/docs` |
| PostgreSQL | PostgreSQL 16 | `db:5432` |
| Health | FastAPI | `http://127.0.0.1:8000/health` |

---

# 🚀 Running Locally

Start the Docker runtime.

On macOS with Colima:

```bash
colima start
```

Move to the application directory:

```bash
cd app
```

Create local secrets if the environment file does not exist:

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

Start the complete environment:

```bash
docker compose up --build -d --wait
```

Verify containers:

```bash
docker compose ps
```

---

# 🗄️ Database Initialization

Database schema management uses **Alembic**.

Migrations execute before the API begins serving traffic.

For a fresh development database:

```bash
docker compose exec backend python -m app.seed
```

The seed process loads the demo product catalog.

Demo credentials are intended only for local and controlled test environments.

---

# 🔐 Local Secret Management

Sensitive local configuration is stored in:

```text
app/.env
```

This file is excluded from source control.

Sensitive values include:

```text
DATABASE_PASSWORD
SECRET_KEY
```

No production AWS credentials are committed to the repository.

---

# ⚙️ Application Configuration

Docker Compose configures:

```text
DATABASE_HOSTNAME=db
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_NAME=ecommerce_db
```

JWT configuration:

```text
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Development CORS configuration:

```text
CORS_ORIGINS=http://localhost:5173
```

---

# 🌐 Reverse Proxy Architecture

The frontend is built with:

```text
VITE_API_URL=/api
```

Browser requests therefore follow:

```text
Browser
   │
   │ /api/*
   ▼
Nginx
   │
   ▼
FastAPI Backend
```

Inside the Docker Compose network:

```text
backend:8000
```

is used as the internal backend destination.

This keeps internal application addressing out of frontend browser configuration.

---

# ❤️ Health Checks

The backend provides:

```http
GET /health
```

Expected response:

```json
{
  "status": "ok"
}
```

Health endpoints are also used by Kubernetes probes.

---

# ✅ Local End-to-End Validation

The complete local application path has been validated.

| Validation | Status |
|---|---:|
| PostgreSQL container | ✅ |
| FastAPI backend | ✅ |
| React frontend | ✅ |
| Alembic migration | ✅ |
| Health endpoint | ✅ |
| User registration | ✅ |
| User login | ✅ |
| JWT authentication | ✅ |
| Authenticated profile | ✅ |
| Nginx API proxy | ✅ |
| Product API | ✅ |
| PostgreSQL query path | ✅ |
| Catalog rendering | ✅ |

The seeded database returned:

```text
14 products
```

Browser-level validation was also performed against the storefront.

---

# 🐳 Container Strategy

The application uses separate containers for frontend and backend.

```text
Application
│
├── Frontend Image
│     └── React build + Nginx runtime
│
└── Backend Image
      └── FastAPI + Uvicorn
```

---

# 🏗️ Cross-Architecture Container Builds

Development is performed on Apple Silicon.

The EKS worker architecture is x86-64.

Therefore deployment images are explicitly built for:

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

This prevents architecture mismatch errors such as:

```text
exec format error
```

when ARM-built containers are deployed to x86 Kubernetes nodes.

---

# 📦 Amazon ECR

Separate private repositories are used for the application services:

```text
cloudcart-backend
cloudcart-frontend
```

Images are built and pushed through CI.

Deployment images use release or source-based tags.

Preferred production-style strategy:

```text
Git Commit SHA
      │
      ▼
Docker Image
      │
      ▼
Amazon ECR
      │
      ▼
Kubernetes Image Reference
```

Image digests can also be used when strict image immutability is required.

Example:

```text
<AWS_ACCOUNT_ID>.dkr.ecr.ap-south-1.amazonaws.com/cloudcart-backend@sha256:<DIGEST>
```

---

# 🏗️ Infrastructure as Code

All AWS infrastructure is managed through **Terraform**.

The infrastructure is divided into reusable modules:

```text
terraform/modules/
│
├── vpc/
├── vpc-endpoints/
├── ecr/
├── iam/
├── eks/
├── rds/
└── github-oidc/
```

Environment-specific configuration lives under:

```text
terraform/environments/dev/
```

---

# ♻️ Reproducible Infrastructure

One of the core design goals is making infrastructure disposable and reproducible.

Provision:

```bash
terraform init
terraform plan
terraform apply
```

Destroy:

```bash
terraform destroy
```

Recreate:

```bash
terraform apply
```

This means the cloud environment itself is treated as code instead of manually maintained infrastructure.

---

# 🌐 VPC Architecture

The environment uses a dedicated VPC:

```text
10.0.0.0/16
```

Network structure:

```text
VPC 10.0.0.0/16
│
├── Public Subnet
│     10.0.1.0/24
│     ap-south-1a
│
├── Public Subnet
│     10.0.2.0/24
│     ap-south-1b
│
├── Private Subnet
│     10.0.11.0/24
│     ap-south-1a
│
└── Private Subnet
      10.0.12.0/24
      ap-south-1b
```

This provides multi-AZ network foundations.

---

# 🔐 Public vs Private Networking

Public subnets contain internet-facing infrastructure components.

Private subnets host application compute and database resources.

Conceptually:

```text
Internet
   │
   ▼
Internet Gateway
   │
   ▼
Public Network Layer
   │
   ▼
NAT Gateway
   │
   ▼
Private Subnets
   │
   ├── EKS Worker
   │
   └── RDS
```

Private workloads therefore do not require direct public IPv4 exposure.

---

# 🌐 Controlled Outbound Connectivity

Private workloads use a NAT Gateway for controlled outbound internet access where required.

This is used for workloads such as:

```text
Argo CD → GitHub
Private Pods → Public package/registry endpoints
```

The development environment intentionally uses one NAT Gateway to reduce portfolio infrastructure cost.

A highly available production environment would normally consider one NAT Gateway per Availability Zone.

---

# 🔒 AWS PrivateLink & VPC Endpoints

Selected AWS services can be reached privately using VPC endpoints.

Configured interface endpoints include:

```text
Amazon ECR API
Amazon ECR Docker Registry
Amazon EC2 API
AWS STS
```

S3 uses:

```text
Gateway VPC Endpoint
```

Request flow:

```text
EKS Worker
    │
    │ HTTPS 443
    ▼
Private Endpoint ENI
    │
    ▼
AWS PrivateLink
    │
    ▼
AWS Service
```

This reduces dependency on public network paths for supported AWS service communication.

---

# ☸️ Amazon EKS

The application runs on Amazon Elastic Kubernetes Service.

EKS provides the managed Kubernetes control plane while application workloads run on managed worker nodes.

Application workloads include:

```text
Frontend Deployment
Backend Deployment

Frontend Service
Backend Service
```

The worker layer operates inside private subnets.

---

# ☸️ Kubernetes Deployment Model

Persistent application resources are stored in Git.

Conceptually:

```text
kubernetes/
│
├── backend/
│   ├── deployment.yaml
│   └── service.yaml
│
├── frontend/
│   ├── deployment.yaml
│   └── service.yaml
│
└── kustomization.yaml
```

---

# 🩺 Kubernetes Health Management

Application workloads use health probes.

Backend health path:

```text
/health
```

Kubernetes can use this information for:

```text
Liveness
Readiness
Rollout safety
Failure recovery
```

Readiness checks prevent traffic from being sent to containers before the application is ready.

---

# 📊 Kubernetes Resource Management

Application workloads define resource requests and limits.

Example:

```yaml
resources:
  requests:
    cpu: 100m
    memory: 128Mi

  limits:
    cpu: 300m
    memory: 384Mi
```

Benefits include:

- predictable scheduling
- reduced resource contention
- safer multi-workload clusters
- clearer capacity planning
- foundation for autoscaling

---

# 🔄 Rolling Deployment Strategy

Application Deployments can use Kubernetes rolling updates.

Example strategy:

```yaml
strategy:
  type: RollingUpdate

  rollingUpdate:
    maxUnavailable: 0
    maxSurge: 1
```

This allows a replacement pod to become available before an existing replica is removed.

---

# 🗄️ Amazon RDS PostgreSQL

Production-style AWS deployment uses **Amazon RDS PostgreSQL** instead of running PostgreSQL inside Kubernetes.

Architecture:

```text
Backend Pod
     │
     │ TCP 5432
     ▼
RDS Security Group
     │
     ▼
Amazon RDS PostgreSQL
```

Current development configuration uses:

```text
PostgreSQL 16
db.t4g.micro
20 GB gp3 storage
Encryption enabled
Private networking
Single-AZ
Automated backups
```

Single-AZ is intentionally used for the development environment to control AWS costs.

A business-critical production deployment could use Multi-AZ.

---

# 🔐 RDS Security

The database is configured as:

```text
publicly_accessible = false
```

PostgreSQL port:

```text
5432
```

is not exposed globally.

The security group permits database traffic only from the required EKS network/security path.

This avoids insecure rules such as:

```text
0.0.0.0/0 → TCP 5432
```

---

# 🔄 Database Migrations

Database schema evolution is managed with Alembic.

Deployment workflow:

```text
Application Release
      │
      ▼
Alembic Migration Job
      │
      ▼
Amazon RDS
      │
      ▼
Application Deployment
```

Migration and seed jobs are treated separately from long-running GitOps application resources.

This prevents Argo CD from continuously recreating one-time jobs.

---

# 🌱 Database Seeding

Demo data can be recreated after provisioning a new RDS instance.

Flow:

```text
New RDS
   │
   ▼
Alembic
   │
   ▼
Database Schema
   │
   ▼
Seed Job
   │
   ▼
Demo Catalog
```

This makes the development environment reproducible even after infrastructure destruction.

---

# 🔐 Kubernetes Configuration Management

Non-sensitive application configuration can be provided using Kubernetes ConfigMaps.

Sensitive configuration is separated into Kubernetes Secrets.

Example separation:

```text
ConfigMap
│
├── Database hostname
├── Database port
├── Database name
└── Application settings


Secret
│
├── Database username
├── Database password
└── JWT signing key
```

Sensitive values are not committed directly into Git.

---

# 🔁 Continuous Integration

GitHub Actions provides the CI layer.

Separate workflows are maintained for frontend and backend.

CI flow:

```text
Developer
   │
   │ git push
   ▼
GitHub
   │
   ▼
GitHub Actions
   │
   ├── Checkout
   ├── Validate
   ├── Docker Buildx
   ├── Build linux/amd64 image
   ├── Authenticate to AWS
   ├── Login to ECR
   └── Push container image
```

---

# 🎯 Path-Based CI Execution

Backend and frontend workflows use path-based triggers.

Example concept:

```text
app/backend/**  → Backend pipeline

app/frontend/** → Frontend pipeline
```

This prevents unrelated source changes from rebuilding every application component.

---

# 🔑 GitHub OIDC Authentication

GitHub Actions does not depend on permanent AWS access keys.

Instead, CI uses OpenID Connect.

Authentication path:

```text
GitHub Actions
      │
      │ OIDC identity token
      ▼
AWS STS
      │
      ▼
IAM Role
      │
      ▼
Temporary AWS Credentials
```

This avoids storing credentials such as:

```text
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
```

in GitHub.

Temporary credentials exist only for the CI job lifecycle.

---

# 🛡️ IAM Least Privilege

The GitHub Actions IAM role is scoped to the permissions required for CI responsibilities.

For example:

```text
Authenticate with ECR
Upload image layers
Publish container images
Read required ECR metadata
```

The CI role does not require Kubernetes cluster-admin privileges.

This creates separation between:

```text
CI responsibilities
        │
        ▼
Container image creation

CD responsibilities
        │
        ▼
Argo CD reconciliation
```

---

# 🔄 GitOps Continuous Delivery

Application delivery uses **Argo CD**.

Git is treated as the desired-state source of truth.

```text
Git Repository
      │
      ▼
Argo CD
      │
      ▼
Desired State Comparison
      │
      ▼
Amazon EKS
```

Argo CD monitors Kubernetes manifests stored in the repository.

---

# ♻️ Automated Reconciliation

Argo CD is configured around GitOps capabilities including:

```text
Automated synchronization
Pruning
Self-healing
```

Application state has successfully reached:

```text
Sync Status   → Synced
Health Status → Healthy
```

---

# 🧪 GitOps Validation

GitOps reconciliation was validated using a harmless Deployment metadata change.

Test flow:

```text
Git Change
    │
    ▼
git push
    │
    ▼
GitHub Repository
    │
    ▼
Argo CD detected revision
    │
    ▼
Cluster automatically reconciled
```

No manual Kubernetes deployment command was required for the change.

---

# 🧩 Kustomize

Kustomize defines the persistent application resources managed by GitOps.

One-time operational workloads are intentionally excluded.

Examples include:

```text
Alembic migration Jobs
Database seed Jobs
Temporary debugging pods
Temporary test deployments
```

This prevents GitOps from repeatedly recreating one-time execution workloads.

---

# 🚀 CI/CD Architecture

The platform separates **Continuous Integration** from **Continuous Delivery**.

```text
                   CI
                   │
                   ▼
           GitHub Actions
                   │
       ┌───────────┴───────────┐
       │                       │
       ▼                       ▼
Build Application        Build Container
                               │
                               ▼
                          Amazon ECR
                               │
                               ▼
                       Kubernetes Manifest
                               │
                               ▼
                              Git
                               │
                               │
                               ▼
                              CD
                               │
                               ▼
                            Argo CD
                               │
                               ▼
                          Amazon EKS
```

This is preferable to directly granting CI pipelines unrestricted Kubernetes administrative access.

---

# 🔐 Security Practices

The project implements multiple security-oriented practices.

### Source Control

```text
✅ .env ignored
✅ Terraform state ignored
✅ private keys ignored
✅ credentials excluded
✅ local secret files excluded
```

### AWS

```text
✅ GitHub OIDC
✅ temporary AWS credentials
✅ IAM role-based access
✅ restricted CI permissions
✅ private RDS
✅ private worker networking
✅ security-group-controlled traffic
✅ encrypted RDS storage
```

### Containers

```text
✅ dedicated frontend/backend images
✅ explicit target architecture
✅ private ECR repositories
✅ versioned images
✅ digest-compatible deployments
```

### Kubernetes

```text
✅ ConfigMap/Secret separation
✅ liveness/readiness capability
✅ resource requests
✅ resource limits
✅ GitOps reconciliation
✅ controlled rolling deployment strategy
```

---

# 🚫 Secrets Never Committed

Files such as the following must remain outside Git:

```text
.env
*.tfstate
*.tfstate.*
terraform.tfvars
*.pem
*.key
```

Example `.gitignore` concepts:

```gitignore
.env
.env.*
!.env.example

*.tfstate
*.tfstate.*
.terraform/

*.tfvars

*.pem
*.key

node_modules/
dist/
venv/
.venv/
```

---

# 💰 Cost-Aware Cloud Engineering

This is a portfolio/development environment running on a limited AWS budget.

Infrastructure decisions therefore balance:

```text
Production architecture concepts
              +
Cloud cost control
```

Examples:

- single development worker where practical
- development-sized RDS
- Single-AZ database
- one NAT Gateway
- controlled Kubernetes replicas
- selective private endpoints
- infrastructure teardown when unused
- Git-based environment recreation

---

# 🛑 Environment Teardown

When active development stops:

```bash
terraform destroy
```

can remove the AWS environment.

This prevents resources such as:

```text
EKS control plane
EC2 workers
NAT Gateway
RDS
VPC endpoints
EBS volumes
Elastic IPs
```

from continuing to consume unnecessary cloud budget.

---

# ♻️ Environment Restoration

The infrastructure can later be recreated from Terraform:

```bash
terraform init
terraform plan
terraform apply
```

After recreation:

```text
Terraform
    │
    ▼
AWS Infrastructure
    │
    ▼
EKS Access
    │
    ▼
Kubernetes Secrets / Config
    │
    ▼
Argo CD Bootstrap
    │
    ▼
GitOps Sync
    │
    ▼
Database Migration
    │
    ▼
Seed
    │
    ▼
Application Ready
```

The infrastructure is therefore **reproducible instead of manually dependent**.

---

# 🧪 Useful Validation Commands

## Docker

```bash
docker compose ps
```

```bash
docker compose logs backend
```

```bash
docker compose logs frontend
```

---

## Terraform

```bash
terraform fmt -check
```

```bash
terraform validate
```

```bash
terraform plan
```

---

## Kubernetes

```bash
kubectl get nodes
```

```bash
kubectl get pods -A
```

```bash
kubectl get deployments
```

```bash
kubectl get services
```

---

## Backend

```bash
curl http://localhost:8000/health
```

Expected:

```json
{
  "status": "ok"
}
```

---

## Argo CD

```bash
argocd app get cloudcart
```

Expected healthy state:

```text
Sync Status:   Synced
Health Status: Healthy
```

---

# 🧠 Architecture Decisions

## Why Kubernetes?

The project aims to demonstrate orchestration rather than simply running containers directly on EC2.

Kubernetes provides:

- declarative deployments
- service discovery
- health management
- self-healing
- rolling deployments
- scaling capabilities
- GitOps compatibility

---

## Why Amazon EKS?

EKS provides a managed Kubernetes control plane while allowing real AWS networking, IAM, compute, storage, and load-balancing integration.

---

## Why Amazon RDS Instead of PostgreSQL in Kubernetes?

Application containers should remain largely stateless.

Separating the database provides:

- independent database lifecycle
- managed backups
- managed upgrades
- encryption
- dedicated persistence
- independent scaling
- better operational separation

---

## Why Terraform?

Terraform makes infrastructure:

```text
Declarative
Version controlled
Reviewable
Repeatable
Reproducible
Disposable
```

The environment can therefore be rebuilt from code.

---

## Why Argo CD?

Argo CD enables the Kubernetes cluster to converge toward Git rather than allowing deployment state to depend on manual commands.

```text
Git = desired state

Cluster = actual state

Argo CD = reconciliation engine
```

---

## Why GitHub OIDC?

Long-lived AWS keys create secret-management and credential-rotation risk.

OIDC provides temporary credentials based on workload identity.

---

## Why Private Subnets?

Worker nodes and databases generally do not need unrestricted direct exposure to the public internet.

Private networking reduces unnecessary attack surface.

---

## Why VPC Endpoints?

VPC endpoints allow supported AWS service communication to remain on private AWS networking paths.

---

## Why Build linux/amd64 Explicitly?

Local Apple Silicon systems build ARM images by default in some workflows.

EKS x86 worker nodes require compatible x86 container images.

Explicit Buildx architecture selection makes deployment builds deterministic.

---

# 📈 Current Project Status

| Capability | Status |
|---|---|
| Full local Docker environment | ✅ Complete |
| React frontend container | ✅ Complete |
| FastAPI backend container | ✅ Complete |
| PostgreSQL container | ✅ Complete |
| Alembic migrations | ✅ Complete |
| End-to-end local validation | ✅ Complete |
| Terraform modularization | ✅ Complete |
| AWS VPC | ✅ Complete |
| Multi-AZ subnets | ✅ Complete |
| Private subnets | ✅ Complete |
| NAT Gateway | ✅ Complete |
| VPC Endpoints | ✅ Complete |
| IAM roles | ✅ Complete |
| Amazon ECR | ✅ Complete |
| Amazon EKS | ✅ Complete |
| Private EKS worker | ✅ Complete |
| Amazon RDS PostgreSQL | ✅ Complete |
| RDS network isolation | ✅ Complete |
| Kubernetes frontend | ✅ Complete |
| Kubernetes backend | ✅ Complete |
| Backend → RDS connectivity | ✅ Complete |
| Database migration Job | ✅ Complete |
| Database seed Job | ✅ Complete |
| GitHub Actions CI | ✅ Complete |
| AWS OIDC | ✅ Complete |
| ECR automated publishing | ✅ Complete |
| Argo CD | ✅ Complete |
| GitOps application adoption | ✅ Complete |
| Automatic Git → EKS sync | ✅ Validated |
| CI → GitOps image promotion | 🚧 In Progress |
| AWS ALB Ingress | ⏳ Planned |
| HTTPS / TLS | ⏳ Planned |
| Prometheus | ⏳ Planned |
| Grafana | ⏳ Planned |
| Horizontal Pod Autoscaler | ⏳ Planned |
| Trivy security scanning | ⏳ Planned |
| Advanced rollout demonstration | ⏳ Planned |

---

# 🚧 Production Enhancement Roadmap

The existing platform already implements the core infrastructure, CI, Kubernetes, database, security,
