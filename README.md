# CloudCart · GitOps on Amazon EKS

A production-oriented e-commerce deployment where GitHub Actions publishes scanned images, Argo CD rolls them out, and Kubernetes scales FastAPI with demand.

![AWS](https://img.shields.io/badge/AWS-232F3E?style=flat)
![Terraform](https://img.shields.io/badge/Terraform-623CE4?logo=terraform&logoColor=white)
![Kubernetes](https://img.shields.io/badge/Kubernetes-326CE5?logo=kubernetes&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-1769AA?logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-24292F?logo=githubactions&logoColor=white)
![Argo CD](https://img.shields.io/badge/Argo_CD-B84326?logo=argo&logoColor=white)
![Trivy](https://img.shields.io/badge/Trivy-006B81?logo=trivy&logoColor=white)
![Prometheus](https://img.shields.io/badge/Prometheus-BB3721?logo=prometheus&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-8A4800?logo=grafana&logoColor=white)

[Architecture](#runtime-architecture) · [Release pipeline](#backend-cicd-and-gitops) · [Run locally](#local-development) · [Operations guide](docs/end-to-end-architecture.md)

## Project highlights

| Verified result | What was tested |
| --- | --- |
| **16,095 requests · 100% HTTP 200** | 90 seconds of internal health checks |
| **1 → 2 → 1 Ready pods** | CPU-based scale-up and automatic recovery |
| **0 HIGH / 0 CRITICAL** | Published AMD64 image, including unfixed Trivy findings |
| **38% smaller image** | 81.7 MB → 50.9 MB |
| **14 products** | Browser catalog, registration, login and authenticated profile |

These results come from the development environment on 20 December 2026. [Image review](docs/backend-image-review.md) · [Load-test scope](#load-test-results) · [Verified CI run](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/actions/runs/50533665095)

**Two independent delivery paths.** Amplify builds the React storefront from Git. For FastAPI, GitHub Actions uses OIDC to publish an immutable commit image to ECR. Trivy checks it before a bot updates the Kubernetes manifest. Argo CD deploys the change without giving CI cluster credentials.

## Runtime architecture

```mermaid
flowchart TD
    B["Browser"] -->|HTTPS| A["Amplify · React"]
    B -->|HTTPS| G["API Gateway"]
    G -->|HTTP| L["Public ALB"]
    I["EKS Ingress"] -.->|Controller| L
    I -.-> S["ClusterIP Service"]
    S -.->|Selects| P["FastAPI on EKS"]
    L -->|Pod IPs| P
    P -->|SQL| R[("Private RDS")]
```

Solid arrows show traffic. Dotted arrows show Kubernetes configuration. The Ingress references the Service, and the AWS Load Balancer Controller registers pod IPs with the ALB. The browser calls API Gateway directly after loading the storefront.

> [!IMPORTANT]
> HTTPS ends at API Gateway. The internet-facing ALB accepts HTTP and can be reached directly. Use disposable demo data until origin access is restricted and the gateway-to-ALB connection is encrypted.

### Request flow

A catalog request checks the database path. The separate `/health` route checks API liveness without querying PostgreSQL.

```mermaid
flowchart TD
    A["Browser · HTTPS GET"] --> B["API Gateway"]
    B -->|HTTP proxy| C["ALB · /api/products/?limit=50"]
    C -->|Port 8000| D["FastAPI · SQLAlchemy"]
    D -->|Query| E[("PostgreSQL")]
    E -->|14 rows| F["FastAPI · JSON response"]
    F --> G["ALB → API Gateway"]
    G -->|HTTPS 200| H["Browser renders catalog"]
```

API Gateway uses an HTTP proxy for `ANY /health` and `ANY /api/{proxy+}`. It preserves the path, query and authorization header. FastAPI allows the exact Amplify origin and localhost for development. The HTTPS endpoint resolved the browser’s mixed-content block.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Storefront | React 18, Vite, Axios, AWS Amplify |
| API | Python 3.12, FastAPI, Uvicorn, PyJWT |
| Data | PostgreSQL 16, SQLAlchemy, Alembic, Amazon RDS |
| Infrastructure | Terraform, VPC, IAM, EKS, ALB, API Gateway |
| Delivery | Docker Buildx, GitHub Actions, ECR, Trivy, Kustomize, Argo CD |
| Operations | Helm, Prometheus, Grafana, kube-state-metrics, Metrics Server, HPA |

### Repository structure

| Path | Start here for |
| --- | --- |
| [app/frontend/](app/frontend/) · [amplify.yml](amplify.yml) | Storefront and hosting build |
| [app/backend/](app/backend/) · [Compose](app/compose.yaml) | API, database migrations and local services |
| [terraform/](terraform/) | Reusable AWS modules and the dev environment |
| [.github/workflows/](.github/workflows/) | CI, publishing and OIDC checks |
| [kubernetes/](kubernetes/kustomization.yaml) | Backend GitOps allowlist |
| [docs/](docs/) | Architecture, deployment and security evidence |

## Infrastructure overview

- **Network.** The Mumbai VPC spans two Availability Zones with two public and two private subnets. An Internet Gateway serves the public tier. One NAT Gateway provides private outbound access to GitHub and public registries.
- **AWS service access.** Private interface endpoints serve ECR API, ECR Docker, STS and EC2. An S3 gateway endpoint carries image-layer traffic.
- **Compute and data.** One On-Demand `c7i-flex.large` worker runs the backend in a private subnet. RDS PostgreSQL uses encrypted storage, private subnets and a security group restricted to the worker security group.

## Frontend deployment

Amplify tracks `main` with `app/frontend` as its monorepo root. The [build specification](amplify.yml) runs `npm ci` and `npm run build`, then publishes `dist/` to the default Amplify domain. A 200 rewrite supports direct navigation to React routes while preserving static assets.

Vite embeds `VITE_API_URL` at build time. When the gateway changes, set the new HTTPS base ending in `/api` and rebuild. The [frontend workflow](.github/workflows/frontend-ci.yml) validates the build. Amplify owns hosting.

## Backend CI/CD and GitOps

```mermaid
flowchart TD
    Code["Push to main"] --> CI["Validate FastAPI"]
    CI --> Auth["GitHub OIDC → AWS STS"]
    Auth --> ECR["Push SHA image to ECR"]
    ECR --> Scan{"Trivy"}
    Scan -->|Fail| Halt["Stop"]
    Scan -->|Pass| Bot["Bot updates image"]
    Bot --> Git["Push manifest"]
    Git --> Argo["Argo CD sync"]
    Argo --> Pods["EKS rolling update"]
    Pods --> Verify["Verify pod and digest"]
```

1. [Backend CI](.github/workflows/backend-ci.yml) runs for backend source or workflow changes. It builds for Linux AMD64 and publishes the full Git SHA as an immutable tag. Retries reuse and rescan the existing image.
2. A separate job with Git write access changes only the [Deployment image](kubernetes/backend/deployment.yaml), rebases and pushes. Manifest-only commits do not trigger another backend build.
3. [Argo CD](kubernetes/argocd/application.yaml) tracks `main` at `kubernetes/` with automated sync, pruning and self-healing. It manages the backend ConfigMap, Deployment, Service, Ingress and HPA. Database Jobs and frontend workloads stay outside reconciliation.
4. During the verified rollout, the new pod became Ready before the old pod was removed. The running image digest matched ECR, and Argo CD reported **Synced / Healthy**.

**Trace the release** · [Source b2246ac](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/commit/b2246ac) → [CI and scan](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/actions/runs/50533665095) → [Bot commit e5073b5](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/commit/e5073b5)

## Security controls

| Control | What it protects |
| --- | --- |
| [OIDC trust](terraform/modules/github-oidc/main.tf) | Repository and branch restrictions, temporary AWS credentials and scoped ECR access |
| [ECR policy](terraform/modules/ecr/main.tf) | Backend tag immutability and scan-on-push |
| Trivy gate | Blocks promotion on scanner failure or fixable HIGH and CRITICAL findings. The separate image review included unfixed advisories. |
| [Container runtime](app/backend/Dockerfile) | Digest-pinned Alpine base, targeted package fixes and non-root execution |
| Workload isolation | ClusterIP backend, disabled pod token mounting and credentials supplied separately from Git |

## Monitoring and autoscaling

Prometheus sampled three healthy targets every 30 seconds. Six Grafana panels showed backend CPU, memory, restarts, available versus desired replicas, and node CPU and memory. Grafana stayed private behind temporary localhost port-forwarding.

Metrics Server independently supplied CPU data to the [HPA](kubernetes/backend/hpa.yaml). The target is **60% of a 100m CPU request** per pod. The HPA can run one to three replicas. Git omits the replica count so Argo CD self-healing preserves scaling decisions.

### Load-test results

A temporary client sent **16,095 GET requests** to the internal `/health` endpoint in 90 seconds. **All returned HTTP 200.** Separate public HTTPS probes succeeded during scaling.

| Sample | Ready pods | CPU vs. request | Node CPU |
| --- | ---: | ---: | ---: |
| Before | 1 | 2% | 4% |
| During, peak | 2 | 111% | 18% |
| After | 1 | 2% | 4% |

The HPA returned to one replica after its 120-second stabilization window. The test measured internal liveness and scaling. Checkout throughput, sustained database load, a third replica and worker failure remain untested.

## Cost and availability tradeoffs

- **One worker.** Lower compute spend, but a node failure interrupts every replica.
- **Single-AZ RDS and one NAT Gateway.** Lower recurring cost with no database standby and a shared egress dependency.
- **Lightweight monitoring.** Six-hour retention and ephemeral storage limit overhead. Replacing pods discards local history.
- **Five-image ECR lifecycle.** Check the previous digest still exists before a Git rollback.
- **Default AWS domains.** No custom domain or customer-managed certificate. The public HTTP origin remains a hardening priority.

## Local development

CloudCart adapts [e-kart](https://github.com/prabhu-sagar/e-kart) for AWS. To run the application locally, start Docker and use Compose v2 and OpenSSL from the repository root.

```sh
cd app
if [ ! -f .env ]; then
  (umask 077; printf 'DATABASE_PASSWORD=%s\nSECRET_KEY=%s\n' \
    "$(openssl rand -hex 24)" "$(openssl rand -hex 32)" > .env)
fi
docker compose up --build -d --wait
curl -fsS http://127.0.0.1:8000/health
```

Compose runs Alembic before starting the API. For an empty local database, load demo data with `docker compose exec -T backend python -m app.seed >/dev/null`. Keep the demo accounts local.

Open the storefront at `http://127.0.0.1:5173` and API docs at `http://127.0.0.1:8000/docs`. Run `docker compose down` from `app/` to stop services and retain the database volume.

## Deployment and cleanup

**Before deploying**, compare the [public Terraform snapshot](terraform/environments/dev/) with the [verified architecture](docs/end-to-end-architecture.md#repository-map). The snapshot omits live changes for NAT, worker sizing, controller IAM, Amplify and API Gateway. The separate monitoring chart is also outside the public tree.

1. Review the AWS account, state and Terraform plan. Provision networking, identity, ECR, EKS and private RDS.
2. Bootstrap the load balancer controller. Publish a verified image and run migrations before routing traffic. Seed an empty demo database only once.
3. Install Metrics Server and Argo CD, then reconcile the backend. Connect API Gateway to the ALB, build Amplify and validate CORS, health and the catalog.

> [!WARNING]
> The dev RDS configuration skips the final snapshot. Before teardown, pause delivery, stop writers and verify a recoverable backup. Remove the Ingress while its controller can still clean up the ALB. Review the full destroy plan against the correct state and check for billable resources afterward.

## Detailed End-to-End Documentation

[Read the CloudCart architecture and operations guide](docs/end-to-end-architecture.md) · [Deploy from scratch](docs/end-to-end-architecture.md#deploy-from-scratch) · [Troubleshooting](docs/end-to-end-architecture.md#troubleshooting-lessons) · [Safe teardown](docs/end-to-end-architecture.md#safe-teardown)

## Architecture walkthrough

> The key decision was to keep cluster access out of CI. GitHub Actions publishes a scanned image and records its SHA in Git. Argo CD rolls it out, while the HPA controls how many pods run. That separation lets me trace a release to a commit and explain why scaling survives a Git sync. The single-worker design kept the lab small. I would secure the HTTP origin and add redundancy before handling sensitive traffic.
