# CloudCart | AWS deployment and GitOps

CloudCart is a production-oriented deployment of [e-kart](https://github.com/prabhu-sagar/e-kart) on AWS in Mumbai. The deployment separates publishing an image from authorizing its rollout, keeping cluster credentials out of CI.

The frontend runs on **AWS Amplify**. For the backend, **GitHub Actions** publishes a scanned image and changes one line in Git. **Argo CD** reconciles that change on EKS. A **Horizontal Pod Autoscaler** owns the replica count.

## Detailed End-to-End Documentation

[CloudCart architecture and operations guide](docs/end-to-end-architecture.md) covers the runtime, network, delivery pipeline, monitoring, deployment from scratch, troubleshooting and safe teardown.

[Verified release](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/actions/runs/50533665095) · [Image security review](docs/backend-image-review.md) · [GitOps operations](docs/argocd-readiness.md)

## Verified results

These are point-in-time observations from the development environment on 20 December 2026. The endpoints may be offline between demonstrations.

| Check | Observed result | Scope |
| --- | --- | --- |
| Browser journey | 14 products in the catalog, registration, login and authenticated profile passed | HTTPS storefront and API, with no CORS or mixed-content errors |
| Controlled load | **16,095 of 16,095 HTTP 200 responses (100%)** in 90 seconds | Internal GET requests to `/health` through the ClusterIP Service |
| Autoscaling | **1 → 2 → 1** Ready replicas | CPU peaked at 111% of the request. The extra pod became Ready and scaled down automatically. |
| Image security | **0 HIGH / 0 CRITICAL** | Trivy included unfixed findings on the published AMD64 image. ECR also returned no findings for that build. |
| Image size | 81.7 MB → 50.9 MB, about 38% smaller | Docker-reported image sizes for the deployed revisions |

The load test measured API liveness. It did not exercise checkout, database throughput or the public gateway at that request rate. Separate HTTPS probes succeeded during scaling, and the products API returned 14 records afterward.

## Runtime architecture

```mermaid
flowchart TD
    Browser["Browser"] -->|HTTPS| Amplify["AWS Amplify · React and Vite"]
    Browser -->|HTTPS API requests| Gateway["API Gateway · HTTP API"]
    subgraph VPC["AWS VPC · ap-south-1"]
        ALB["Internet-facing ALB"]
        subgraph EKS["EKS · one worker in a private subnet"]
            Pods["FastAPI pods · 1 to 3"]
            Service["ClusterIP Service · 8000"]
            Ingress["Ingress · /api/* and /health"]
            HPA["CPU-based HPA"]
            Metrics["Metrics Server"]
            Prom["Prometheus"]
            Grafana["Grafana · local port-forward"]
        end
        DB[("Private RDS PostgreSQL")]
    end
    Gateway -->|HTTP| ALB
    Ingress -.->|AWS Load Balancer Controller| ALB
    Ingress -.->|references| Service
    Service -.->|selects| Pods
    ALB -->|IP targets on port 8000| Pods
    Pods -->|PostgreSQL| DB
    Metrics --> HPA
    HPA -.->|scales Deployment| Pods
    Grafana -->|queries| Prom
    Prom -->|scrapes| Sources["Kubelet and kube-state-metrics"]
```

Solid arrows show requests or data flow. Dotted arrows show configuration and control. The browser loads the SPA from Amplify and calls API Gateway directly. The ALB uses pod IP targets from the Ingress backend Service.

**Transport limitation.** API Gateway terminates HTTPS and forwards requests to a public ALB over HTTP. The origin is directly reachable and the final hop is unencrypted. Use disposable test data only. Sensitive workloads need encrypted origin traffic and restricted origin access.

## Technology stack

| Layer | Tools and responsibilities |
| --- | --- |
| Storefront | React 18, Vite, React Router and Axios. [Amplify build](amplify.yml) publishes `app/frontend/dist` from `main`. |
| API and data | Python 3.12, FastAPI, Uvicorn, SQLAlchemy, Alembic and PostgreSQL |
| Infrastructure | Terraform, VPC, private subnets, EKS managed node group, IAM, ECR and encrypted Single-AZ RDS |
| Delivery | Docker Buildx, GitHub Actions, AWS OIDC, Trivy, Kustomize and Argo CD |
| Operations | Helm, Prometheus, Grafana, kube-state-metrics, Metrics Server and Kubernetes HPA |

## Deployment flow

1. Provision networking, IAM, registries, EKS and private PostgreSQL. Bootstrap the AWS Load Balancer Controller with its service account role. Supply database and JWT credentials outside Git.
2. Run Alembic and optional demo seeding as explicit one-time operations. Keep these jobs outside continuous reconciliation.
3. Bootstrap [Argo CD’s Application](kubernetes/argocd/application.yaml). Its [Kustomize allowlist](kubernetes/kustomization.yaml) reconciles the backend ConfigMap, Deployment, Service, Ingress and HPA. The Ingress provisions the ALB used by the HTTP API.
4. Amplify builds the frontend with `npm ci` and `npm run build`. Set `VITE_API_URL` to the HTTPS API base ending in `/api`, rebuild, and allow the exact frontend origin in FastAPI. The SPA rewrite preserves static assets.
5. Install Metrics Server for CPU scaling and the separate monitoring release for observability. Neither the frontend nor monitoring belongs to the backend Application.

**Reproducibility.** This diagram describes the verified runtime. The [committed Terraform environment](terraform/environments/dev/) covers only part of it. Worker sizing, NAT, load balancer controller IAM, Amplify and API Gateway changes still require a separate infrastructure review and commit. Review a fresh plan against the correct state before using Terraform.

## Backend CI/CD and GitOps

```mermaid
flowchart TD
    Push["Backend or workflow change on main"] --> Test["Validate FastAPI import and health route"]
    Test --> Build["Build linux/amd64 with Buildx"]
    OIDC["GitHub OIDC → AWS STS"] -->|Temporary credentials| Publish
    Build --> Publish["Publish immutable full SHA tag to ECR"]
    Publish --> Scan["Scan published image with Trivy"]
    Scan -->|Scanner error or fixable HIGH or CRITICAL| Halt["Stop promotion"]
    Scan -->|Pass| Bot["Bot changes only the Deployment image"]
    Bot --> Git["Rebase and push manifest commit to main"]
    Git --> Argo["Argo CD watches kubernetes/"]
    Argo --> Rollout["EKS rolling update"]
    Rollout --> Ready["New pod Ready, old pod removed"]
```

The [backend workflow](.github/workflows/backend-ci.yml) filters pushes to backend source and workflow changes. A manifest-only commit cannot start another image build. A retry reuses the immutable tag and repeats the scan. A separate job with Git write permission checks for newer backend changes before pushing.

Argo CD tracks `main` with automated sync, pruning and self-healing. Removing a tracked resource can delete its live counterpart. The Deployment omits `spec.replicas` so reconciliation preserves the HPA’s decision. To roll back, verify that the previous image still exists in ECR and revert the image change through Git.

**Trace a release.** [Source b2246ac](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/commit/b2246ac) → [successful pipeline](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/actions/runs/50533665095) → [bot commit e5073b5](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/commit/e5073b5) → Argo CD Synced and Healthy. The running digest matched ECR.

## Security controls

- The GitHub OIDC trust binds the repository and `main` branch. The publishing job uses temporary credentials for ECR. CI has no Kubernetes deployment credentials.
- Backend ECR tags are immutable with scan-on-push. Trivy blocks fixable HIGH and CRITICAL vulnerabilities before promotion. Unfixed findings require separate review. See the [package-level review](docs/backend-image-review.md) for the scanner coverage caveat.
- FastAPI runs as a non-root user with service account token mounting disabled. The backend remains ClusterIP. RDS is private and encrypted at rest with restricted PostgreSQL ingress.
- Grafana and Argo CD use local port-forwarding. Secrets and Terraform state stay outside version control.

## Monitoring and autoscaling

The six-panel dashboard shows backend CPU, memory, restarts, available versus desired replicas, and node CPU and memory. Prometheus scrapes every 30 seconds. All three targets were up. Monitoring used about 11m CPU and 306 MiB of working memory in one light-load sample. See the [monitoring access guide](docs/end-to-end-architecture.md#monitoring-and-autoscaling) for validation commands.

Metrics Server supplies the HPA independently of Prometheus. The [HPA](kubernetes/backend/hpa.yaml) targets 60% of a 100m CPU request, approximately 60m per pod. The backend retains its 300m CPU limit and 128 MiB / 384 MiB memory request and limit.

| Test phase | Ready replicas | Backend CPU relative to request | Node CPU |
| --- | ---: | ---: | ---: |
| Before | 1 | 2% | 4% |
| During, sampled peaks | 2 | 111% | 18% |
| After | 1 | 2% | 4% |

Scale-up waits 15 seconds and adds at most one pod per 45 seconds. Scale-down waits 120 seconds and removes at most one per minute. The worker showed no memory pressure. The configured ceiling of three replicas was not exercised.

## Cost and availability tradeoffs

| Choice | Benefit and limitation |
| --- | --- |
| One On-Demand c7i-flex.large worker | Limits compute spend. HPA shares the same worker, so node failure interrupts the API. |
| Single-AZ RDS | Reduces database cost and leaves no Multi-AZ standby. |
| One NAT Gateway | Supports GitHub and external registry access. Both private subnets depend on one AZ, and cross-AZ traffic can incur charges. |
| Lightweight monitoring | Six-hour retention, ephemeral volumes and no public monitoring load balancer. Pod replacement loses local history. Grafana used about 81% of its memory limit in one sample. |
| Five-image ECR lifecycle policy | Bounds registry storage and shortens the rollback window. |

EKS, the worker, RDS, NAT, ALB and interface endpoints can incur charges even when the storefront is idle. Review idle resources and backups before any teardown.

## Run locally

The application is adapted from [prabhu-sagar/e-kart](https://github.com/prabhu-sagar/e-kart), originally checked out at `fd0ef9b`. Start Docker and run from the repository root with Docker Compose and OpenSSL available.

```sh
cd app
if [ ! -f .env ]; then
  (umask 077; printf 'DATABASE_PASSWORD=%s\nSECRET_KEY=%s\n' \
    "$(openssl rand -hex 24)" "$(openssl rand -hex 32)" > .env)
fi
docker compose up --build -d --wait
docker compose ps
curl -fsS http://127.0.0.1:8000/health
```

Compose runs Alembic before starting the API. On a fresh local database, `docker compose exec backend python -m app.seed` adds demo data and accounts with known passwords. Keep those accounts local. Open the [storefront](http://127.0.0.1:5173) or [API documentation](http://127.0.0.1:8000/docs). Local Nginx proxies `/api` to FastAPI. Run `docker compose down` from `app/` to stop the stack while retaining the database volume.
