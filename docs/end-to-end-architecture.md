# CloudCart end-to-end architecture and operations

CloudCart runs a React storefront and FastAPI API on AWS in Mumbai (`ap-south-1`). The deployment adapts [e-kart](https://github.com/prabhu-sagar/e-kart) to demonstrate a production-oriented release process. An engineer can trace a running pod back to its source commit, image digest and deployment decision without giving a CI runner Kubernetes credentials.

[Runtime](#runtime-architecture) · [Infrastructure](#terraform-and-networking) · [Requests](#request-flow) · [Delivery](#delivery-and-gitops) · [Monitoring](#monitoring-and-autoscaling) · [Build a new environment](#deploy-from-scratch) · [Teardown](#safe-teardown) · [Walkthrough](#architecture-walkthrough)

## Verified environment

The results below were observed during the development deployment on 20 December 2026. They are a record of that environment. A later shutdown, rebuild or vulnerability database update can change them.

| Check | Evidence |
| --- | --- |
| Frontend | The [Amplify storefront](https://main.d3lnpj5vkb1v6c.amplifyapp.com) loaded over HTTPS. Direct loads of product and login routes returned 200. |
| API | [Health](https://latjw5pc0h.execute-api.ap-south-1.amazonaws.com/health) returned HTTP 200 and `{"status":"ok"}`. The [catalog query](https://latjw5pc0h.execute-api.ap-south-1.amazonaws.com/api/products/?limit=50) returned all 14 products. |
| Browser | Registration returned 201. Login and authenticated profile returned 200 without mixed-content or CORS errors. |
| Compute and database | FastAPI ran on a private EKS worker. PostgreSQL was available, encrypted at rest and private. |
| Delivery | CI published an immutable SHA-tagged backend image to ECR. A bot updated Git and Argo CD performed a rolling update. The running image digest matched ECR. |
| Image review | The AMD64 image shrank from 81.7 MB to 50.9 MB, about 38%. Trivy reported 0 HIGH and 0 CRITICAL findings on the published build, including unfixed advisories. |
| Operations | Three Prometheus targets were up. Grafana returned data for six panels. Argo CD reported Synced and Healthy. |
| Scaling | The HPA scaled 1 → 2 → 1. All 16,095 internal health requests returned HTTP 200 in the 90-second test. |

**Important boundary** — TLS ends at API Gateway. The internet-facing ALB accepts HTTP, including requests that bypass the gateway. Use disposable test data in this lab. Restrict origin access and encrypt the origin connection before handling sensitive user traffic.

## Runtime architecture

```mermaid
flowchart TB
    Client["Browser"] -->|HTTPS assets| Hosting["Amplify Hosting · React and Vite"]
    Client -->|HTTPS JSON| GW["API Gateway HTTP API"]
    subgraph Network["CloudCart VPC"]
        ALB["Public ALB on port 80"]
        subgraph Worker["EKS private worker"]
            App["FastAPI pods on port 8000"]
            Svc["ClusterIP Service"]
            Controller["AWS Load Balancer Controller"]
            Ingress["Backend Ingress"]
        end
        Data[("Private RDS PostgreSQL")]
    end
    GW -->|HTTP| ALB
    ALB -->|IP targets| App
    App -->|TCP 5432| Data
    Ingress -.->|references| Svc
    Svc -.->|selects| App
    Ingress -.->|watched by| Controller
    Controller -.->|reconciles| ALB
```

The storefront and backend have independent deployment paths. Amplify hosts the built JavaScript and CSS. The browser calls the API directly. Dotted lines show how Kubernetes defines and maintains routing. With IP targets, the ALB sends traffic to the registered pod IPs. The ClusterIP is the internal Service address.

## Repository map

| Location | Responsibility |
| --- | --- |
| [Frontend](../app/frontend/) and [build specification](../amplify.yml) | React 18, Vite, Axios and browser routing. Amplify publishes the build output. |
| [Backend](../app/backend/) | Python 3.12, FastAPI, Uvicorn, SQLAlchemy, Alembic and authentication. |
| [Compose](../app/compose.yaml) | Local PostgreSQL, backend and Nginx-served frontend. |
| [Terraform environment](../terraform/environments/dev/) and [modules](../terraform/modules/) | Development inputs, AWS resource definitions, dependencies and outputs. |
| [GitHub workflows](../.github/workflows/) | Backend validation, publishing and promotion, frontend validation and OIDC testing. |
| [Kustomize root](../kubernetes/kustomization.yaml) and [backend manifests](../kubernetes/backend/) | Five continuously managed objects plus separately invoked database Jobs. |
| [Argo CD Application](../kubernetes/argocd/application.yaml) | Bootstrap object pointing at this repository. |
| [Operations notes](argocd-readiness.md) and [image review](backend-image-review.md) | Cluster constraints and the package-level remediation record. |

**Repository coverage.** This guide describes the deployed environment. The public Terraform snapshot does not contain all live changes. In particular, reconcile the NAT route, worker sizing and replacement behavior, subnet discovery tags, controller IAM, Amplify and API Gateway before using it to reproduce or destroy the lab. The lightweight Helm chart and dashboard were validated separately and are outside this documentation-only release. A checkout alone cannot recreate the full environment.

## Local development

Use Docker with Compose v2 and OpenSSL. Start the Docker daemon first. From the repository root, create local credentials only if the application has no environment file.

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

Compose starts PostgreSQL 16 on the internal address `db:5432`. The backend waits for database readiness, runs `alembic upgrade head` and starts Uvicorn. The [local frontend](http://127.0.0.1:5173) uses the relative base `/api`. Nginx forwards those requests to `backend:8000`. The [API schema UI](http://127.0.0.1:8000/docs) is available locally.

For an empty, disposable local database, run the following inside `app/`. The upstream seeder creates demo accounts and prints credentials, so keep its output out of logs.

```sh
docker compose exec -T backend python -m app.seed >/dev/null
curl -fsS 'http://127.0.0.1:8000/api/products/?limit=50' | jq '.total'
docker compose down
```

The last command stops local services and retains the database volume. Never reuse local demo credentials or the local environment file in AWS.

## Terraform and networking

The [dev root](../terraform/environments/dev/main.tf) passes module outputs into dependent resources. The diagram shows the target dependency layout, including components maintained separately from the public snapshot. Dashed edges identify resources created or connected by a controller or external bootstrap step.

```mermaid
flowchart TD
    Root["Terraform dev environment"] --> Net["VPC 10.0.0.0/16"]
    Root --> Roles["IAM roles and OIDC providers"]
    Root --> Registry["ECR repositories and lifecycle rules"]
    Net --> Public["Two public subnets"]
    Net --> Private["Two private subnets"]
    Public --> IGW["Public default route to IGW"]
    Public --> NAT["One NAT Gateway and Elastic IP"]
    Private -->|Private default route| NAT
    Private --> EP["Four interface endpoints and S3 gateway endpoint"]
    Private --> Cluster["EKS and managed node group"]
    Private --> DB["RDS subnet group and PostgreSQL"]
    Roles --> Cluster
    Roles --> Git["GitHub Actions role"]
    Git -->|Publish| Registry
    Cluster -.->|Ingress controller| LB["Internet-facing ALB"]
    Public -.-> LB
    LB -.->|Origin DNS| API["API Gateway HTTP API"]
    API -->|VITE_API_URL| Web["Amplify main branch"]
```

### Routing and egress

| Zone | Public subnet | Private subnet |
| --- | --- | --- |
| ap-south-1a | `10.0.1.0/24` | `10.0.11.0/24` |
| ap-south-1b | `10.0.2.0/24` | `10.0.12.0/24` |

The VPC uses `10.0.0.0/16`. The public route table directs `0.0.0.0/0` to the Internet Gateway. Both private subnets share a default route to the NAT Gateway in public subnet A. NAT supplies outbound access to GitHub and public image registries. It does not provide unsolicited inbound access to workers. One NAT creates a shared failure domain and potential cross-zone transfer charges.

The [endpoint module](../terraform/modules/vpc-endpoints/main.tf) enables private DNS on four interface endpoints in both private subnets. Their security group accepts HTTPS from the worker security group. The S3 gateway endpoint attaches to the private route table.

| Endpoint | Purpose |
| --- | --- |
| ECR API and ECR DKR | Registry API calls and Docker pulls |
| S3 gateway | ECR image layers |
| STS | Regional AWS identity and temporary credentials |
| EC2 | Node and VPC CNI calls for network interfaces and addressing |

### IAM, GitHub OIDC and ECR

- The EKS control plane assumes its cluster role. The node role has worker, ECR pull and VPC CNI permissions. The controller uses a separate EKS OIDC trust for its Kubernetes service account (IRSA).
- The [GitHub trust policy](../terraform/modules/github-oidc/main.tf) requires the STS audience and exact immutable owner and repository IDs for `refs/heads/main`. A fork needs its own verified subject. GitHub OIDC and EKS OIDC have different issuers and principals.
- The CI publishing role can obtain an ECR authorization token and perform layer and image operations scoped to the two project repositories. The backend workflow publishes only to `cloudcart-backend`. It has no EKS administration role. The frontend repository is retained for rollback.
- [ECR](../terraform/modules/ecr/main.tf) enforces immutable backend tags and scan-on-push. A lifecycle rule expires older images beyond five. Verify rollback availability by digest before reverting a manifest. A Git reference alone does not keep a registry image alive.

### EKS and PostgreSQL

The EKS control plane uses private subnet network interfaces with both private and public Kubernetes API access. The managed node group runs one On-Demand `c7i-flex.large` worker with a 20 GiB disk. Its configured minimum, desired and maximum are 1, 1 and 2. There is no Cluster Autoscaler. Pod scaling cannot add nodes.

The [RDS module](../terraform/modules/rds/main.tf) defines PostgreSQL 16 on a Single-AZ `db.t4g.micro` with 20 GiB of encrypted gp3 storage. The DB subnet group spans the two private subnets. This placement does not create a standby. Public access is disabled. The database security group accepts TCP 5432 from the EKS node security group. The application uses `ecommerce_db` with `PGSSLMODE=require`. That setting requests an encrypted database connection without full hostname verification.

## Backend and database lifecycle

| Object | Behavior |
| --- | --- |
| [ConfigMap](../kubernetes/backend/configmap.yaml) | RDS host, port, database, PostgreSQL SSL mode, allowed origins and token settings. Rebind environment-specific values after a rebuild. |
| [Deployment](../kubernetes/backend/deployment.yaml) | Runs the non-root SHA image, disables service account token mounting, reads the ConfigMap and `cloudcart-backend-secret`, and serves port 8000. |
| [Service](../kubernetes/backend/service.yaml) | Selects `app=cloudcart-backend` and forwards ClusterIP port 8000 to container port 8000. |
| [Ingress](../kubernetes/backend/ingress.yaml) | ALB class, internet-facing scheme, HTTP listener 80, IP targets, exact `/health` and prefix `/api`. The ALB checks `/health` for 200. |
| [HPA](../kubernetes/backend/hpa.yaml) | Controls Deployment replicas using CPU utilization. |

Both readiness and liveness use `/health`. This endpoint intentionally avoids database queries. A healthy pod can still fail catalog queries, so validate both endpoints. Updating environment variables in a ConfigMap or Secret requires a pod rollout to reload them.

The [migration Job](../kubernetes/backend/migration-job.yaml) runs Alembic separately from the Deployment. The [seed Job](../kubernetes/backend/seed-job.yaml) checks for existing users or products, suppresses upstream credential output and randomizes demo passwords. Keep the application inaccessible until initialization and password rotation succeed. After partial failure, inspect the database before retrying.

Both Job templates reference the old `v1` tag. Render them with a verified, available release image before creating them. They have deadlines and cleanup timers. Keep the Jobs, Secrets, frontend fallback manifests, temporary workloads and Argo CD bootstrap outside the Kustomize allowlist. For subsequent schema changes, back up data and use migrations compatible with both versions during a rolling update.

## Request flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Amplify
    participant G as API Gateway
    participant L as ALB
    participant F as FastAPI on EKS
    participant D as Private PostgreSQL
    B->>A: GET /products over HTTPS
    A-->>B: index.html and versioned assets
    opt Browser requires a CORS preflight
        B->>G: OPTIONS with Origin and requested headers
        G->>L: Forward over HTTP
        L->>F: Route to healthy pod
        F-->>L: Allow the exact origin
        L-->>G: Preflight response
        G-->>B: CORS headers
    end
    B->>G: GET /api/products/?limit=50 over HTTPS
    G->>L: HTTP proxy with path and query
    L->>F: Pod IP on port 8000
    F->>D: Read catalog using SQLAlchemy
    D-->>F: Product rows
    F-->>L: JSON with total and items
    L-->>G: HTTP 200
    G-->>B: HTTPS 200 with 14 products
```

### ALB and HTTPS boundary

The AWS Load Balancer Controller watches the Ingress and configures an ALB in the two public subnets. It uses the controller service account, subnet role tags and pod endpoints. The ALB security group accepts port 80 and the target path permits traffic from the ALB security group on 8000. No frontend LoadBalancer Service is needed.

An API Gateway v2 HTTP API exposes the default `execute-api` HTTPS hostname. Its auto-deployed `$default` stage has `ANY /health` and `ANY /api/{proxy+}` routes. The HTTP proxy forwards to the ALB DNS name with `overwrite:path = $request.path`. Preserve query strings, the authorization header and OPTIONS requests. Use the API’s canonical trailing slashes to avoid browser redirects to the HTTP origin. Neither CloudFront nor a custom certificate is part of this path.

### Amplify and CORS

Amplify’s GitHub App connects `main` to the default `amplifyapp.com` domain. The [repository build specification](../amplify.yml) runs `npm ci` and `npm run build` in `app/frontend`, then publishes `dist`. Set `AMPLIFY_MONOREPO_APP_ROOT=app/frontend`. Configure a 200 SPA rewrite to `/index.html` for client routes while excluding assets such as JavaScript, CSS, fonts, images and JSON.

The verified build used the following public values. A new environment gets different hostnames.

| Setting | Verified value |
| --- | --- |
| Amplify build variable `VITE_API_URL` | `https://latjw5pc0h.execute-api.ap-south-1.amazonaws.com/api` |
| Backend `CORS_ORIGINS` | `http://localhost:5173,https://main.d3lnpj5vkb1v6c.amplifyapp.com` |

Vite embeds the API URL during compilation. Rebuild after changing it and never put secrets into `VITE_*`. FastAPI handles CORS. Keep the frontend origin exact, without a trailing slash or path. An allowlist cannot make an HTTPS page safely call an HTTP API. CORS also does not authenticate non-browser clients.

## Delivery and GitOps

```mermaid
flowchart TD
    Change["Backend source or workflow change on main"] --> CI["GitHub Actions · validate FastAPI"]
    CI --> OIDC["GitHub OIDC → AWS STS"]
    OIDC --> Exists{"Commit SHA already in ECR?"}
    Exists -->|No| Build["Buildx linux/amd64"]
    Build --> Push["Push immutable SHA tag"]
    Push --> Scan["Trivy scans the ECR image"]
    Exists -->|Yes| Scan
    Scan -->|Failure| Stop["Stop before promotion"]
    Scan -->|Pass| Bot["Git write job updates only the image"]
    Bot --> Git["Rebase and push manifest commit"]
    Git --> Argo["Argo CD reconciles main"]
    Argo --> Roll["EKS rolling update"]
    Roll --> Verify["Verify digest, readiness and API"]
```

### CI and security gate

1. The [backend workflow](../.github/workflows/backend-ci.yml) runs on pushes to `main` changing `app/backend/**` or the workflow itself. It installs dependencies and verifies FastAPI imports and the health route. That test alone does not validate PostgreSQL.
2. The publishing job uses `id-token: write` and read-only repository access. It assumes the AWS role using `AWS_ROLE_ARN` and `AWS_REGION`, then checks whether the full 40-character commit SHA exists in ECR. New commits build a Linux AMD64 image from the [Dockerfile](../app/backend/Dockerfile).
3. Trivy verifies the published image before promotion, including on retries. The workflow checks the scanner download checksum. It blocks fixable HIGH or CRITICAL vulnerabilities and scanner errors. A failed scan can leave a tagged image in ECR without a deployment. Independent ECR scans and periodic scans including unfixed issues remain necessary.
4. A separate job with `contents: write` parses the YAML, checks the container identity and changes only the image. The bot commits, rebases on main, checks for newer backend sources and pushes without forcing. A manifest-only commit does not match the backend build filters. The [frontend workflow](../.github/workflows/frontend-ci.yml) validates the frontend separately.

The [image remediation record](backend-image-review.md) describes the pinned Python 3.12 Alpine base, targeted BusyBox and SQLite fixes, and migration to PyJWT. The published image went from 17 distinct HIGH/CRITICAL Trivy advisories on the baseline to zero on the reviewed build. Trivy scanned the packages but warned about its Alpine 3.25 lifecycle metadata. Scanner coverage and findings change over time.

### Reconciliation and rolling updates

Argo CD reads the public repository, tracks `main` at `kubernetes` and targets the cluster’s `default` namespace. Automated sync, pruning and self-healing are enabled. Git is authoritative for the five managed manifests. CI neither runs kubectl nor holds cluster-admin credentials.

The Deployment uses RollingUpdate. During the observed single-replica rollout, the new pod became Ready before Kubernetes terminated the old pod. Readiness and ALB target health are separate checks. The node must accommodate overlapping pods. The HPA owns the replica count, so an image sync does not reset it to one.

**Release trace** [Source b2246ac](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/commit/b2246ac) → [CI run 50533665095](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/actions/runs/50533665095) → [manifest commit e5073b5](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/commit/e5073b5). The deployed SHA tag was `b2246aca5626526e79ed60704b908b2c291a76ba`. The running digest matched ECR. The [HPA commit](https://github.com/Cloud-techhh/e-kart-aws-devops-platform/commit/d02c92a) later added autoscaling without changing that image.

For rollback, check the previous digest still exists and that the schema supports the older application. Revert the image change in Git and watch Argo CD reconcile. A manual Deployment edit can be reverted by self-healing. Never assume an application rollback also reverses a database migration.

## Monitoring and autoscaling

```mermaid
flowchart LR
    K["Kubelet resource metrics"] -->|CPU and memory| P["Prometheus"]
    D["Deployment and pod status"] --> S["kube-state-metrics"]
    S -->|Restarts and replicas| P
    P --> G["Grafana · six panels"]
    G -.->|Loopback port-forward| U["Operator"]
    K --> M["Metrics Server"]
    M -->|Resource Metrics API| H["HPA · 60% CPU"]
    H -->|Scale subresource| B["Backend Deployment"]
    B --> R["1 to 3 pods"]
```

The non-HA Helm release `cloudcart` runs three pods in `monitoring`. Prometheus scrapes itself, kube-state-metrics and the kubelet resource endpoint every 30 seconds. The dashboard covers backend CPU, working memory, container restarts, replica availability, node CPU and node memory. It does not measure application latency or business transactions.

Grafana listens on loopback and has no Service. Prometheus is ClusterIP. Use temporary local forwards in separate terminals and stop them with Ctrl+C.

```sh
kubectl -n monitoring get pods,svc,pvc
kubectl -n monitoring port-forward --address 127.0.0.1 deployment/cc-grafana 3000:3000
kubectl -n monitoring port-forward --address 127.0.0.1 deployment/cc-prometheus 9090:9090
```

Open the [dashboard](http://127.0.0.1:3000/d/cloudcart-backend/cloudcart-backend) with authorized access to the `cc-grafana-admin` Secret. Check [Prometheus targets](http://127.0.0.1:9090/targets). A new rate panel needs at least two scrape samples. Example queries follow.

```promql
1000 * rate(pod_cpu_usage_seconds_total{namespace="default",pod=~"cloudcart-backend-.*"}[2m])
```

```promql
kube_deployment_status_replicas_available{namespace="default",deployment="cloudcart-backend"}
```

### HPA behavior and test boundaries

The standard single-replica Metrics Server v0.9.2 supplied `metrics.k8s.io` independently of Prometheus. The CPU target is 60% of the 100m request, about 60m average per pod. Each pod has a 300m CPU limit, a 128 MiB memory request and a 384 MiB memory limit. The scale-up stabilization window is 15 seconds with at most one added pod per 45 seconds. Scale-down waits 120 seconds and removes at most one pod per minute.

A temporary, resource-limited in-cluster client issued GET requests to `http://cloudcart-backend-service:8000/health` for 90 seconds. Three client threads were capped at 60 requests per second each. The client had a hard deadline and was removed afterward.

| Observation | Before | During | After |
| --- | ---: | ---: | ---: |
| Ready replicas | 1 | 2 | 1 |
| Backend CPU relative to its request | 2% | 111% peak | 2% |
| Worker CPU | 4% | 18% peak | 4% |

**16,095 out of 16,095 requests succeeded (100%).** Separate public HTTPS probes returned 200. Argo CD remained Synced and Healthy, and the node showed no memory pressure. This tested liveness and autoscaling. It did not test sustained checkout throughput, database capacity, the third replica or node failure.

## Security controls

| Boundary | Control and residual risk |
| --- | --- |
| Git to AWS | Exact OIDC subject and temporary credentials for publishing. Protect main and workflow edits because a trusted branch can authorize a release. |
| Registry to cluster | Immutable SHA tags, independent scanning, promotion gate and digest verification. Review unfixed advisories separately. |
| Cluster | Non-root backend, resource bounds, no automatic service account token in backend pods, limited controller IAM and explicit GitOps scope. Restrict public EKS API access to approved networks. |
| Data | Private encrypted RDS, security group restriction and separate Secret inputs. Limit Secret and Terraform state access. Redaction alone does not remove secrets from state. |
| Browser | Exact CORS origin and HTTPS public endpoints. The public HTTP origin remains a separate exposure. Do not treat CORS as an access-control boundary for the ALB. |

## Cost and availability tradeoffs

- One worker keeps compute usage predictable but leaves all replicas on the same failure domain. At the monitoring check, allocatable capacity was 1,930m CPU and 3,142 MiB. HPA alone cannot recover from node loss.
- Single-AZ RDS and one NAT Gateway reduce recurring charges. Database failover and independent egress per zone would require more capacity and cost.
- Four interface endpoint services across two zones have recurring charges alongside NAT. Review traffic, cross-zone use and actual billing before keeping both paths long-term.
- Monitoring sampled about 11m CPU and 306 MiB working memory under light load. Prometheus targets six hours or 256 MB of stored history. Pod replacement loses ephemeral history. Grafana used about 81% of its 320 MiB limit in one sample.
- The default Amplify and API Gateway domains avoid custom DNS and certificate management. No custom domain, Route 53 hosted zone or customer ACM certificate is part of this deployment.
- EKS, ALB, EC2, storage, databases, IPv4 addresses and networking can accrue charges while idle. A five-image lifecycle rule bounds ECR retention and narrows rollback options.

## Deploy from scratch

This is an operator runbook for a **new, isolated AWS environment**. It documents the deployment sequence and prerequisites. It has not been replayed from a clean account. Do not point a fork at the recorded environment. Commands below are examples for the operator, not changes performed during documentation.

### 1. Prepare tools and isolate configuration

Use Git, Docker Buildx, AWS CLI, Terraform, kubectl, Helm, jq and an authorized GitHub repository. Start with temporary AWS credentials and a protected state location. Verify account, region, billing limits and availability of the worker type. Keep database secrets, signing material, kubeconfig, plan files and state out of Git.

```sh
git clone https://github.com/Cloud-techhh/e-kart-aws-devops-platform.git
cd e-kart-aws-devops-platform
export AWS_REGION=ap-south-1
aws sts get-caller-identity
git remote -v
```

For a fork, replace the remote, Argo source, immutable OIDC owner/repository IDs and name, and the account-specific image registry. Review the workflow’s expectation that the existing manifest already points to the intended ECR repository. Replace RDS addresses and browser origins with outputs from your own environment. Confirm that a shared GitHub IAM OIDC provider is reused or imported, never duplicated or accidentally deleted later.

### 2. Reconcile infrastructure and review the plan

Start with the public [dev configuration](../terraform/environments/dev/). Compare its worker setting (`t3.small` in the original snapshot) with the tested `c7i-flex.large`. Before applying, bring in reviewed definitions for the missing parts listed under [repository coverage](#repository-map). Include the single NAT and private default route, public and private subnet discovery tags, and the controller’s IRSA trust. Stage the API origin and frontend configuration after the ALB exists. Do not proceed on an incomplete or unexpectedly destructive plan.

Inject `TF_VAR_db_password` through a secure local prompt or secret source without logging it. If restoring an existing environment, recover the matching state and credentials first. From the repository root, run the following checks with a restricted local file mask.

```sh
umask 077
cd terraform/environments/dev
terraform init
terraform fmt -check
terraform validate
terraform plan -out=dev.tfplan
terraform show dev.tfplan
```

Inspect the entire plan locally. Verify resource counts, subnet placement, IAM trust, storage encryption, database backup policy and expected costs. Keep saved plans private. After explicit review, apply that exact saved plan in the intended account.

```sh
terraform apply dev.tfplan
terraform output -raw cluster_name
terraform output -raw rds_address
terraform output -raw github_actions_role_arn
aws eks update-kubeconfig --region ap-south-1 --name "$(terraform output -raw cluster_name)"
kubectl config current-context
kubectl get nodes -o wide
kubectl get pods -n kube-system
cd ../../..
```

Verify worker readiness, CoreDNS, kube-proxy, VPC CNI, private RDS, ECR and outbound GitHub connectivity before installing controllers. Bind the existing ECR role ARN and `ap-south-1` to GitHub repository variables `AWS_ROLE_ARN` and `AWS_REGION`. Test identity with the [OIDC workflow](../.github/workflows/aws-oidc-test.yml). Never create long-lived AWS access keys for CI.

### 3. Bootstrap the controller and release image

Use the EKS issuer for the controller IAM provider. Restrict role assumption to audience `sts.amazonaws.com` and subject `system:serviceaccount:kube-system:aws-load-balancer-controller`. Use the IAM policy for the reviewed controller version. Check public subnets for `kubernetes.io/role/elb=1` and private subnets for `kubernetes.io/role/internal-elb=1`.

Set `CONTROLLER_ROLE_ARN` and `VPC_ID` from the new environment. These commands show the tested chart configuration for a fresh cluster. Verify version compatibility before reusing it.

```sh
helm repo add eks https://aws.github.io/eks-charts
helm repo update eks
kubectl -n kube-system create serviceaccount aws-load-balancer-controller
kubectl -n kube-system annotate serviceaccount aws-load-balancer-controller \
  "eks.amazonaws.com/role-arn=${CONTROLLER_ROLE_ARN:?set the IRSA role ARN}"
helm upgrade --install aws-load-balancer-controller eks/aws-load-balancer-controller \
  --version 3.8.0 -n kube-system --wait \
  --set clusterName=cloudcart-dev-eks --set region=ap-south-1 \
  --set "vpcId=${VPC_ID:?set the VPC ID}" \
  --set serviceAccount.create=false \
  --set serviceAccount.name=aws-load-balancer-controller \
  --set enableServiceMutatorWebhook=false
kubectl -n kube-system rollout status deployment/aws-load-balancer-controller
```

Run the backend release path with a reviewed backend change on `main`. Check the GitHub run, image tag, scan, digest and bot commit. For a new repository, confirm the initial Deployment image points at its registry and allow the bot to push to main before relying on promotion. Pull the resulting revision with `git pull --ff-only origin main`. Do not enable reconciliation before preparing the database.

### 4. Prepare the database before public traffic

Create `cloudcart-backend-secret` in the destination namespace through a protected process. Provide `DATABASE_USERNAME`, `DATABASE_PASSWORD` and `SECRET_KEY`. The database password must match the database provisioned for this environment. Verify the ConfigMap’s RDS address and apply only that ConfigMap for the Jobs.

Set `IMAGE` to the complete verified SHA image URI. Render each one-time Job locally so the checked-in legacy image cannot be selected accidentally.

```sh
kubectl -n default apply -f kubernetes/backend/configmap.yaml
kubectl -n default get secret cloudcart-backend-secret -o name
kubectl set image --local -f kubernetes/backend/migration-job.yaml \
  "migration=${IMAGE:?set the verified image URI}" -o yaml | kubectl -n default create -f -
kubectl -n default wait --for=condition=complete job/cloudcart-db-migration --timeout=300s
```

Stop on migration failure. On an empty lab database only, after reviewing the seed contents and confirming no public access, initialize the sample catalog once.

```sh
kubectl set image --local -f kubernetes/backend/seed-job.yaml \
  "seed=${IMAGE:?set the verified image URI}" -o yaml | kubectl -n default create -f -
kubectl -n default wait --for=condition=complete job/cloudcart-db-seed --timeout=300s
```

Inspect completion before the one-hour cleanup timer expires. Do not seed an existing or restored database. Restrict the application’s regular database permissions separately from migration privileges in a hardened environment.

### 5. Bootstrap GitOps and scaling

The lab used official Metrics Server and non-HA Argo CD manifests. Check current cluster compatibility and review the pinned release artifacts before applying them. Ensure main renders only the five expected objects and the chosen image exists.

```sh
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/download/v0.9.2/components.yaml
kubectl -n kube-system rollout status deployment/metrics-server
kubectl top nodes
kubectl create namespace argocd
kubectl apply -n argocd --server-side -f https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/install.yaml
kubectl -n argocd rollout status statefulset/argocd-application-controller
kubectl -n argocd rollout status deployment/argocd-repo-server
kubectl kustomize kubernetes | grep '^kind:'
kubectl apply -f kubernetes/argocd/application.yaml
kubectl -n argocd get application cloudcart
kubectl -n default get deployment,service,ingress,hpa
```

Wait for Synced and Healthy. Check `kubectl describe ingress cloudcart-backend` and verify healthy IP targets in the ALB target group. The optional monitoring release is managed independently. Obtain the reviewed chart, create its Grafana credential via a protected Secret, then install the release in `monitoring`. Use the [monitoring checks](#monitoring-and-autoscaling) and verify available node headroom before load testing.

### 6. Connect the public endpoints

1. Read the generated DNS name with `kubectl get ingress cloudcart-backend -o jsonpath='{.status.loadBalancer.ingress[0].hostname}'`. Verify the health endpoint before configuring the gateway.
2. Configure the reviewed HTTP API, proxy origin, path mapping, routes and stage described under [request flow](#request-flow). Confirm the default HTTPS URL serves the health endpoint and forwards the product query.
3. Authorize Amplify’s GitHub App for the selected repository. The original automation created the app and branch once using a hidden local SDK prompt, imported both by app ID and `APP_ID/main` and revoked the bootstrap credential after verification. Keep connection tokens out of Terraform, logs and Git. Confirm import with a non-destructive plan before managing the app through Terraform.
4. Enable automatic builds on main and set the monorepo root, build variable and SPA rewrite. Deploy and read the actual Amplify domain. Commit that origin to the backend ConfigMap in the deployment repository. Roll the backend to load new environment values. Rebuild the frontend if its API URL changed.
5. Validate from the browser and through the following checks. Set `API_BASE` to the HTTPS gateway origin without `/api`, and `FRONTEND_ORIGIN` to the exact HTTPS site origin.

```sh
curl -fsS "${API_BASE:?set API origin}/health"
curl -fsS "$API_BASE/api/products/?limit=50" | jq '{total, returned: (.items | length)}'
curl -i -X OPTIONS "$API_BASE/api/auth/me" \
  -H "Origin: ${FRONTEND_ORIGIN:?set site origin}" \
  -H 'Access-Control-Request-Method: GET' \
  -H 'Access-Control-Request-Headers: authorization,content-type'
kubectl -n argocd get application cloudcart
kubectl rollout status deployment/cloudcart-backend
kubectl top pods
kubectl get hpa cloudcart-backend
```

Expect the exact allowed origin, 200 responses for health and catalog, working deep links, and a profile that survives a browser refresh. Test authentication only with disposable data while the origin hop uses HTTP.

## Troubleshooting lessons

| Symptom | Check first | Lesson from CloudCart |
| --- | --- | --- |
| Worker not Ready or image pull fails | Managed node group events, DNS, IAM pull policy, ECR endpoints, S3 route and EC2 endpoint | An isolated worker needs working AWS service paths before application deployment. |
| GitOps cannot fetch main | Repository URL, branch, NAT route and repo-server logs | AWS endpoints alone do not provide public GitHub access. |
| OIDC assumption denied | Issuer, audience, branch, immutable owner ID and repository ID | The original name-only GitHub subject did not match this repository. |
| ALB targets unhealthy | Service selector, target port 8000, readiness, security groups and health path | DNS provisioning and target health are separate. Confirm both. |
| Browser displays zero products | Browser network panel, compiled Vite base and mixed-content warnings | A successful CORS preflight did not fix calls from HTTPS to HTTP. API Gateway supplied the browser-facing HTTPS endpoint. |
| Login fails after a rollout | Secret consistency, signing settings, migration status and profile response | The image review verified compatibility with existing HS256 tokens. Never log tokens. |
| Argo CD shows an older revision | Compare the Application revision with the bot commit, then inspect sync conditions | Source and promotion commits are separate. Allow time for Git polling. |
| HPA shows unknown CPU or holds two pods | Metrics API, CPU requests, readiness and stabilization conditions | Metrics Server supplies CPU. A healthy Prometheus scrape alone cannot activate this HPA. |
| AWS rejects a service or worker type | Account plan, quotas and the exact AWS error | The initial worker upgrade was rejected and CloudFront creation required account verification. The deployed design uses API Gateway. |

## Safe teardown

**Data loss warning.** The dev RDS configuration sets `deletion_protection = false`, `skip_final_snapshot = true` and one day of automated backup retention. Terraform destruction does not create a final snapshot. Never destroy this environment solely from a fresh clone or a partial state file.

1. **Confirm ownership.** Check AWS identity, region, Terraform workspace, state inventory and kubectl context. Identify shared IAM providers, existing ECR repositories, imported Amplify resources and controllers. Protect state backups and record what must survive.
2. **Freeze delivery and traffic.** Pause automatic releases and frontend builds for the lab. Drain user traffic and stop writers. Disable automated reconciliation before deleting managed objects. Verify the Application’s finalizers and intended cascade behavior. Avoid leaving an active controller recreating resources.
3. **Protect data and releases.** Take an authorized manual RDS snapshot or export, wait for it to become available and verify restore requirements. Preserve required keys, image digests and rollback artifacts. Stop if the backup cannot be verified.
4. **Remove the ALB while its controller is healthy.** Retire the gateway integration and frontend entry points through their owning configuration. Remove the backend Ingress through the planned GitOps teardown or after reconciliation has stopped. Wait for the ALB, target groups and controller-owned security groups to disappear. Investigate stuck finalizers instead of forcibly stripping them.
5. **Retire Kubernetes resources.** Remove the Application and managed workloads in the chosen cascade order, any remaining Jobs and the standalone monitoring release. Remove cluster controllers only after their cloud dependencies have been cleaned up. Preserve shared components. An ECR repository with images can block deletion. Confirm archival and explicit deletion approval before emptying a repository.
6. **Review Terraform destruction.** From the correct environment, verify every planned deletion against the inventory. Reconcile missing definitions and state first. Protect shared identity providers and retained data. The following commands produce a plan only.

```sh
aws sts get-caller-identity
kubectl config current-context
cd terraform/environments/dev
terraform workspace show
terraform state list
umask 077
terraform plan -destroy -out=reviewed-destroy.tfplan
terraform show reviewed-destroy.tfplan
```

7. **Execute only after approval.** Apply the exact reviewed plan with `terraform apply reviewed-destroy.tfplan` only when the preceding checks pass. Do not use a blanket auto-approve. If deletion fails, inspect dependencies and re-plan rather than deleting Terraform-managed resources by hand.
8. **Verify cleanup.** Check the API, Amplify branch and app, ALB, EKS node group and cluster, database, ENIs, NAT Gateway, Elastic IP, endpoints, volumes and any retained snapshots or registries. Reconcile Terraform state and check later billing data. Remove obsolete local kubeconfig contexts and protect or securely dispose of saved plans.

## Architecture walkthrough

**Problem.** A storefront needs repeatable releases without exposing cluster administration to the build runner. Separate the web build, artifact publication, deployment decision and runtime reconciliation.

**Request path.** Amplify returns a static SPA. The browser calls the HTTPS gateway. The ALB routes to FastAPI pod IPs and the backend queries private PostgreSQL. Explain the difference between the Service’s selector and the actual IP data path.

**Release path.** GitHub OIDC authorizes temporary ECR access. CI checks an immutable image, then a bot records its SHA in Git. Argo CD rolls it out. Compare the source SHA, manifest revision, image digest and live health response to verify a release.

**Operations.** Prometheus and Grafana show pod and node behavior. Metrics Server supplies the HPA. Leaving replicas out of Git lets Kubernetes scale while Argo CD retains control of the image and resource settings. The controlled test demonstrated scale-up and recovery with no failed health requests.

**Tradeoffs.** The first hardening priorities are private, encrypted origin access, redundant workers and egress, database failover and durable monitoring. The single-worker lab demonstrates the workflow without establishing a high-availability or throughput guarantee.

[Return to the main README](../README.md)
